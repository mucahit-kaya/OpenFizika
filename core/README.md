# Free fall from rest

The C++20 library models a point mass released from height H, with no drag.
Height increases upwards. Gravity g is a downward magnitude. For H > 0 and
g > 0, height is H − gt²/2 and signed velocity is −gt in SI units. At first
contact T = √(2H/g), height is zero and velocity keeps its incident value.
With g = 0 the mass stays at rest indefinitely.

`sample(t)` reads a state without emitting events. `advance(t, dt)` returns
the next state and a contact flag for a forward crossing or exact arrival.
Pass the returned time into the next call. The model stores no playback
history. A caller repeating the same input gets the same result.

Inputs must be finite. Height must be positive, and gravity, time and step
must be nonnegative. Invalid inputs throw `std::invalid_argument`. Unsupported
numeric ranges throw `std::overflow_error`.

The desktop build compiles this source through [CXX](../apps/desktop/src-tauri/build.rs).
The adapter returns owned samples and translates exceptions to Rust errors.
Rust orders commands by run, generation and sequence. A seek or reset starts
a paused generation at sequence zero. Plot sampling and seeking are silent.
At 2.854 s the nearest [CSV sample](../apps/desktop/src/data/README.md) is the
contact row, but the mass is still 0.04722502 m above ground. Only a forward
`advance` reaching the ground emits contact.

## Verification

Use CMake 3.20 or newer and a C++20 compiler. The library runs independently
of Python and the desktop shell. Set `-DBUILD_TESTING=OFF` for the library alone.
From the repository root on Linux, run the tests with Python 3.10+ for validation.

```sh
cmake -S core -B build/core -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build/core --parallel 2
ctest --test-dir build/core --output-on-failure --no-tests=error
.venv/bin/python validation/validate_free_fall.py build/core/drop_probe
```

CTest checks exact arrival, crossing, repeated steps, invalid inputs and zero
gravity. Python checks five cases on Earth, the Moon and Mars using the same
physical assumptions and independently calculated values. A request past T
tests the stopping time separately. Negative controls cover a reversed velocity
and a trajectory with no interior sample.

To also compare all 288 original desktop timestamps, heights and signed
velocities with the native model, run the following command. The validator
checks the time grid and reports the maximum absolute error in each column.

```sh
.venv/bin/python validation/validate_free_fall.py build/core/drop_probe --desktop-csv apps/desktop/src/data/earth-40m.csv
```

For double precision at classroom scales, the checks use 1e-8 in the
quantity's SI unit near zero plus 1e-9 relative error. These margins cover
roundoff and are well below display resolution. The probe round-trips
requested times at full precision, so the timestamp check uses 1e-12 s
absolute plus 1e-12 relative. Contact counts must match exactly.
