use super::*;
use serde_json::json;
use std::time::Duration;

const EARTH: ffi::Model = ffi::Model {
    height_m: 40.0,
    gravity_m_s2: 9.81,
};
const T: f64 = 2.855686245854129;
const INCIDENT: f64 = -28.014282071829;

fn matches_reference(actual: f64, expected: f64) -> bool {
    (actual - expected).abs() <= 1e-8 + 1e-9 * expected.abs()
}

fn check(state: Sample, t: f64, h: f64, vy: f64) {
    assert!((state.time_s - t).abs() <= 1e-12 + 1e-12 * t.abs());
    assert!(matches_reference(state.height_m, h), "{state:?}");
    assert!(matches_reference(state.velocity_m_s, vy), "{state:?}");
}

fn start() -> Session {
    Session::open(1).unwrap().0
}

fn send(session: &mut Session, action: Action, now: Instant) -> Frame {
    session
        .apply(session.snapshot.version, action, now)
        .unwrap()
}

#[test]
fn native_samples_and_signed_reference() {
    assert!((ffi::impact_time_s(EARTH).unwrap() - T).abs() < 1e-12);
    let at_one = ffi::sample(EARTH, 1.0).unwrap();
    check(at_one, 1.0, 35.095, -9.81);
    assert!(!matches_reference(-at_one.velocity_m_s, -9.81));
    check(
        ffi::sample(EARTH, T / 2.0).unwrap(),
        T / 2.0,
        30.0,
        -14.0071410359145,
    );
    let step = ffi::advance(EARTH, 0.0, 2.854).unwrap();
    assert!(!step.contact);
    check(step.sample, 2.854, 0.04722502, -27.99774);
    let arrival = ffi::advance(EARTH, step.sample.time_s, T - step.sample.time_s).unwrap();
    assert!(arrival.contact);
    check(arrival.sample, T, 0.0, INCIDENT);
    assert!(!ffi::advance(EARTH, T, 0.1).unwrap().contact);
}

