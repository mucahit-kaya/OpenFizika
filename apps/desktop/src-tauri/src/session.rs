use crate::bridge::ffi::{self, Sample};
use serde::{Deserialize, Serialize};
use std::time::Instant;

const MAX_ID: u64 = (1 << 53) - 1;

fn next_id(id: u64) -> Result<u64, String> {
    if id >= MAX_ID {
        return Err("Playback identifier exhausted".into());
    }
    Ok(id + 1)
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Version {
    run_id: u64,
    generation: u64,
    sequence: u64,
}

#[derive(Clone, Copy, Debug, Serialize, PartialEq)]
struct Snapshot {
    #[serde(flatten)]
    version: Version,
    #[serde(flatten)]
    sample: Sample,
}

#[derive(Debug, Serialize)]
pub struct Frame {
    snapshot: Snapshot,
    playing: bool,
    rate: f64,
    contact: bool,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Location {
    Earth,
    Moon,
    Mars,
}

#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Parameters {
    height_m: u8,
    location: Location,
}

impl Location {
    fn gravity(self) -> f64 {
        match self {
            Location::Earth => 9.81,
            Location::Moon => 1.62,
            Location::Mars => 3.71,
        }
    }
}

impl Parameters {
    fn model(self) -> ffi::Model {
        ffi::Model {
            height_m: f64::from(self.height_m),
            gravity_m_s2: self.location.gravity(),
        }
    }
}

#[derive(Serialize)]
pub struct Opening {
    parameters: Parameters,
    gravity_m_s2: f64,
    duration_s: f64,
    frame: Frame,
    trajectory: Vec<Sample>,
}

#[derive(Clone, Copy, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case", deny_unknown_fields)]
pub enum Action {
    Play,
    Tick,
    Pause,
    Step,
    Reset,
    Replay,
    Seek { time_s: f64 },
    Rate { rate: f64 },
}

pub struct Session {
    parameters: Parameters,
    snapshot: Snapshot,
    end: f64,
    anchor: Option<Instant>,
    rate: f64,
}

impl Session {
    fn open(run_id: u64) -> Result<(Self, Opening), String> {
        let parameters = Parameters {
            height_m: 40,
            location: Location::Earth,
        };
        let version = Version {
            run_id,
            generation: 0,
            sequence: 0,
        };
        Self::prepare(parameters, version, 1.0)
    }

    pub fn configure(
        &mut self,
        version: Version,
        parameters: Parameters,
    ) -> Result<Option<Opening>, String> {
        if version != self.snapshot.version {
            return Err("Stale playback command".into());
        }
        if parameters == self.parameters {
            return Ok(None);
        }
        let version = Version {
            generation: next_id(version.generation)?,
            sequence: 0,
            ..version
        };
        // Build the whole replacement before mutating the running session.
        let (session, opening) = Self::prepare(parameters, version, self.rate)?;
        *self = session;
        Ok(Some(opening))
    }

    fn prepare(
        parameters: Parameters,
        version: Version,
        rate: f64,
    ) -> Result<(Self, Opening), String> {
        if !(1..=50).contains(&parameters.height_m) {
            return Err("Release height must be between 1 and 50 m".into());
        }
        let model = parameters.model();
        let end = ffi::impact_time_s(model).map_err(|e| e.to_string())?;
        // The slowest allowed drop (50 m on the Moon) lasts less than 8 s.
        if !(0.0 < end && end < 8.0) {
            return Err("Unexpected flight duration".into());
        }

        let mut times: Vec<_> = (0..800)
            .map(|i| f64::from(i) / 100.0)
            .take_while(|&t| t < end)
            .collect();
        times.extend([end / 2.0, end]);
        times.sort_by(f64::total_cmp);
        times.dedup();
        let trajectory = times
            .into_iter()
            .map(|t| ffi::sample(model, t))
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        let session = Self {
            parameters,
            snapshot: Snapshot {
                version,
                sample: trajectory[0],
            },
            end,
            anchor: None,
            rate,
        };
        let opening = Opening {
            parameters,
            gravity_m_s2: model.gravity_m_s2,
            duration_s: end,
            frame: session.frame(false),
            trajectory,
        };
        Ok((session, opening))
    }

    fn frame(&self, contact: bool) -> Frame {
        Frame {
            snapshot: self.snapshot,
            playing: self.anchor.is_some(),
            rate: self.rate,
            contact,
        }
    }

    pub fn apply(
        &mut self,
        version: Version,
        action: Action,
        now: Instant,
    ) -> Result<Frame, String> {
        if version != self.snapshot.version {
            return Err("Stale playback command".into());
        }
        // Commit all fields together only after validation and the C++ call succeed.
        let mut next = self.snapshot;
        let mut playing = self.anchor.is_some();
        let mut rate = self.rate;
        let mut contact = false;

        match action {
            Action::Reset | Action::Seek { .. } | Action::Replay => {
                let t = match action {
                    Action::Seek { time_s } => time_s,
                    _ => 0.0,
                };
                if !(0.0..=self.end).contains(&t) {
                    return Err("Seek outside the flight".into());
                }
                next.version.generation = next_id(version.generation)?;
                next.version.sequence = 0;
                next.sample = ffi::sample(self.parameters.model(), t).map_err(|e| e.to_string())?;
                playing = matches!(action, Action::Replay);
            }
            Action::Tick | Action::Play | Action::Pause | Action::Rate { .. } | Action::Step => {
                next.version.sequence = next_id(version.sequence)?;
                if let Action::Rate { rate: value } = action {
                    if ![0.25, 0.5, 1.0, 2.0].contains(&value) {
                        return Err("Unsupported playback rate".into());
                    }
                    rate = value;
                }

                // Account for elapsed time once, at the rate in effect before the command.
                let elapsed = match self.anchor {
                    Some(last) => {
                        now.checked_duration_since(last)
                            .ok_or("Playback clock moved backwards")?
                            .as_secs_f64()
                            * self.rate
                    }
                    None => 0.0,
                };
                let step = matches!(action, Action::Step);
                if playing || step {
                    let dt = elapsed + if step { 0.1 } else { 0.0 };
                    let result = ffi::advance(self.parameters.model(), next.sample.time_s, dt)
                        .map_err(|e| e.to_string())?;
                    next.sample = result.sample;
                    contact = result.contact;
                }
                playing = match action {
                    Action::Play => true,
                    Action::Pause | Action::Step => false,
                    _ => playing,
                } && next.sample.time_s < self.end;
            }
        }

        self.snapshot = next;
        self.anchor = playing.then_some(now);
        self.rate = rate;
        Ok(self.frame(contact))
    }
}

pub mod motion;
pub mod pendulum;

enum Active {
    Drop(Session),
    Motion(motion::Motion),
    Pendulum(pendulum::Swing),
}

#[derive(Default)]
pub struct Lab {
    run_id: u64,
    active: Option<Active>,
}

impl Lab {
    pub fn open_motion(&mut self, spec: motion::Spec) -> Result<motion::Opening, String> {
        let id = next_id(self.run_id)?;
        let (session, opening) = motion::Motion::open(id, spec)?;
        self.active = Some(Active::Motion(session));
        self.run_id = id;
        Ok(opening)
    }

    pub fn motion(&mut self) -> Result<&mut motion::Motion, String> {
        match &mut self.active {
            Some(Active::Motion(s)) => Ok(s),
            _ => Err("Inactive motion".into()),
        }
    }

    pub fn open_drop(&mut self) -> Result<Opening, String> {
        let id = next_id(self.run_id)?;
        let (session, opening) = Session::open(id)?;
        self.active = Some(Active::Drop(session));
        self.run_id = id;
        Ok(opening)
    }

    pub fn open_pendulum(&mut self) -> Result<pendulum::Opening, String> {
        let id = next_id(self.run_id)?;
        let (session, opening) = pendulum::Swing::open(id)?;
        self.active = Some(Active::Pendulum(session));
        self.run_id = id;
        Ok(opening)
    }

    pub fn drop_session(&mut self) -> Result<&mut Session, String> {
        match &mut self.active {
            Some(Active::Drop(s)) => Ok(s),
            _ => Err("Inactive drop".into()),
        }
    }

    pub fn pendulum(&mut self) -> Result<&mut pendulum::Swing, String> {
        match &mut self.active {
            Some(Active::Pendulum(s)) => Ok(s),
            _ => Err("Inactive pendulum".into()),
        }
    }

    pub fn close(&mut self, run_id: u64) {
        if self.run_id == run_id {
            self.active = None;
        }
    }
}

#[cfg(test)]
mod tests;
