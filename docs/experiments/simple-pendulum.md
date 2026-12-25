# Simple pendulum contract

**Proposed.** Learners will investigate how length, gravity and release angle
affect the time for one complete oscillation. The catalogue entry, input and
sample types and offline reference exist. Only Free fall is runnable.

## Inputs and coordinates

Release a point bob from rest on a taut, massless, inextensible string at a
fixed pivot. Assume uniform gravity without drag, damping or drive.

| Quantity | Default | Proposed control |
| --- | --- | --- |
| Length `length_m` | 1.00 m | 0.25–2.00 m in 0.05 m increments |
| Release angle `initial_angle_rad` | +30° | −60° through +60°, including 0° |
| `location` | Earth | Earth 9.81, Moon 1.62, Mars 3.71 m/s² |

Convert degrees to radians once at input. Keep the physics continuous
between UI increments. Reject nonfinite inputs, unknown locations,
nonpositive length or gravity, and angles outside the stated range.
Measure θ from the downward vertical, positive to the right. Relative to
the pivot, x = L sin θ and y_up = −L cos θ. Invert y only for a downward
screen axis. Each sample has `time_s`, `angle_rad` and signed
`angular_velocity_rad_s`. Label displayed units explicitly.

## Independent reference

Use θ′ = ω and ω′ = −(g/L) sin θ. Positive release gives negative initial
angular acceleration. Specific mechanical energy relative to the bottom
is e = L²ω²/2 + gL(1 − cos θ) in J/kg. At release e = gL(1 − cos θ₀).
Equating energies gives |ω| = 2√(g/L) √(k² − sin²(θ/2)), where
k = sin(|θ₀|/2). The bottom speed in angular units is 2√(g/L) k.

For nonzero amplitude, integrate dθ/|ω| from 0 to |θ₀|. Substituting
sin(θ/2) = k sin u removes the turning-point singularity. Four quarters give

```text
T = 4 √(L/g) ∫₀^(π/2) du / √(1 − k² sin² u)
```

For +30° at 1 m on Earth the first bottom crossing at T/4 has
ω ≈ −1.62129009672832 rad/s. At T/2 the bob rests momentarily at −θ₀.
It crosses the bottom in the opposite direction at 3T/4 and returns to
the release state at T. Mirror the signs for a negative release.
At zero angle the bob stays still with no measured period.
T₀ = 2π√(L/g) is the small-angle limit.

Run from the repository root with Python 3.10+ and the standard library.

```sh
.venv/bin/python validation/pendulum_reference.py
.venv/bin/python -m unittest -v validation.test_pendulum_reference
```

Composite Simpson quadrature doubles from 4 to at most 4096 intervals.
Successive periods must agree within 10⁻¹³ s + 10⁻¹⁴ × T. This leaves
two orders of magnitude of margin for the rounded benchmarks checked at
10⁻¹¹ s + 10⁻¹² × |T|. Phase and energy checks use 10⁻¹² in rad, rad/s
or J/kg plus 10⁻¹² relative. Check signs separately because energy alone
cannot identify direction. A future trajectory integrator needs its own
convergence study and error budget.

## Future runtime

C++20 will own deterministic sampling and trajectory generation. CXX will
carry values with explicit units. Rust will own the clock and a single
active session. Replace the drop-specific slot behind `Mutex<Option<Session>>`
with a tagged session when a second experiment runs. Atomically replace
the session and allocate a fresh run ID. Reject pending commands for the
old run before mutation. The UI disposes its old queue and ignores late
replies even if a preview reuses a numeric ID.

Plan a rolling 20 s observation window with a capped sample count for
seeking and two aligned signed plots of angle and angular velocity.
Keep elapsed time continuous across cycles. The window is independent of
the period. Turning points and completed cycles never stop motion or
emit contact. Svelte will render results. Python stays offline.
A browser preview will require its own clearly labelled, independently
checked data. Never rescale the free-fall CSV for the pendulum.
