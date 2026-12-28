# Inclined plane and uniform circular motion

## Model and observables

All values are simulated, in SI units. The C++ core evaluates the
equations analytically at the time supplied by the Rust session.
A late sample stops at the endpoint. Negative or nonfinite times are
invalid. A seek never counts as arrival. No numerical integrator is used.

### Inclined plane

Release a sliding point mass from rest on a rigid ramp of length L
(2 to 12 m, step 1 m), at angle θ above horizontal (0 to 60°, step 5°).
Take the positive axis down the ramp. Use Earth gravity g = 9.81 m/s².
There is no drag or rolling. Use the same coefficient μ for static and
kinetic friction (0 to 0.6, step 0.1). The normal force is mg cos θ.

If sin θ ≤ μ cos θ the block remains at rest. Static friction balances
the downslope force. Show four seconds of rest without issuing an arrival.
Otherwise a = g(sin θ − μ cos θ), x = at²/2 and v = at, with positive
speed at the first contact with the finish line at D = √(2L/a).
There is no post-impact model. At D/2 the block covers L/4.
The drawing anchors the lower endpoint to a fixed base. At a given
viewport the rail rotates about that endpoint without changing length.
Its rise is L sin θ, and its horizontal projection is L cos θ. Changing
the physical length rescales the metre marks to fit the same rail. The pointer on the block reads distance down the ramp.
Long divisions are 1 m apart and short marks denote half metres.

### Uniform circular motion

Observe a point constrained to a horizontal circle from above. Start at
(R,0). The x-axis points right, the y-axis up. Positive rotation is
counterclockwise. Choose R from 0.5 to 3 m in 0.5 m steps and T from
1 to 6 s in 0.5 s steps. Angular velocity ω = ±2π/T. Position is
R(cos ωt, sin ωt), velocity is ω(−y,x) and acceleration is −ω²(x,y).
The radial constraint does no work. Stop the display after two turns
without declaring a collision. The first quarter-turn is at D/8.
Arrows indicate directions with independent display scales.

## Checks and boundaries

The C++ component and time budget is 1e-10 absolute in each SI unit
plus 1e-12 relative. This covers trigonometric rounding near quadrants
and roundoff in equivalent energy and timing formulas. Check the first
arrival time separately, before clamping. Compare position and velocity
at matching times with an independent Python reference. Include static,
end, reversed-direction, off-grid and negative controls.

The browser scales stored normalized traces, then interpolates 512 time
intervals. The linear interpolation bound per component is the peak
second derivative times the squared time step divided by eight. On the
ramp this is at most 12/(4·512²) m. On the circle the bound is
(4π/512)²/8 times R or speed. Allow 0.00023 m and 0.00143 m/s on the
circle and 0.000012 m and 1e-8 m/s on the ramp including rounding.

## Reproducing the checks

Use the test-enabled build of the core. Run
`python validation/validate_motion.py build/core/motion_probe` from the
repository root. It tests 1,001 ramp and 132 circle configurations along
with projectile and spring cases and compares the stored preview tables.
The browser interpolates those tables. On desktop the controls send
integer lengths, degrees and tenths for the incline or centimetres,
milliseconds and a clockwise flag for the circle. Rust converts to
model units and sends each request to C++. Only the two graph curves
use the 256-interval native sampling grid.
