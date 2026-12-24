use std::{env, path::PathBuf};

fn main() {
    tauri_build::build();

    let core = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("../../../core");
    let source = core.join("src/free_fall.cpp");
    cxx_build::bridge("src/bridge.rs")
        .file("src/bridge.cpp")
        .file(&source)
        .include(core.join("include"))
        .std("c++20")
        .compile("openfizika_drop");

    for file in ["src/bridge.rs", "src/bridge.hpp", "src/bridge.cpp"] {
        println!("cargo:rerun-if-changed={file}");
    }
    println!("cargo:rerun-if-changed={}", source.display());
    println!(
        "cargo:rerun-if-changed={}",
        core.join("include/openfizika/free_fall.hpp").display()
    );
}
