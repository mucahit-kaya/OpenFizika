# <img src="apps/desktop/src-tauri/icons/icon.png" width="24" height="24" alt=""> OpenFizika

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![C++20](https://img.shields.io/badge/C%2B%2B-20-00599C.svg)](core/README.md)
![Tauri 2](https://img.shields.io/badge/Tauri-2-24C8D8.svg)
![Rust edition 2021](https://img.shields.io/badge/Rust%20edition-2021-B7410E.svg)
![Svelte 5](https://img.shields.io/badge/Svelte-5-FF3E00.svg)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6.svg)
[![Validation: Python 3.10+](https://img.shields.io/badge/Validation-Python%203.10%2B-blue.svg)](#verification)

OpenFizika is an open-source physics simulator in early development for
desktops and classroom whiteboards. On the home screen, choose **Table** to
see the graphs for each experiment or **Gallery** for larger illustrations.
The app starts in Table view and remembers your choice when local storage is available.

Select **Free fall** or **Simple pendulum** to open a paused experiment at
its default settings. **Back to main menu** ends the current run and returns
focus to the same experiment. The view, language, theme and board mode stay
the same as you move between screens.

![Table view lists Free fall and Simple pendulum with their graph labels above the Istanbul skyline.](docs/screenshots/table.png)

<details>
<summary>Gallery view</summary>

![Illustrated cards show a falling ball above a lake and a pendulum on the Moon.](docs/screenshots/gallery.png)

</details>

<details>
<summary>Free fall · Halfway</summary>

![Halfway through a 40 m drop on Earth, the ball is 30 m high. Both graph cursors mark 1.428 s.](docs/screenshots/free-fall.png)

</details>

<details>
<summary>Simple pendulum · First crossing</summary>

![A 1 m pendulum released at +30° on Earth swings left through zero at 0.510 s with angular velocity −1.6213 rad/s.](docs/screenshots/simple-pendulum.png)

</details>

In **Free fall**, start at rest 40 m above Earth without air resistance. Set a release height
from 1 to 50 m in whole metres and choose Earth, Moon or Mars. Each change
pauses the experiment at release. Reset and replay keep your settings.
Choose **Halfway** to compare the ball with both graphs. Three quarters of
the initial height remains, even though the flight times differ.
Use **Landscape** under **Display** to show or hide the illustrative background.

Choose Türkçe, English or Deutsch on first launch. Use the language button
next to the theme button to switch languages without interrupting playback.

In **Simple pendulum**, choose a length, release angle and location.
**First crossing** pauses at the first passage through the lowest point.
Compare the angle and signed angular velocity on the two graphs. The arrow
shows tangential velocity. Released from rest at 0°, the bob stays still
and has no measured period. **Restore angle** recalls the last nonzero release.

Open the book beside either experiment for three optional activities.
Predict, try the controls, then reopen the same activity to reveal the explanation.
Opening the guide pauses playback. Return to the experiment and select **Play**
to resume. Teacher notes cover [Free fall](docs/education/free-fall.md)
and [Simple pendulum](docs/education/simple-pendulum.md).

The desktop computes each state in C++. The labelled browser preview
interpolates [offline samples](apps/desktop/src/data/README.md) from a
separate dataset for each experiment.

## Run locally

See [OpenFizika Docs](website/README.md) to preview the technical documentation locally.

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

### Local Linux packages

Ordinary builds keep bundling disabled. With the native prerequisites above
and locked desktop dependencies, choose **one** command in `apps/desktop`.
The shared [package configuration](apps/desktop/src-tauri/tauri.packages.conf.json)
applies only to these commands.

```sh
npm run build:deb
npm run build:rpm
npm run build:linux
```

The last command builds both formats in one Vite and Cargo pass on the
native host. Look under `src-tauri/target/release/bundle/{deb,rpm}` or the
equivalent `release/bundle` in your `CARGO_TARGET_DIR`. Follow the
[package checks](docs/development/quality-gates.md#linux-package-checks)
to generate and independently verify checksums. The screenshots above are
from the earlier extracted Ubuntu amd64 DEB.

These are local previews. Installing `open-fizika` adds no update repository
or in-app updater. Use the system package manager to install newer standalone
packages manually. See [ADR-006](docs/decisions/ADR-006-distribution-and-updates.md).

### Linux startup

After installation, launch OpenFizika normally or run `/usr/bin/openfizika`.
The app uses the system graphics defaults unless you opt in. If the window
stays blank, close it and choose **Open in compatibility mode** from the
launcher's context menu, or run the same action from a terminal.

```sh
/usr/bin/openfizika --compatibility
```

After the language choice, **Just this once**, Escape or closing the dialog
uses compatibility mode for this run only. **Always use it** remembers the
choice for future launches. This disables WebKit's DMA-BUF renderer for
OpenFizika and may reduce graphics performance. To undo the choice, launch
with `--compatibility` again, select **Restore system defaults** and reopen
the app normally. The current session continues without restarting.

The Linux preference is stored in
`$XDG_CONFIG_HOME/io.github.mucahit-kaya.openfizika/graphics.json`, using
`$HOME/.config` if the config root is unset, empty or relative. If either
WebKit override below is inherited, OpenFizika respects it and skips the
prompt. For a one-off diagnostic use
`WEBKIT_DISABLE_DMABUF_RENDERER=1 /usr/bin/openfizika`. As a last resort,
try a separate launch with `WEBKIT_DISABLE_COMPOSITING_MODE=1 /usr/bin/openfizika`.
Never combine these flags or set them globally.

## Architecture

Cargo compiles both [C++20 models](core/README.md) directly through CXX.
The desktop build needs no prior CMake build or Python installation. The
executable runs offline. Rust owns the monotonic playback clock, rate and
frame order for one active run. It validates settings and maps each
location to its gravity. Pendulum plots use a rolling 20 s window.
Svelte uses the latest accepted configuration and one snapshot for the
scene, readouts and both plots.

Reset, seek and parameter changes start a paused generation at sequence zero.
In Free fall, only forward motion to first contact emits
an event. The clock stops there and preserves the incident velocity. Replay
starts a new interval. A native error offers a retry without loading preview data.

See the [architecture decisions](docs/decisions/README.md) and the
[OpenFizika design system](docs/design/OpenFizika-Design-System.md).

## Verification

Follow the [core build and validation instructions](core/README.md#verification)
to run CTest and the independent Python checks. They verify signed velocity
and contact timing. The optional `--desktop-csv` check compares native output
with all 288 bundled samples.

The Rust tests exercise all 150 drop settings through CXX, including 82 successive
0.1 s advances per drop. Browser interpolation is checked separately.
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

The [Simple pendulum contract](docs/experiments/simple-pendulum.md)
covers the model, desktop integration and preview accuracy.
After building the core with tests enabled, compare the pendulum with
the independent Python reference or request samples from the terminal.

```sh
.venv/bin/python validation/pendulum_reference.py
.venv/bin/python -m unittest discover -s validation -p 'test_*.py' -v
.venv/bin/python validation/validate_pendulum.py build/core/pendulum_probe
printf '1 9.81 0.5235987755982988\n0 0.1 1 20 20.001 0.1\n' | build/core/pendulum_probe
```

To regenerate and verify the pendulum preview, follow the
[offline dataset instructions](apps/desktop/src/data/README.md#simple-pendulum).

## Contributing

See the [contribution guide](CONTRIBUTING.md) for reporting bugs, proposing
experiments and documenting scientific checks. [ADR-006](docs/decisions/ADR-006-distribution-and-updates.md)
describes the planned distribution and update channels.

## License

[MIT](LICENSE) © 2026 Mücahit Kaya

The interface uses [Lucide icons](https://lucide.dev/license), including
[Atom](https://lucide.dev/icons/atom) in the toolbar. Vite includes the
third-party license notices in `dist/THIRD-PARTY-NOTICES.md`.

Made in Istanbul with ❤️
