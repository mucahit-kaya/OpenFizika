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

#[derive(Serialize)]
pub struct Opening {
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
    snapshot: Snapshot,
    end: f64,
    anchor: Option<Instant>,
    rate: f64,
}

impl Session {
    // A new document (including retry) invalidates commands from the previous one.
    pub fn open(slot: &mut Option<Self>) -> Result<Opening, String> {
        let run_id = next_id(slot.as_ref().map_or(0, |s| s.snapshot.version.run_id))?;
        let end = ffi::impact_time_s().map_err(|e| e.to_string())?;
        if !end.is_finite() || !(0.0 < end && end <= 3.0) {
            return Err("Unexpected duration for the Earth drop".into());
        }

        // At most 300 centisecond samples, plus halfway and first contact.
        let mut times: Vec<_> = (0..300)
            .map(|i| f64::from(i) / 100.0)
            .take_while(|&t| t < end)
            .collect();
        times.extend([end / 2.0, end]);
        times.sort_by(f64::total_cmp);
        times.dedup();
        let trajectory = times
            .into_iter()
            .map(ffi::sample)
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        let session = Self {
            snapshot: Snapshot {
                version: Version {
                    run_id,
                    generation: 0,
                    sequence: 0,
                },
                sample: trajectory[0],
            },
            end,
            anchor: None,
            rate: 1.0,
        };
        let frame = session.frame(false);
        *slot = Some(session);
        Ok(Opening { frame, trajectory })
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
                next.sample = ffi::sample(t).map_err(|e| e.to_string())?;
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
                    let result = ffi::advance(next.sample.time_s, dt).map_err(|e| e.to_string())?;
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

#[cfg(test)]
mod tests;