#[test]
fn wire_format_and_silent_trajectory() {
    let mut slot = Lab::default();
    let opening = slot.open_drop().unwrap();
    assert_eq!(opening.trajectory.len(), 288);
    assert!(opening
        .trajectory
        .windows(2)
        .all(|p| p[0].time_s < p[1].time_s));
    let half = *opening
        .trajectory
        .iter()
        .find(|p| p.time_s == T / 2.0)
        .unwrap();
    check(half, T / 2.0, 30.0, -14.0071410359145);
    check(*opening.trajectory.last().unwrap(), T, 0.0, INCIDENT);
    let serialized = serde_json::to_value(opening).unwrap();
    assert_eq!(
        serialized["frame"],
        json!({
            "snapshot":{"run_id":1,"generation":0,"sequence":0,
                        "time_s":0.0,"height_m":40.0,"velocity_m_s":0.0},
            "playing":false,"rate":1.0,"contact":false
        })
    );
    let action: Action =
        serde_json::from_str(r#"{"type":"seek","time_s":2.855686245854129}"#).unwrap();
    let frame = send(slot.drop_session().unwrap(), action, Instant::now());
    assert_eq!(frame.snapshot.sample.time_s, T);
    assert!(!frame.contact && !frame.playing);
    assert!(serde_json::to_value(frame)
        .unwrap()
        .get("trajectory")
        .is_none());
    assert!(serde_json::from_str::<Action>(r#"{"type":"seek","time_s":null}"#).is_err());
    assert!(serde_json::from_str::<Action>(r#"{"type":"fly"}"#).is_err());
}

#[test]
fn invalid_commands_are_atomic_and_cpp_exceptions_become_errors() {
    let mut s = start();
    let now = Instant::now();
    send(&mut s, Action::Play, now);
    let before = s.snapshot;
    for value in [-1.0, f64::INFINITY, f64::NAN] {
        assert!(ffi::sample(EARTH, value)
            .unwrap_err()
            .what()
            .contains("finite"));
        assert!(ffi::advance(EARTH, 0.0, value).is_err());
        assert!(s
            .apply(before.version, Action::Seek { time_s: value }, now)
            .is_err());
        assert!(s
            .apply(before.version, Action::Rate { rate: value }, now)
            .is_err());
    }
    assert!(s
        .apply(before.version, Action::Seek { time_s: T + 1.0 }, now)
        .is_err());
    assert!(s
        .apply(before.version, Action::Rate { rate: 3.0 }, now)
        .is_err());
    assert!(s
        .apply(before.version, Action::Tick, now - Duration::from_millis(1))
        .is_err());
    assert_eq!(s.snapshot, before);
    assert_eq!(s.anchor, Some(now));
    assert_eq!(s.rate, 1.0);
    s.snapshot.version.sequence = MAX_ID;
    assert!(s.apply(s.snapshot.version, Action::Step, now).is_err());
    assert_eq!(s.snapshot.version.sequence, MAX_ID);
}

#[test]
fn generations_and_stale_commands() {
    let now = Instant::now();
    let mut s = start();
    let old = s.snapshot.version;
    send(&mut s, Action::Play, now);
    assert!(s.apply(old, Action::Reset, now).is_err());
    for (generation, action) in [
        Action::Seek { time_s: 2.854 },
        Action::Seek { time_s: 1.0 },
        Action::Reset,
        Action::Reset,
    ]
    .into_iter()
    .enumerate()
    {
        let previous = s.snapshot.version;
        let frame = send(&mut s, action, now);
        assert_eq!(frame.snapshot.version.generation, generation as u64 + 1);
        assert_eq!(frame.snapshot.version.sequence, 0);
        assert!(!frame.playing && !frame.contact);
        match generation {
            0 => check(frame.snapshot.sample, 2.854, 0.04722502, -27.99774),
            1 => check(frame.snapshot.sample, 1.0, 35.095, -9.81),
            _ => check(frame.snapshot.sample, 0.0, 40.0, 0.0),
        }
        assert!(s.apply(previous, Action::Play, now).is_err());
        assert_eq!(s.snapshot, frame.snapshot);
    }
    let mut slot = Lab {
        run_id: old.run_id,
        active: Some(Active::Drop(s)),
    };
    slot.open_drop().unwrap();
    assert!(slot
        .drop_session()
        .unwrap()
        .apply(old, Action::Step, now)
        .is_err());
}

#[test]
fn rate_and_pause_charge_each_interval_once() {
    let mut s = start();
    let now = Instant::now();
    let at = |ms| now + Duration::from_millis(ms);
    send(&mut s, Action::Play, now);
    let rate = send(&mut s, Action::Rate { rate: 2.0 }, at(1000));
    check(rate.snapshot.sample, 1.0, 35.095, -9.81);
    send(&mut s, Action::Tick, at(1200));
    let paused = send(&mut s, Action::Pause, at(1425));
    check(paused.snapshot.sample, 1.85, 23.2126375, -18.1485);
    assert_eq!(
        send(&mut s, Action::Tick, at(5000)).snapshot.sample,
        paused.snapshot.sample
    );
    send(&mut s, Action::Play, at(6000));
    let final_frame = send(&mut s, Action::Rate { rate: 0.25 }, at(7000));
    assert!(final_frame.contact && !final_frame.playing);
    check(final_frame.snapshot.sample, T, 0.0, INCIDENT);
}

#[test]
fn exactly_one_contact_per_forward_interval() {
    let mut s = start();
    let now = Instant::now();
    for index in 1..=30 {
        let frame = send(&mut s, Action::Step, now);
        assert_eq!(frame.contact, index == 29);
        if index >= 29 {
            assert!(!frame.playing);
            check(frame.snapshot.sample, T, 0.0, INCIDENT);
        }
    }
    let replay = send(&mut s, Action::Replay, now);
    assert!(replay.playing && !replay.contact);
    assert_eq!(replay.snapshot.version.generation, 1);
    assert_eq!(replay.snapshot.version.sequence, 0);
    check(replay.snapshot.sample, 0.0, 40.0, 0.0);
    let overshoot = send(&mut s, Action::Tick, now + Duration::from_secs(3));
    assert!(overshoot.contact && !overshoot.playing);
    check(overshoot.snapshot.sample, T, 0.0, INCIDENT);
    assert!(!send(&mut s, Action::Pause, now).contact);
    send(&mut s, Action::Seek { time_s: T - 0.1 }, now);
    let exact = send(&mut s, Action::Step, now);
    assert!(exact.contact && !exact.playing);
    check(exact.snapshot.sample, T, 0.0, INCIDENT);
}

#[test]
fn configuration_is_atomic_idempotent_and_versioned() {
    let now = Instant::now();
    let mut s = start();
    send(&mut s, Action::Rate { rate: 0.5 }, now);
    let stale = s.snapshot.version;
    send(&mut s, Action::Play, now);
    let before = s.snapshot;
    for raw in [
        r#"{"height_m":-1,"location":"moon"}"#,
        r#"{"height_m":2.5,"location":"moon"}"#,
        r#"{"height_m":null,"location":"earth"}"#,
        r#"{"height_m":1,"location":"sun"}"#,
        r#"{"height_m":1,"location":"mars","gravity_m_s2":2}"#,
    ] {
        assert!(serde_json::from_str::<Parameters>(raw).is_err());
    }
    for height_m in [0, 51, 255] {
        assert!(s
            .configure(
                before.version,
                Parameters {
                    height_m,
                    location: Location::Moon
                }
            )
            .is_err());
    }
    let moon = Parameters {
        height_m: 50,
        location: Location::Moon,
    };
    assert!(s.configure(stale, moon).is_err());
    assert!(s.configure(before.version, s.parameters).unwrap().is_none());
    assert_eq!(s.snapshot, before);
    assert_eq!(s.anchor, Some(now));
    assert_eq!(s.end, T);
    let result = s.configure(before.version, moon).unwrap().unwrap();
    assert_eq!(result.frame.rate, 0.5);
    assert!(!result.frame.playing && !result.frame.contact);
    assert_eq!(
        result.frame.snapshot.version,
        Version {
            run_id: 1,
            generation: 1,
            sequence: 0
        }
    );
    assert_eq!(result.parameters, moon);
    assert_eq!(result.gravity_m_s2, 1.62);
    check(result.frame.snapshot.sample, 0.0, 50.0, 0.0);
    assert!(s.apply(before.version, Action::Tick, now).is_err());
    let old = s.snapshot.version;
    send(&mut s, Action::Step, now);
    let reset = send(&mut s, Action::Reset, now);
    assert!(s
        .configure(
            old,
            Parameters {
                height_m: 1,
                location: Location::Mars
            }
        )
        .is_err());
    assert_eq!(s.snapshot, reset.snapshot);
    let replay = send(&mut s, Action::Replay, now);
    check(replay.snapshot.sample, 0.0, 50.0, 0.0);
    assert_eq!(s.parameters, moon);
    assert_eq!(s.rate, 0.5);
    assert!(ffi::impact_time_s(ffi::Model {
        height_m: 1.0,
        gravity_m_s2: 0.0
    })
    .is_err());
}

#[test]
fn all_release_settings_through_cpp() {
    let mut s = start();
    let now = Instant::now();
    let mut worst = [0.0_f64; 3];
    for (location, g) in [
        (Location::Earth, 9.81),
        (Location::Moon, 1.62),
        (Location::Mars, 3.71),
    ] {
        for height_m in 1..=50 {
            let h = f64::from(height_m);
            let end = (2.0 * h / g).sqrt();
            let incident = -(2.0 * g * h).sqrt();
            let parameters = Parameters { height_m, location };
            let opening = s
                .configure(s.snapshot.version, parameters)
                .unwrap()
                .unwrap();
            let version = opening.frame.snapshot.version;
            assert_eq!(opening.parameters, parameters);
            assert_eq!(opening.gravity_m_s2, g);
            assert!((opening.duration_s - end).abs() <= 1e-12 + 1e-12 * end);
            assert_eq!(version.sequence, 0);
            assert!(!opening.frame.playing && !opening.frame.contact);
            check(opening.frame.snapshot.sample, 0.0, h, 0.0);
            let half = send(&mut s, Action::Seek { time_s: end / 2.0 }, now);
            check(half.snapshot.sample, end / 2.0, 0.75 * h, incident / 2.0);
            assert!(opening.trajectory.contains(&half.snapshot.sample));
            assert!(!half.contact);
            if height_m == 40 {
                let one = send(&mut s, Action::Seek { time_s: 1.0 }, now);
                check(one.snapshot.sample, 1.0, h - g / 2.0, -g);
            }
            let exact = ffi::advance(parameters.model(), 0.0, end).unwrap();
            assert!(exact.contact);
            check(exact.sample, end, 0.0, incident);
            assert_eq!(opening.trajectory.last(), Some(&exact.sample));
            let reset = send(&mut s, Action::Reset, now);
            let mut events = Vec::new();
            for index in 1..=82 {
                let frame = send(&mut s, Action::Step, now);
                let t = (f64::from(index) / 10.0).min(end);
                let state = frame.snapshot.sample;
                let height = h - g * t * t / 2.0;
                check(state, t, height, -g * t);
                worst[0] = worst[0].max((state.time_s - t).abs());
                worst[1] = worst[1].max((state.height_m - height).abs());
                worst[2] = worst[2].max((state.velocity_m_s + g * t).abs());
                if frame.contact {
                    events.push(frame.snapshot.version);
                }
                if t == end {
                    assert_eq!(state, exact.sample);
                }
            }
            assert_eq!(
                events,
                [Version {
                    sequence: (end * 10.0).ceil() as u64,
                    ..reset.snapshot.version
                }]
            );
        }
    }
    println!(
        "150 drops, 12300 steps. Max absolute errors: {} s, {} m, {} m/s",
        worst[0], worst[1], worst[2]
    );
}

#[test]
fn timeline_endpoint_survives_ipc() {
    let mut s = start();
    for location in [Location::Earth, Location::Moon, Location::Mars] {
        for height_m in 1..=50 {
            let parameters = Parameters { height_m, location };
            let opening = s
                .configure(s.snapshot.version, parameters)
                .unwrap()
                .unwrap();
            let wire = json!({"type":"seek", "time_s":opening.duration_s}).to_string();
            let action = serde_json::from_str::<Action>(&wire).unwrap();
            let end = send(&mut s, action, Instant::now());
            assert_eq!(end.snapshot.sample.time_s, opening.duration_s);
            assert!(!end.contact);
        }
    }
}

#[test]
fn mars_near_ground_is_airborne_until_step_33() {
    let mut s = start();
    let now = Instant::now();
    let parameters = Parameters {
        height_m: 19,
        location: Location::Mars,
    };
    s.configure(s.snapshot.version, parameters)
        .unwrap()
        .unwrap();
    let end = (38.0_f64 / 3.71).sqrt();
    let incident = -(38.0_f64 * 3.71).sqrt();
    for index in 1..=34 {
        let frame = send(&mut s, Action::Step, now);
        assert_eq!(frame.snapshot.version.sequence, index);
        assert_eq!(frame.contact, index == 33);
        assert!(!frame.playing);
        let sample = frame.snapshot.sample;
        match index {
            32 => {
                check(sample, 3.2, 0.0048, -11.872);
                assert!(sample.time_s < s.end && sample.height_m > 0.0);
            }
            33 | 34 => {
                check(sample, end, 0.0, incident);
                assert_eq!(sample.height_m, 0.0);
            }
            _ => {}
        }
    }
}
