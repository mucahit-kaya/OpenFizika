use std::{env, path::PathBuf};

fn main() {
    tauri_build::build();

    let core = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("../../../core");
    let sources = [
        "src/free_fall.cpp",
        "src/simple_pendulum.cpp",
        "src/motion.cpp",
    ];
    let mut build = cxx_build::bridge("src/bridge.rs");
    if matches!(env::var("CARGO_CFG_TARGET_ENV").as_deref(), Ok("msvc")) {
        // Enable C++ stack unwinding for exceptions caught at the CXX boundary.
        build.flag("/EHsc").flag("/utf-8");
    }
    build
        .file("src/bridge.cpp")
        .files(sources.map(|file| core.join(file)))
        .include(core.join("include"))
        .std("c++20")
        .compile("openfizika_models");

    for file in ["src/bridge.rs", "src/bridge.hpp", "src/bridge.cpp"] {
        println!("cargo:rerun-if-changed={file}");
    }
    for file in sources.into_iter().chain([
        "src/pendulum_rk4.hpp",
        "include/openfizika/free_fall.hpp",
        "include/openfizika/motion.hpp",
        "include/openfizika/simple_pendulum.hpp",
    ]) {
        println!("cargo:rerun-if-changed={}", core.join(file).display());
    }
}
