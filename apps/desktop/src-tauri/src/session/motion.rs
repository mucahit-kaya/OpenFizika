use super::{next_id, Action, Location, Version};
use crate::bridge::ffi::{self, MotionSample};
use serde::{Deserialize, Serialize};
use std::time::Instant;

#[derive(Clone, Copy, Debug, Deserialize, Serialize)]
#[serde(tag = "kind", rename_all = "lowercase", deny_unknown_fields)]
pub enum Spec {
    Ramp {
        length: u8,
        angle: u8,
        tenths: u8,
    },
    Circle {
        radius_cm: u16,
        period_ms: u16,
        clockwise: bool,
    },
    Projectile {
        speed: u8,
        angle: u8,
        location: Location,
    },
    Spring {
        grams: u16,
        stiffness: u8,
        cm: u8,
    },
}

impl Spec {
    fn sample(self, t: f64) -> Result<MotionSample, String> {
        match self {
            Self::Ramp {
                length,
                angle,
                tenths,
            } if angle % 5 == 0 => {
                ffi::slide(length.into(), angle.into(), f64::from(tenths) / 10.0, t)
            }
            Self::Circle {
                radius_cm,
                period_ms,
                clockwise,
            } if radius_cm % 50 == 0 && period_ms % 500 == 0 => ffi::rotate_mass(
                f64::from(radius_cm) / 100.0,
                f64::from(period_ms) / 1000.0,
                clockwise,
                t,
            ),
            Self::Projectile {
                speed,
                angle,
                location,
            } if speed % 5 == 0 && angle % 5 == 0 => {
                ffi::launch(speed.into(), angle.into(), location.gravity(), t)
            }
            Self::Spring {
                grams,
                stiffness,
                cm,
            } if grams % 500 == 0 && stiffness % 5 == 0 && cm % 5 == 0 => ffi::oscillate(
                f64::from(grams) / 1000.0,
                stiffness.into(),
                f64::from(cm) / 100.0,
                t,
            ),
            _ => return Err("Invalid control step".into()),
        }
        .map_err(|e| e.to_string())
    }
}

#[derive(Clone, Copy, Serialize)]
pub struct Frame {
    version: Version,
    sample: MotionSample,
    rate: f64,
    playing: bool,
    contact: bool,
}

#[derive(Serialize)]
pub struct Opening {
    spec: Spec,
    frame: Frame,
    trajectory: Vec<MotionSample>,
}

pub struct Motion {
    spec: Spec,
    frame: Frame,
    anchor: Option<Instant>,
}

impl Motion {
    pub(super) fn open(run_id: u64, spec: Spec) -> Result<(Self, Opening), String> {
        let sample = spec.sample(0.0)?;
        let frame = Frame {
            version: Version {
                run_id,
                generation: 0,
                sequence: 0,
            },
            sample,
            rate: 1.0,
            playing: false,
            contact: false,
        };
        let intervals = match spec {
            Spec::Projectile { .. } | Spec::Ramp { .. } | Spec::Circle { .. } => 256,
            Spec::Spring { .. } => 10 * 128, // 128 plot intervals per oscillation
        };
        let trajectory = (0..=intervals)
            .map(|i| spec.sample(sample.duration_s * (f64::from(i) / f64::from(intervals))))
            .collect::<Result<Vec<_>, _>>()?;
        Ok((
            Self {
                spec,
                frame,
                anchor: None,
            },
            Opening {
                spec,
                frame,
                trajectory,
            },
        ))
    }

