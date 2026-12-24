#[cxx::bridge(namespace = "openfizika::desktop")]
pub mod ffi {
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
        fn impact_time_s() -> Result<f64>;
        fn sample(time_s: f64) -> Result<Sample>;
        fn advance(time_s: f64, dt_s: f64) -> Result<Step>;
    }
}
