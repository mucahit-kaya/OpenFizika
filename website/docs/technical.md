---
title: "Technical guide"
description: "Build locally and trace a reading from the desktop to the physics core."
section: guide
---

## Local development

From the repository root, use Node 22.x (at least 22.12) and npm. The first command group starts the interpolated browser preview at `http://127.0.0.1:5173`. Stop it with Ctrl+C before starting Tauri.

```sh
cd apps/desktop
npm ci
npm run dev
```

For the native app, stay in `apps/desktop`. Install the platform prerequisites first. Linux builds need Rust and Cargo 1.93.1 or compatible, a C++20 compiler, pkg-config, GTK 3 and WebKitGTK 4.1 development files. The Tauri CLI starts Vite itself.

```sh
npm run tauri dev
```

## One reading through the stack

A Svelte control sends a typed Tauri command. Rust validates parameters, owns the monotonic clock and sequences requests for one active run. CXX carries SI values into the C++20 model. Rust returns a snapshot. Svelte rejects stale replies before updating the scene, readings and both cursors together.

A seek starts a paused generation. Free fall ends at first contact with incident velocity. A pendulum keeps oscillating past its rolling 20 s plot window. Browser sessions interpolate the drop CSV or a separate set of pendulum quarter cycles. A native error offers retry and never silently switches to the preview.

## Checks and packaging

After stopping development, check the frontend and Rust bridge in `apps/desktop`.

```sh
npm run check
npm test
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

Run CTest and the independent Python checks from the repository root. Python is only an offline reference. Compare signed samples at the same time, with separate interpolation tolerances for the browser.

```sh
cmake -S core -B build/core -DBUILD_TESTING=ON
cmake --build build/core
ctest --test-dir build/core --output-on-failure --no-tests=error
python3 validation/validate_free_fall.py build/core/drop_probe
python3 validation/validate_pendulum.py build/core/pendulum_probe
```

In `apps/desktop` use `npm run build:deb`, `npm run build:rpm` or `npm run build:linux` for both. Ordinary builds leave bundling off. Quality CI checks pull requests and pushes to main. The separate Linux workflow builds native x86_64 and ARM64 artifacts on relevant pull requests or manual request. Installation and rendering need device tests.

## Contributing and sources

Include the smallest reproducer, expected units, observed values and focused test commands. For model changes state assumptions and independent tolerances first. ADRs 001–006 are accepted. ADR-007 remains proposed. The links below refer to the desktop baseline in English.

[Desktop](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src-tauri/src/main.rs) · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/core/README.md) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src/data/README.md) · [Python](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/validation/pendulum_reference.py) · [CI](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/development/quality-gates.md) · [ADRs](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/README.md) · [Contributing](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/CONTRIBUTING.md)
