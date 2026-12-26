use super::*;
use std::time::Duration;

fn compare(s: SwingSample, angle: f64, velocity: f64) {
    assert!((s.angle_rad - angle).abs() <= 1e-8);
    assert!((s.angular_velocity_rad_s - velocity).abs() <= 1e-7);
}

#[test]
fn bridge_and_wire_format() {
    assert!(ffi::make_pendulum(0.0, 9.81, 0.5).is_err());
    let (s, o) = Swing::open(1).unwrap();
    assert!(s.model.sample(-0.1).is_err());
    compare(
        s.model.sample(0.1).unwrap(),
        0.499247399252,
        -0.483555348858,
    );
    let p = o.period_s.unwrap();
    for (t, a, v) in [
        (p / 4.0, 0.0, -1.62129009673),
        (p / 2.0, -30f64.to_radians(), 0.0),
        (p * 0.75, 0.0, 1.62129009673),
    ] {
        compare(s.model.sample(t).unwrap(), a, v);
    }
    let peak = s
        .model
        .sample(p / 4.0)
        .unwrap()
        .angular_velocity_rad_s
        .abs();
    let grid = (0..=500)
        .map(|i| {
            s.model
                .sample(i as f64 * 0.04)
                .unwrap()
                .angular_velocity_rad_s
                .abs()
        })
        .fold(0.0, f64::max);
    assert!((grid - 1.621284438347711).abs() < 1e-12 && peak > grid);
    let wire = serde_json::to_value(o).unwrap();
    assert_eq!(wire["window"]["samples"].as_array().unwrap().len(), 801);
    // The front end compares the requested SI configuration exactly.
    assert_eq!(wire["parameters"]["initial_angle_rad"], 0.5235987755982988);
    let frame = &wire["frame"];
    assert_eq!(frame.as_object().unwrap().len(), 3);
    assert_eq!(frame["snapshot"].as_object().unwrap().len(), 6);
    assert_eq!(frame["snapshot"]["angular_velocity_rad_s"], 0.0);
    assert!(frame.get("contact").is_none());
}

#[test]
fn settings_and_signed_crossings() {
    let (mut s, o) = Swing::open(1).unwrap();
    let params = o.parameters;
    for (location, period) in [
        (Location::Earth, 2.04098988951913),
        (Location::Moon, 5.02247576441255),
        (Location::Mars, 3.31885594480813),
    ] {
        let reply = s
            .configure(s.snapshot.version, Parameters { location, ..params })
            .unwrap();
        assert!((reply.period_s.unwrap() - period).abs() < 1e-10);
    }
    for (length_m, location, deg, speed) in [
        (0.25, Location::Earth, 30.0_f64, -3.242580193456632),
        (2.0, Location::Moon, -60.0, 0.9),
        (0.25, Location::Earth, 60.0, -9.81_f64.sqrt() * 2.0),
    ] {
        let reply = s
            .configure(
                s.snapshot.version,
                Parameters {
                    length_m,
                    location,
                    initial_angle_rad: deg.to_radians(),
                },
            )
            .unwrap();
        compare(
            s.model.sample(reply.period_s.unwrap() / 4.0).unwrap(),
            0.0,
            speed,
        );
    }
    for deg in [-1.0_f64, 1.0, 0.0] {
        let reply = s
            .configure(
                s.snapshot.version,
                Parameters {
                    initial_angle_rad: deg.to_radians(),
                    ..params
                },
            )
            .unwrap();
        if let Some(t) = reply.period_s {
            assert!(s.model.sample(t / 4.0).unwrap().angular_velocity_rad_s * deg < 0.0);
        } else {
            assert_eq!(deg, 0.0);
            compare(s.model.sample(500.0).unwrap(), 0.0, 0.0);
            assert!(serde_json::to_value(reply).unwrap()["period_s"].is_null());
        }
    }
}

#[test]
fn clock_and_bounded_windows() {
    let (mut s, o) = Swing::open(42).unwrap();
    let t = Instant::now();
    for (ms, action, expected, playing) in [
        (0, Action::Play, 0.0, true),
        (500, Action::Rate { rate: 2.0 }, 0.5, true),
        (600, Action::Step, 0.8, false),
        (800, Action::Play, 0.8, true),
        (900, Action::Pause, 1.0, false),
        (1000, Action::Play, 1.0, true),
        (1200, Action::Seek { time_s: 19.999 }, 19.999, false),
        (1300, Action::Play, 19.999, true),
        (1301, Action::Tick, 20.001, true),
    ] {
        let f = s
            .apply(s.snapshot.version, action, t + Duration::from_millis(ms))
            .unwrap();
        assert_eq!(f.playing, playing);
        assert!((f.snapshot.sample.time_s - expected).abs() < 1e-12);
    }
    let p = o.period_s.unwrap();
    for time_s in [20.0, 100.0 * p, p * 1e6 - 0.01] {
        s.apply(s.snapshot.version, Action::Seek { time_s }, t)
            .unwrap();
        let w = s.window(s.snapshot.version, time_s - 10.0).unwrap();
        assert_eq!(w.samples.len(), 801);
        assert!(w.end_s >= time_s && w.end_s / p <= 1e6);
        assert!((w.samples.last().unwrap().time_s - w.end_s).abs() < 1e-12);
    }
    let old = s.snapshot;
    assert_eq!(
        s.apply(old.version, Action::Step, t).unwrap_err(),
        "pendulum_range"
    );
    assert_eq!(s.snapshot, old);
    let new = s.configure(old.version, o.parameters).unwrap();
    assert_eq!(new.frame.rate, 2.0);
    assert_eq!(new.frame.snapshot.sample.time_s, 0.0);
    assert!(!new.frame.playing);
    assert!(s.window(old.version, 0.0).is_err());
    assert!(s.window(s.snapshot.version, f64::NAN).is_err());
}

#[test]
fn ownership_and_atomic_replacement() {
    let mut lab = Lab::default();
    let drop = lab.open_drop().unwrap().frame.snapshot.version;
    let o = lab.open_pendulum().unwrap();
    let old = o.frame.snapshot.version;
    assert_eq!(old.run_id, drop.run_id + 1);
    lab.close(drop.run_id);
    assert!(lab.drop_session().is_err());
    let s = lab.pendulum().unwrap();
    let now = Instant::now();
    for p in [
        Parameters {
            length_m: 0.317,
            ..o.parameters
        },
        Parameters {
            length_m: f64::NAN,
            ..o.parameters
        },
        Parameters {
            initial_angle_rad: 1.2,
            ..o.parameters
        },
    ] {
        assert!(s.configure(old, p).is_err());
    }
    assert!(s.apply(drop, Action::Play, now).is_err());
    assert!(s.apply(old, Action::Rate { rate: 3.0 }, now).is_err());
    assert!(s.apply(old, Action::Replay, now).is_err());
    s.apply(old, Action::Step, now).unwrap();
    assert!(s.apply(old, Action::Step, now).is_err());
    assert!(s.configure(old, o.parameters).is_err());
    std::thread::spawn(move || {
        let swing = lab.pendulum().unwrap();
        compare(
            swing.model.sample(0.1).unwrap(),
            0.499247399252,
            -0.483555348858,
        );
        let id = lab.open_drop().unwrap().frame.snapshot.version.run_id;
        assert!(lab.pendulum().is_err());
        lab.close(id);
        assert!(lab.active.is_none());
    })
    .join()
    .unwrap();
}