    pub fn apply(
        &mut self,
        version: Version,
        action: Action,
        now: Instant,
    ) -> Result<Frame, String> {
        if self.frame.version != version {
            return Err("Stale motion command".into());
        }
        let mut next = self.frame;
        let end = next.sample.duration_s;
        next.contact = false;
        let time = match action {
            Action::Seek { .. } | Action::Reset | Action::Replay => {
                next.version.generation = next_id(version.generation)?;
                next.version.sequence = 0;
                next.playing = matches!(action, Action::Replay);
                if let Action::Seek { time_s } = action {
                    if !(0.0..=end).contains(&time_s) {
                        return Err("Seek outside observation interval".into());
                    }
                    time_s
                } else {
                    0.0
                }
            }
            _ => {
                next.version.sequence = next_id(version.sequence)?;
                let dt = match self.anchor {
                    Some(last) => {
                        now.checked_duration_since(last)
                            .ok_or("Playback clock moved backwards")?
                            .as_secs_f64()
                            * next.rate
                    }
                    None => 0.0,
                };
                if let Action::Rate { rate } = action {
                    if ![0.25, 0.5, 1.0, 2.0].contains(&rate) {
                        return Err("Invalid rate".into());
                    }
                    next.rate = rate;
                }
                next.playing = match action {
                    Action::Play => true,
                    Action::Pause | Action::Step => false,
                    _ => next.playing,
                };
                let step = if matches!(action, Action::Step) {
                    0.1
                } else {
                    0.0
                };
                let time = (next.sample.time_s + dt + step).min(end);
                let has_finish = match self.spec {
                    Spec::Projectile { .. } => true,
                    Spec::Ramp { .. } => next.sample.acceleration_m_s2 > 0.0,
                    _ => false,
                };
                next.contact = has_finish && next.sample.time_s < end && time == end;
                time
            }
        };
        next.sample = self.spec.sample(time)?;
        next.playing &= time < end;
        self.frame = next;
        self.anchor = next.playing.then_some(now);
        Ok(next)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::session::Lab;
    use std::time::Duration;

    const BALL: Spec = Spec::Projectile {
        speed: 20,
        angle: 45,
        location: Location::Earth,
    };
    const BLOCK: Spec = Spec::Spring {
        grams: 1000,
        stiffness: 10,
        cm: 20,
    };

    #[test]
    fn resting_blocks_and_circular_motion_never_report_arrival() {
        let now = Instant::now();
        for tenths in [0, 6] {
            let spec = Spec::Ramp {
                length: 8,
                angle: 30,
                tenths,
            };
            let (mut run, data) = Motion::open(1, spec).unwrap();
            let first = run.apply(data.frame.version, Action::Play, now).unwrap();
            let later = now + Duration::from_secs(8);
            let stop = run.apply(first.version, Action::Tick, later).unwrap();
            assert_eq!(stop.contact, tenths == 0);
            assert!(!stop.playing);
            assert!(
                !run.apply(stop.version, Action::Step, later)
                    .unwrap()
                    .contact
            );
        }
        let spec = Spec::Circle {
            radius_cm: 200,
            period_ms: 4000,
            clockwise: true,
        };
        let (mut run, data) = Motion::open(2, spec).unwrap();
        assert_eq!(data.trajectory[32].y_m, -2.0);
        let first = run.apply(data.frame.version, Action::Play, now).unwrap();
        let later = now + Duration::from_secs(8);
        let stop = run.apply(first.version, Action::Tick, later).unwrap();
        assert!(!stop.contact && !stop.playing);
    }

    #[test]
    fn projectile_has_one_landing_per_playback() {
        let (mut run, data) = Motion::open(1, BALL).unwrap();
        assert_eq!(data.trajectory[128].vy_m_s, 0.0);
        let now = Instant::now();
        let later = now + Duration::from_secs(10);
        let first = run.apply(data.frame.version, Action::Play, now).unwrap();
        assert!(run.apply(data.frame.version, Action::Reset, now).is_err());
        let land = run.apply(first.version, Action::Tick, later).unwrap();
        assert!(land.contact && !land.playing && land.sample.vy_m_s < 0.0);
        assert!(
            !run.apply(land.version, Action::Step, later)
                .unwrap()
                .contact
        );
    }

    #[test]
    fn spring_stops_after_ten_periods_without_contact() {
        let (mut run, data) = Motion::open(1, BLOCK).unwrap();
        let end = 10.0 * std::f64::consts::TAU / 10.0_f64.sqrt();
        assert!((data.frame.sample.duration_s - end).abs() < 1e-10);
        assert_eq!(data.trajectory.len(), 1281);
        let now = Instant::now();
        let mut frame = run.apply(data.frame.version, Action::Play, now).unwrap();
        for seconds in [4.0, end - 0.001, end + 0.001] {
            let at = now + Duration::from_secs_f64(seconds);
            frame = run.apply(frame.version, Action::Tick, at).unwrap();
            assert_eq!(frame.playing, seconds < end);
            assert!(!frame.contact);
        }
        assert_eq!(frame.sample.time_s, frame.sample.duration_s);
        assert_eq!(frame.sample.x_m, 0.2);
        assert_eq!(frame.sample.vx_m_s, 0.0);
    }

    #[test]
    fn switching_rejects_stale_events_and_invalid_settings() {
        let mut lab = Lab::default();
        let ball = lab.open_motion(BALL).unwrap();
        let block = lab.open_motion(BLOCK).unwrap();
        lab.close(ball.frame.version.run_id);
        let now = Instant::now();
        let v = block.frame.version;
        let run = lab.motion().unwrap();
        assert!(run.apply(ball.frame.version, Action::Play, now).is_err());
        assert!(run.apply(v, Action::Rate { rate: 3.0 }, now).is_err());
        assert_eq!(block.trajectory.len(), 1281);
        let time_s = block.frame.sample.duration_s / 40.0;
        let hit = run.apply(v, Action::Seek { time_s }, now).unwrap();
        assert!(hit.sample.vx_m_s < 0.0 && !hit.contact && hit.sample.x_m == 0.0);
        for cm in [0, 6, 45] {
            let bad = Spec::Spring {
                grams: 1000,
                stiffness: 10,
                cm,
            };
            assert!(lab.open_motion(bad).is_err());
        }
        assert!(lab.motion().is_ok());
    }
}
