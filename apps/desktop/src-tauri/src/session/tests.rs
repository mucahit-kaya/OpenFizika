use super::*;
use serde_json::json;
use std::time::Duration;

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
    let mut slot = None;
    Session::open(&mut slot).unwrap();
    slot.unwrap()
}

fn send(session: &mut Session, action: Action, now: Instant) -> Frame {
    session
        .apply(session.snapshot.version, action, now)
        .unwrap()
}

#[test]
fn native_samples_and_signed_reference() {
    assert!((ffi::impact_time_s().unwrap() - T).abs() < 1e-12);
    let at_one = ffi::sample(1.0).unwrap();
    check(at_one, 1.0, 35.095, -9.81);
    assert!(!matches_reference(-at_one.velocity_m_s, -9.81));
    check(
        ffi::sample(T / 2.0).unwrap(),
        T / 2.0,
        30.0,
        -14.0071410359145,
    );
    let step = ffi::advance(0.0, 2.854).unwrap();
    assert!(!step.contact);
    check(step.sample, 2.854, 0.04722502, -27.99774);
    let arrival = ffi::advance(step.sample.time_s, T - step.sample.time_s).unwrap();
    assert!(arrival.contact);
    check(arrival.sample, T, 0.0, INCIDENT);
    assert!(!ffi::advance(T, 0.1).unwrap().contact);
}

#[test]
fn wire_format_and_silent_trajectory() {
    let mut slot = None;
    let opening = Session::open(&mut slot).unwrap();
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
    let frame = send(slot.as_mut().unwrap(), action, Instant::now());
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
        assert!(ffi::sample(value).unwrap_err().what().contains("finite"));
        assert!(ffi::advance(0.0, value).is_err());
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
    let mut slot = Some(s);
    Session::open(&mut slot).unwrap();
    assert!(slot
        .as_mut()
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
