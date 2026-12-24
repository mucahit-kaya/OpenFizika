# <img src="apps/desktop/src-tauri/icons/icon.png" width="40" height="40" align="middle" alt=""> OpenFizika

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![C++20](https://img.shields.io/badge/C%2B%2B-20-00599C.svg)](core/README.md)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8D8.svg)
![Rust edition 2021](https://img.shields.io/badge/Rust%20edition-2021-B7410E.svg)
![Svelte 5](https://img.shields.io/badge/Svelte-5-FF3E00.svg)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6.svg)
[![Validation: Python 3.10+](https://img.shields.io/badge/Validation-Python%203.10%2B-blue.svg)](#verification)

OpenFizika is an open-source physics simulator in early development for
desktops and classroom whiteboards. The first experiment, **Free fall**, uses
the same Svelte 5 and TypeScript interface in a browser and a Tauri 2 window.

Play the example or choose **Halfway** to compare the ball with both graphs.
Halfway through the fall time, the ball is still 30 m above the ground.
The model starts at rest 40 m above ground on Earth without air resistance.
The desktop app computes each state in C++. The browser preview interpolates
the [example CSV](apps/desktop/src/data/README.md) between recorded model
times. Its intermediate heights are approximate.

## Run locally

Use Node.js 22.12 or later in the 22.x series and npm. From a fresh checkout,
install the locked dependencies and start the browser development server.

```sh
cd apps/desktop
npm ci
npm run dev
```

Open [the experiment](http://127.0.0.1:5173). To use the native window, first
stop the standalone server with Ctrl+C. Install Rust and Cargo (1.93.1 or a
compatible newer release) and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)
for your platform. Ubuntu builds need a C++20 compiler, pkg-config, WebKitGTK 4.1
and GTK 3 development files. From `apps/desktop`, run the local CLI.

```sh
npm run tauri dev
```

This command starts Vite on the same address. Open that URL in a browser
alongside the native window. Each window has its own playback position.

For a browser build, run `npm run build` then `npm run preview` and open
http://127.0.0.1:4173. Use `npm run tauri -- build --no-bundle` to build the
desktop executable without an installer.

On Linux, if the window stays blank and WebKit reports `Failed to create GBM
buffer`, disable its DMA-BUF renderer for that launch. Use either command
from `apps/desktop` for development or for an existing release build.

```sh
WEBKIT_DISABLE_DMABUF_RENDERER=1 npm run tauri dev
WEBKIT_DISABLE_DMABUF_RENDERER=1 ./src-tauri/target/release/openfizika
```

## Architecture

Cargo compiles the [C++20 model](core/README.md) directly through CXX.
The desktop build needs no prior CMake build or Python installation. The
executable runs offline. Rust owns the monotonic playback clock, rate and
frame order. Svelte loads the trajectory once per session and displays each
accepted state in the scene, readouts and both plots.

Reset and seek pause playback. Only forward motion to first contact emits
an event. The clock stops there and preserves the incident velocity. Replay
starts a new interval. A native error offers a retry without loading the CSV.

See the [architecture decisions](docs/decisions/README.md) and the
[OpenFizika design system](docs/design/OpenFizika-Design-System.md).

## Verification

Follow the [core build and validation instructions](core/README.md#verification)
to run CTest and the independent Python checks. They verify signed velocity
and contact timing. The optional `--desktop-csv` check compares native output
with all 288 bundled samples.

From `apps/desktop`, check the preview, ordering, bridge and session with

```sh
npm test
npm run check
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

The separate fixture checks use only the Python 3.10+ standard library.
Run them from the repository root.

```sh
python tools/quality_gate.py
```

Use `python tools/quality_gate.py --json` for machine-readable results.
Run `python tools/check_skills.py` or `python tools/check_contracts.py` for
individual results. The [development checks](docs/development/quality-gates.md)
cover reference cases and contract examples.

## Contributing

See the [contribution guide](CONTRIBUTING.md) for reporting bugs, proposing
experiments and documenting scientific checks. [ADR-006](docs/decisions/ADR-006-distribution-and-updates.md)
describes the planned distribution and update channels.

## License

[MIT](LICENSE) © 2026 Mücahit Kaya

The interface uses [Lucide icons](https://lucide.dev/license), including
[Atom](https://lucide.dev/icons/atom) in the toolbar. Vite includes the
third-party license notices in `dist/THIRD-PARTY-NOTICES.md`.
