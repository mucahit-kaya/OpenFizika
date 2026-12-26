use std::{env, path::PathBuf};

fn main() {
    tauri_build::build();

    let core = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("../../../core");
    let sources = ["src/free_fall.cpp", "src/simple_pendulum.cpp"];
    cxx_build::bridge("src/bridge.rs")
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
        "include/openfizika/simple_pendulum.hpp",
    ]) {
        println!("cargo:rerun-if-changed={}", core.join(file).display());
    }
}
