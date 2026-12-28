# Earth free fall

`earth-40m.csv` contains model samples, not observations. A one-off Python
standard-library calculation used a release from rest at 40 m, no drag,
upward positive and g = 9.81 m/s². For T = √(80/g), each row stores time t,
height 40 − gt²/2 and signed velocity −gt in SI units. At T, height is exactly
zero and velocity retains its incident value.

Times are the sorted union of i/100 s (integers i ≥ 0, i/100 < T), T/2 and T.
The 288 rows use round-trip precision. Only the browser preview loads this
file. The single desktop drop uses C++ directly, including between rows.

## Browser preview

For release height H in metres and gravity g in m/s², let r = H / 40 and
k = √(r × 9.81 / g). Map each original row (t, h, v) to (kt, rh, rv/k).
This works because the drop starts at rest under uniform gravity without
drag. Changing these assumptions would require a new model.

Keep the release, halfway and final samples. The last scaled time ends the
preview. Interpolate linearly between adjacent samples. The original maximum
interval is 0.01 s, so the height error is bounded by r × 9.81 × 0.01² / 8 m,
below 0.00016 m across the controls. This bound applies only to the preview.
Use independent analytical references for scientific checks.

## Two-location comparison

Release both balls from the same height at the same simulated instant.
Prepare the shorter trajectory first. Its checked samples are retained,
but its playback version is discarded. The longer drop owns the only
clock, including in the native session. Both views use seconds, never
a fraction of each flight. Each speed reading freezes at the incident
value and each graph ends at its own contact. No bounce is modelled.

On desktop, the left ball uses linear interpolation of C++ samples
spaced at most 0.01 s apart. Its maximum height error is bounded by
9.81 × 0.01² / 8 m (under 0.13 mm). Velocity is linear. The right ball
uses the current C++ snapshot. In the browser both tracks use the scaled
CSV bound above. Contact times are taken directly from the validated
endpoints, never inferred from rounded readouts.

## Display

The downward arrow ends level with the ball's centre. Its length represents
speed at 26% of the ruler span per 28 m/s across all locations. The ruler
spans zero to the selected height. Trail dots mark 0.25 s intervals of
simulation time at every playback rate, interpolated after scaling in the preview.

Run the fixture consistency check from the repository root.

```sh
.venv/bin/python .agents/skills/openfizika-physics-validation/scripts/check_drop.py apps/desktop/src/data/earth-40m.csv --height 40 --gravity 9.81
```

## Simple pendulum

Only the browser pendulum loads `pendulum.json`. Its 60 entries correspond
to 1° through 60° at 1 m on Earth. Each stores the measured period in
seconds and 129 pairs of angle (rad) and signed angular velocity (rad/s)
at uniform fractions of the first quarter, including both endpoints.

For the same amplitude let f = √((g/L)/9.81) in SI units. Divide the
reference period by f, retain the angle at equal phase and multiply angular
velocity by f. Reflect the interpolated quarter in time at the turns and
in angle at the bottom. Mirror both signs for negative release. Equilibrium
bypasses interpolation. These symmetries require the undamped model.

From the repository root, build the [native probe](../../../../core/README.md#verification)
with testing enabled. Regenerate with the first command. The second checks
the existing bytes against that build. The last two compile the TypeScript
tests and compare the actual sampler with the native executable.

```sh
.venv/bin/python validation/generate_pendulum_preview.py build/core/pendulum_probe
.venv/bin/python validation/generate_pendulum_preview.py build/core/pendulum_probe --check
cd apps/desktop
npm test
node tests/verify-pendulum.mjs ../../build/core/pendulum_probe
```

For linear interpolation the error is bounded by the maximum second
derivative times the squared knot spacing divided by eight. In scaled
time the spacing is at most (π/√3)/128. The second derivatives of angle
and scaled velocity have magnitudes at most sin(π/3) and 1 respectively.
Convert velocity back using √(g/L) ≤ √(9.81/0.25). The preview limits of
3 × 10⁻⁵ rad and 2 × 10⁻⁴ rad/s include rounding margin. Keep the tighter
[native budgets](../../../../docs/experiments/simple-pendulum.md#reproducing-the-numerical-checks)
for the independent Python comparison.

## Projectile, spring, incline and circular motion

`motion.json` holds 2,561 normalized samples for ten spring cycles and
513 for each other trace. It stores SI scale factors for each allowed control setting. The projectile
keys are speed in m/s, angle in degrees and location. Spring keys are
mass in grams, stiffness in N/m and amplitude in centimetres. Ramp keys use
length in metres, angle in degrees and friction in tenths. Circle keys
use radius in centimetres, period in milliseconds and a clockwise flag
(0 or 1). The first factor gives duration in seconds. The next five
convert the columns to x, y, vx, vy and acceleration magnitude in SI.
For a stationary block, the observation lasts 4 s and all five physical
columns scale to zero. The browser linearly interpolates the samples.
The desktop queries the analytic C++ model for each requested time.

From the repository root, build the test targets and run
`python validation/validate_motion.py build/core/motion_probe`.
Use `--write` only to intentionally regenerate the data after validation.
