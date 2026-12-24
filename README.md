# OpenFizika

OpenFizika is an open-source project for teaching physics through interactive
experiments on desktops and classroom whiteboards. It is in early development.
The repository contains design specifications and executable scientific checks.
There is no runnable desktop application yet.

The first planned experiment is **free fall**. Students will vary the release
height and gravity, then compare the motion with synchronized height and speed
graphs. Halfway through the fall time for a 40 m drop from rest without air
resistance, the object is still 30 m above the ground.

## Planned architecture

A standalone C++20 library will calculate physical states in SI units. Rust and
Tauri 2 will manage offline playback sessions. Svelte 5 and TypeScript will
present the experiment, controls and measurements.

See the [architecture decisions](docs/decisions/README.md) and the
[OpenFizika design system](docs/design/OpenFizika-Design-System.md).

## Verification

Scientific validation uses independent Python calculations with explicit
tolerances. Checks distinguish signed velocity from speed and test contact
timing separately from the state at impact.

Run the full check from the repository root with Python 3.10 or later.
Only the standard library is required.

```sh
python tools/quality_gate.py
```

Use `python tools/quality_gate.py --json` for machine-readable results.
Run `python tools/check_skills.py` or `python tools/check_contracts.py` for
individual results. The [development checks](docs/development/quality-gates.md)
cover reference cases and contract examples.

## License

[MIT](LICENSE) © 2026 Mücahit Kaya
