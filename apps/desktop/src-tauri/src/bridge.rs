#[cxx::bridge(namespace = "openfizika::desktop")]
pub mod ffi {
    #[derive(Clone, Copy)]
    struct Model {
        height_m: f64,
        gravity_m_s2: f64,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Serialize)]
    struct Sample {
        time_s: f64,
        height_m: f64,
        velocity_m_s: f64,
    }

    struct Step {
        sample: Sample,
        contact: bool,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Serialize)]
    struct SwingSample {
        time_s: f64,
        angle_rad: f64,
        angular_velocity_rad_s: f64,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Serialize)]
    struct MotionSample {
        time_s: f64,
        duration_s: f64,
        x_m: f64,
        y_m: f64,
        vx_m_s: f64,
        vy_m_s: f64,
        acceleration_m_s2: f64,
    }

    // Only owned values cross the bridge. CXX translates C++ exceptions into errors.
    unsafe extern "C++" {
        include!("openfizika/src/bridge.hpp");
        #[namespace = "openfizika"]
        type SimplePendulum;
        fn make_pendulum(
            length_m: f64,
            gravity_m_s2: f64,
            initial_angle_rad: f64,
        ) -> Result<UniquePtr<SimplePendulum>>;
        fn read_period(model: &SimplePendulum, seconds: &mut f64) -> bool;
        fn swing(model: &SimplePendulum, time_s: f64) -> Result<SwingSample>;

        fn launch(speed: f64, angle: f64, gravity: f64, time_s: f64) -> Result<MotionSample>;
        fn oscillate(mass: f64, k: f64, amplitude: f64, time_s: f64) -> Result<MotionSample>;

        fn slide(length: f64, angle: f64, friction: f64, time_s: f64) -> Result<MotionSample>;
        fn rotate_mass(
            radius: f64,
            period: f64,
            clockwise: bool,
            time_s: f64,
        ) -> Result<MotionSample>;

        fn impact_time_s(model: Model) -> Result<f64>;
        fn sample(model: Model, time_s: f64) -> Result<Sample>;
        fn advance(model: Model, time_s: f64, dt_s: f64) -> Result<Step>;
    }
}
