# Development and validation {#development}

## Browser preview {#preview}

Use Node 22.x (at least 22.12) and npm. Run these commands from the repository root to start the interpolated preview at `http://127.0.0.1:5173`. Stop it with Ctrl+C before starting Tauri.

```sh
cd apps/desktop
npm ci
npm run dev
```

## Native app {#native}

For the native app, stay in `apps/desktop`. Install the platform prerequisites first. Linux builds need Rust and Cargo 1.93.1 or compatible, a C++20 compiler, pkg-config, GTK 3 and WebKitGTK 4.1 development files. The Tauri CLI starts Vite itself.

See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. From `apps/desktop` run the first command for development or the second for an executable without an installer.

```sh
npm run tauri dev
npm run tauri -- build --no-bundle
```

## Frontend and bridge {#tests}

After stopping development, check the frontend and Rust bridge in `apps/desktop`.

```sh
npm run check
npm test
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

## Physics validation {#validation}

Run CTest and the independent Python checks from the repository root. Python is only an offline reference. Compare signed samples at the same time, with separate interpolation tolerances for the browser.

Use CMake 3.20+, a C++20 compiler and Python 3.10+ in `.venv`. The portable gate checks repository conventions. CTest exercises the models. The Python validators compare trajectory samples, first contact, period and phase against independent expectations.

```sh
.venv/bin/python tools/quality_gate.py
cmake -S core -B build/core -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build/core --parallel 2
ctest --test-dir build/core --output-on-failure --no-tests=error
.venv/bin/python -m unittest discover -s validation -p 'test_*.py' -v
.venv/bin/python validation/validate_free_fall.py build/core/drop_probe --desktop-csv apps/desktop/src/data/earth-40m.csv
.venv/bin/python validation/validate_pendulum.py build/core/pendulum_probe
.venv/bin/python validation/validate_motion.py build/core/motion_probe
```

## Continuous integration {#ci}

Quality checks run on pull requests and pushes to main. For relevant, ready pull requests, Linux, Windows and macOS packaging follows the required checks. The artifacts are temporary. A separate workflow prepares a release draft from verified packages. The maintainer publishes it manually.

English sources · [CTest](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#verification) · [CI](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/development/quality-gates.md) · [GitHub Actions](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/.github/workflows/quality.yml)
