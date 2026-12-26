# OpenFizika development checks

Run these checks from the repository root with Python 3.10 or later. They use only the standard library and work offline.

| Command | Scope |
| --- | --- |
| `python tools/quality_gate.py` | Check required guides, ADR-005, design resources, skills and contracts |
| `python tools/quality_gate.py --json` | Run the same checks and emit one JSON object on stdout |
| `python tools/check_skills.py` | Check seven skill packages, their local links and 20 numerical cases |
| `python tools/check_contracts.py` | Run 13 physical and integration examples with individual results |

The gate gives each Python checker 90 seconds. It reads JSON from stdout and requires exit 0, explicit success and the expected integer counts. Console colour and test runner messages do not determine the result. The JSON report includes the overall `status`, each check's `status` and `detail`, and the areas `outside_scope`.

| Gate exit | Meaning |
| --- | --- |
| 0 · PASS | All checks passed with complete evidence |
| 1 · FAIL | A check failed, a required file was missing or a success report was invalid. A failure takes precedence over incomplete checks. |
| 2 · UNVERIFIED | A checker timed out or returned exit 2 and no check failed |

The numerical count comes from 15 drop cases across Earth, Moon and Mars, four order inputs and one RK4 oscillator calculation. The contract count comes from the test runner. A missing case fails the gate. Counts alone cannot detect a duplicate replacing another case. Review changes to the cases and their expected totals together.

## Reference contract

For release from rest at 40 m with upward positive and gravity 9.81 m/s², stop on the first contact and preserve the incident velocity. Store signed vertical velocity separately from displayed speed. Use the same instantaneous snapshot for position, arrows and graph cursors. Test chart fractions against the full zero-based axis domains.

A trusted reset or seek pauses playback and establishes a new generation at sequence zero. Accept subsequent frames only for the active run and generation with a strictly increasing sequence. Use `time_s` as the physical clock. The ordering guard assumes valid payloads. Validate units, finite numbers, bounds and identifier precision separately at the native boundary.

## Coverage limits

The thirteen examples exercise a small Python specification. They establish expectations for future implementations. A pass covers the development fixtures only.

## Native physics

The separate physics job runs on pull requests and pushes to main. The portable gate remains compiler-independent. Run the following in a Python environment with CMake and a C++20 compiler available.

```sh
cmake -S core -B build/core -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build/core --parallel 2
ctest --test-dir build/core --output-on-failure --no-tests=error
python validation/validate_free_fall.py build/core/drop_probe --desktop-csv apps/desktop/src/data/earth-40m.csv
python -m unittest discover -s validation -p 'test_*.py' -v
python validation/validate_pendulum.py build/core/pendulum_probe
```

Compare signed samples at the requested simulation times. Check [pendulum](../experiments/simple-pendulum.md) period, phase and energy separately. The validator rejects altered direction, missing rows, shifted timestamps and a corrupted period. The [core instructions](../../core/README.md#pendulum-samples) explain how to inspect individual samples.

## Desktop checks

Run the [frontend and bridge tests](../../README.md#verification) separately. Check rendering, synchronized plots and state preservation across theme and board mode changes against the [OpenFizika design system](../design/OpenFizika-Design-System.md). Measure actual hit areas of at least 46 × 46 CSS pixels in standard mode and 60 × 60 in board mode. Record physical hardware results independently.

The frontend job runs on pull requests and pushes to main. From `apps/desktop`
with Node 22.22.1, run `npm ci --no-audit --no-fund`, `npm run check`,
`npm test` and `npm run build`. Server-rendered tests cannot verify native
pointer hit areas.

### Linux DEB preview

- [ ] Follow the [local build instructions](../../README.md#local-linux-deb-preview).
  Record the OS, architecture, version, byte size and SHA-256. Inspect the
  dependencies, executable permissions, desktop entry, icon, MIT license and
  generated third-party notices. Check for stray files and install scripts.
- [ ] Extract with `dpkg-deb -x "$deb" "$scratch"` into a fresh private directory.
  Run `"$scratch/usr/bin/openfizika"` offline with a disposable profile, outside
  the checkout. Verify the process path and target only its window.
- [ ] In WebKitGTK and separately in Chromium, press and release at measured
  coordinates. Margins, headers, gaps and the skyline must stay on Home.
  Each thumbnail, graph, row, Open button and Gallery card must open the
  correct experiment once, paused at zero. Drag across rows to cancel.
  Check keyboard focus on return and Gallery credit visibility at 1280×720,
  1280×721 and 1280×760. Repeat with enlarged text and allow scrolling.
- [ ] In a compatible disposable system, check a clean installation, offline
  launch and removal. Record these separately from extraction. Check an
  upgrade when an earlier package is available.
