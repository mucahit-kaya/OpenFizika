use super::*;
use ffi::SwingSample;

#[derive(Clone, Copy, Deserialize, Serialize, Debug, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Parameters {
    length_m: f64,
    initial_angle_rad: f64,
    location: Location,
}

#[derive(Clone, Copy, Serialize, Debug, PartialEq)]
struct Snapshot {
    #[serde(flatten)]
    version: Version,
    #[serde(flatten)]
    sample: SwingSample,
}

#[derive(Serialize, Debug)]
pub struct Frame {
    snapshot: Snapshot,
    playing: bool,
    rate: f64,
}

#[derive(Serialize)]
pub struct Window {
    version: Version,
    start_s: f64,
    end_s: f64,
    samples: Vec<SwingSample>,
}

#[derive(Serialize)]
pub struct Opening {
    parameters: Parameters,
    gravity_m_s2: f64,
    period_s: Option<f64>,
    frame: Frame,
    window: Window,
}

struct Model(cxx::UniquePtr<ffi::SimplePendulum>);

// SAFETY: SimplePendulum owns only numbers, optional<double> and a standard
// vector of numeric arrays. It has no borrowed data, callbacks or thread
// affinity. Ownership moves exclusively. All access stays under the lab mutex.
unsafe impl Send for Model {}

impl Model {
    fn get(&self) -> Result<&ffi::SimplePendulum, String> {
        self.0.as_ref().ok_or_else(|| "Missing pendulum".into())
    }

    fn sample(&self, time_s: f64) -> Result<SwingSample, String> {
        ffi::swing(self.get()?, time_s).map_err(|e| e.to_string())
    }
}

pub struct Swing {
    model: Model,
    period_s: Option<f64>,
    snapshot: Snapshot,
    rate: f64,
    anchor: Option<Instant>,
}

impl Swing {
    pub(super) fn open(run_id: u64) -> Result<(Self, Opening), String> {
        Self::prepare(
            Parameters {
                length_m: 1.0,
                // Match the control's degree conversion, including the last bit.
                initial_angle_rad: 30_f64.to_radians(),
                location: Location::Earth,
            },
            Version {
                run_id,
                generation: 0,
                sequence: 0,
            },
            1.0,
        )
    }

    fn prepare(
        parameters: Parameters,
        version: Version,
        rate: f64,
    ) -> Result<(Self, Opening), String> {
        let Parameters {
            length_m,
            initial_angle_rad,
            location,
        } = parameters;
        let on_grid = |n: f64| (n - n.round()).abs() < 1e-10;
        if !(0.25..=2.0).contains(&length_m)
            || !on_grid(length_m * 20.0)
            || initial_angle_rad.abs() > std::f64::consts::FRAC_PI_3
            || (initial_angle_rad != 0.0 && initial_angle_rad.to_degrees().abs() < 0.5)
            || !on_grid(initial_angle_rad.to_degrees())
        {
            return Err("Invalid pendulum settings".into());
        }
        let gravity_m_s2 = location.gravity();
        let model = Model(
            ffi::make_pendulum(length_m, gravity_m_s2, initial_angle_rad)
                .map_err(|e| e.to_string())?,
        );
        let mut seconds = 0.0;
        let period_s = ffi::read_period(model.get()?, &mut seconds).then_some(seconds);
        let snapshot = Snapshot {
            version,
            sample: model.sample(0.0)?,
        };
        let session = Self {
            model,
            period_s,
            snapshot,
            rate,
            anchor: None,
        };
        let opening = Opening {
            parameters,
            gravity_m_s2,
            period_s,
            frame: session.frame(),
            window: session.window(version, 0.0)?,
        };
        Ok((session, opening))
    }

    fn frame(&self) -> Frame {
        Frame {
            snapshot: self.snapshot,
            playing: self.anchor.is_some(),
            rate: self.rate,
        }
    }

    fn check(&self, version: Version) -> Result<(), String> {
        if version != self.snapshot.version {
            return Err("Stale pendulum command".into());
        }
        Ok(())
    }

    pub fn configure(
        &mut self,
        version: Version,
        parameters: Parameters,
    ) -> Result<Opening, String> {
        self.check(version)?;
        let version = Version {
            generation: next_id(version.generation)?,
            sequence: 0,
            ..version
        };
        let (replacement, opening) = Self::prepare(parameters, version, self.rate)?;
        *self = replacement;
        Ok(opening)
    }

    pub fn window(&self, version: Version, start: f64) -> Result<Window, String> {
        self.check(version)?;
        let mut end = start + 20.0;
        if let Some(period) = self.period_s {
            let limit = period * 1e6;
            end = end.min(if limit / period > 1e6 {
                limit.next_down()
            } else {
                limit
            });
        }
        if !start.is_finite()
            || start < 0.0
            || !(start..=end).contains(&self.snapshot.sample.time_s)
            || start + (end - start) / 800.0 <= start
        {
            return Err("Invalid observation window".into());
        }
        let samples = (0..=800)
            .map(|i| {
                let t = if i == 800 {
                    end
                } else {
                    start + (end - start) * f64::from(i) / 800.0
                };
                self.model.sample(t)
            })
            .collect::<Result<_, _>>()?;
        Ok(Window {
            version,
            start_s: start,
            end_s: end,
            samples,
        })
    }

    pub fn apply(
        &mut self,
        version: Version,
        action: Action,
        now: Instant,
    ) -> Result<Frame, String> {
        self.check(version)?;
        let mut next = version;
        let mut rate = self.rate;
        let mut playing = self.anchor.is_some();
        let t = match action {
            Action::Replay => return Err("Pendulum has no replay".into()),
            Action::Seek { .. } | Action::Reset => {
                next.generation = next_id(version.generation)?;
                next.sequence = 0;
                playing = false;
                if let Action::Seek { time_s } = action {
                    time_s
                } else {
                    0.0
                }
            }
            _ => {
                next.sequence = next_id(version.sequence)?;
                let elapsed = match self.anchor {
                    Some(last) => {
                        now.checked_duration_since(last)
                            .ok_or("Clock moved backwards")?
                            .as_secs_f64()
                            * self.rate
                    }
                    None => 0.0,
                };
                match action {
                    Action::Rate { rate: value } => {
                        if ![0.25, 0.5, 1.0, 2.0].contains(&value) {
                            return Err("Invalid rate".into());
                        }
                        rate = value;
                    }
                    Action::Play => playing = true,
                    Action::Pause | Action::Step => playing = false,
                    _ => {}
                }
                self.snapshot.sample.time_s
                    + elapsed
                    + if matches!(action, Action::Step) {
                        0.1
                    } else {
                        0.0
                    }
            }
        };
        if self.period_s.is_some_and(|p| t / p > 1e6) {
            return Err("pendulum_range".into());
        }
        let sample = self.model.sample(t)?;
        self.snapshot = Snapshot {
            version: next,
            sample,
        };
        self.anchor = playing.then_some(now);
        self.rate = rate;
        Ok(self.frame())
    }
}

#[cfg(test)]
mod tests;
