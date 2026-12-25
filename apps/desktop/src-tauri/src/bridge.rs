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

    // Only owned values cross the bridge. CXX translates C++ exceptions into errors.
    unsafe extern "C++" {
        include!("openfizika/src/bridge.hpp");
        fn impact_time_s(model: Model) -> Result<f64>;
        fn sample(model: Model, time_s: f64) -> Result<Sample>;
        fn advance(model: Model, time_s: f64, dt_s: f64) -> Result<Step>;
    }
}
