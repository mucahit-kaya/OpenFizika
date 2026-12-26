# Simple pendulum contract

Investigate how length, gravity and release angle affect the time for
one complete oscillation. The desktop uses the nonlinear C++ model.
The browser interpolates independently checked quarter-cycle samples.
[ADR-007](../decisions/ADR-007-experiment-foundation.md)
remains proposed.

## Inputs and coordinates

Release a point bob from rest on a taut, massless, inextensible string at a
fixed pivot. Assume uniform gravity without drag, damping or drive.

| Quantity | Default | Desktop control |
| --- | --- | --- |
| Length `length_m` | 1.00 m | 0.25–2.00 m in 0.05 m increments |
| Release angle `initial_angle_rad` | +30° | −60° through +60°, in 1° steps, including 0° |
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
is e = (Lω)²/2 + 2gL sin²(θ/2) in J/kg. At release e = 2gL sin²(θ₀/2).
The half-angle form preserves tiny energies when 1 − cos θ rounds to zero.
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
cannot identify direction.

For arbitrary times, write b = sin(θ₀/2), Ω = √(g/L) and sin(θ/2) = b cos φ.
Energy gives ω = −2bΩ sin φ on the initial swing. Differentiating the
substitution gives dφ/dt = Ω√(1 − b² cos²φ), positive through the turns.
After reducing elapsed time by the **Python** period, invert

```text
Ωt = ∫₀^φ du / √(1 − b² cos²u)
θ = 2 asin(b cos φ)
```

Bracket φ in [0, 2π]. Use Newton steps inside the bracket and bisection
otherwise, with a residual limit of 5 × 10⁻¹⁴ in scaled time and 60 iterations.
Extrapolated Simpson estimates must agree within 2 × 10⁻¹⁴ by 32768
intervals. Check these against direct Simpson refinement, the landmarks
and an independent 0.1 s example. No native time grid or phase enters the
reference.

## Standalone C++ model

`SimplePendulum` uses double precision and classical RK4 in τ = Ωt.
Integrate (θ, v) from (|θ₀|, 0) with derivatives (v, −sin θ) and
v = ω/Ω. The fixed step is 1/256 in τ. The quarter integral bounds the
first crossing between π/2 and π/√3. Store the left states for at most
512 steps (8 KiB of pairs). Bisect the crossing step from its left state
to a width of 10⁻¹⁵ in τ within 48 iterations. Four times the crossing
time in seconds gives the native period.

Fold only the phase using time reversal at the turns and reflection at
the bottom. Mirror both components for a negative release. Each query
uses one indexed state and one fractional RK4 step, independent of elapsed
cycles or query order. Return the original absolute timestamp. Equilibrium
bypasses integration. Reject invalid inputs, a failed crossing search,
and times beyond one million cycles. The time limit bounds loss of phase
resolution. The accuracy study covers 100 cycles.

For nonzero releases, require amplitude ≥ the smallest positive normal
double divided by machine epsilon. The frequency, its product with the
amplitude and the quarter duration must be normal doubles. Away from the
turns the folded time in τ and angular velocity must also be normal.
Unsupported scales raise an exception instead of reporting equilibrium.

## Reproducing the numerical checks

Follow the [core build and probe instructions](../../core/README.md#pendulum-samples).
The probe accepts length, gravity, angle and absolute times on stdin. The
validator compares exact timestamps, including duplicates and backward
queries. It uses absolute tolerances plus a relative term against the
independent reference. The absolute terms cover zero crossings and turns.

| Quantity | Absolute | Relative |
| --- | --- | --- |
| Period | 10⁻¹⁰ s | 10⁻¹⁰ |
| Angle | 10⁻⁸ rad | 10⁻⁹ |
| Angular velocity | 10⁻⁷ rad/s | 10⁻⁹ |
| Specific energy | 10⁻⁹ J/kg | 10⁻⁹ |

At ±10⁻⁸ rad, also require θ/θ₀ and ω/(Ωθ₀) within 10⁻⁷ absolute.
Test equilibrium exactly. Compare accumulated phase at 100 reference
periods against 10⁻⁶ rad using 2πN(Tref − Tnative)/Tnative. Check samples
on both sides of late crossings to verify direction independently.

With GCC 15.2 in Release mode, the raw kernel at τ = 1 from π/3 gave
Euclidean errors in (θ, v) of 1.1772 × 10⁻⁶, 7.1959 × 10⁻⁸,
4.4470 × 10⁻⁹ and 2.7636 × 10⁻¹⁰ for 8, 16, 32 and 64 steps.
The observed orders were 4.032, 4.016 and 4.008. Without folding,
100 periods at L = 1 m and g = 1 m/s² gave maximum and final energy
drift of 3.23 × 10⁻¹² and 3.00 × 10⁻¹² J/kg. With folding, the 0.25 m
Earth and 2 m Moon cases at opposite 60° releases stayed within
8.1 × 10⁻¹⁰ rad of accumulated phase and 7.6 × 10⁻¹³ J/kg of energy drift.

## Desktop integration

The window serializes open requests. Rust installs a validated drop or
pendulum in one mutex-protected session slot, with a new run ID on each open.
Commands must match the experiment, run, generation and sequence. A delayed
close can release only its own run. Disposal cancels animation and drops
pending replies, including those from a preview reusing a numeric ID.

CXX transfers a unique pointer to Rust per pendulum configuration. Only the
private owner is movable between threads. The C++ object owns ordinary
numeric storage with no thread-affine resources. Rust borrows it under
the mutex for synchronous calls. Reconfiguring builds a complete replacement
before releasing the old one. C++ exceptions become recoverable errors.
No Python process, validation executable or dataset is needed at runtime
in the native path.

The Rust clock accounts for elapsed time once at the previous rate. Seeking
and stepping pause playback. A step adds 0.1 s. Reset returns to release.
At equilibrium the clock can still advance. The bob remains stationary,
the period is absent and first crossing is unavailable. Otherwise first
crossing seeks to T/4 from release. Turns and cycles never emit contact.

Each observation window contains 801 absolute timestamps, initially 0–20 s.
Near the final second of playback, move the start to ten whole seconds
before the current whole second. Freeze the range during a drag. A delayed
window must match its request and frame before publication. Shorten the
lookahead at one million cycles and offer a retry on an actual range error.

The signed plots use stable symmetric limits above the release amplitude
and peak angular speed. Both cursors use the current sample. The scene
uses one scale in both axes. The green arrow follows the tangent in the
direction of motion. The green plot measures signed angular velocity in
rad/s. Check [preview generation and tolerances](../../apps/desktop/src/data/README.md#simple-pendulum)
separately from the native validation above.
