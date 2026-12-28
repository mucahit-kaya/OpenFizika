# Projectile motion and horizontal spring

## Physical contract

Time is in s. Use metres, kg, N and radians in the equations. Positive x
points right, positive y points up. Both models describe point masses.
A seek is a change of viewing time, not an impact. Neither model evolves
past its stated observation window. Exact analytic samples are independent
of display rate.

- Projectile. Launch from (0,0) at speed u = 5…30 m/s in 5 m/s steps,
  elevation a = 15…75° in 5° steps, constant downward g = 9.81, 1.62 or
  3.71 m/s². No drag. Horizontal velocity U = u cos a is constant.
  With V = u sin a, x = Ut, y = Vt − gt²/2 and vᵧ = V − gt. The apex
  is at V/g. Stop at the first return to ground D = 2V/g with the
  incident velocity. No bounce. Equal landing and launch heights are
  essential for the complementary-angle rule.
- Horizontal spring. With no damping, friction or driving, the normal
  force balances weight. Zero is equilibrium. m = 0.5…3 kg in 0.5 kg
  steps, k = 5…40 N/m in steps of 5 and A = 0.05…0.40 m in steps of
  0.05. Release at rest at +A. For ω = √(k/m), x = A cos(ωt) and
  vₓ = −Aω sin(ωt). The first crossing is leftward at T/4. The displayed
  interval D = 10T with T = 2π/ω ends after ten full oscillations.
  The first crossing remains at T/4. The ideal spring would keep oscillating.
  The transverse coordinates stay zero.

The core accepts continuous values inside those bounds (g from 1.62 to
9.81), rejects nonfinite inputs, negative time and zero gravity, and
clamps late samples to D. The app restricts inputs to the specified grid.

## Verification

Check SI components with absolute tolerance 1e-10 in each component's
units plus 1e-12 relative. The absolute allowance covers double precision
roundoff at zero and the relative term covers hundreds of metres on the
Moon. Check signs independently of energy. Validate native trajectories
against constant acceleration and harmonic motion from the initial data.

The browser table uses 512 intervals per flight or per two spring periods.
The spring preview repeats the same trace five times. For a twice
differentiable trace the linear interpolation error is bounded by the
maximum absolute second derivative times the squared time step divided
by eight. For the highest shot this gives under 0.0011 m in y. For the
spring, the largest factor is (4π/512)²/8 times the amplitude or peak
speed, below 0.000031 m and 0.00028 m/s respectively including table
rounding. The desktop samples C++ directly and uses 256 intervals per
flight or 128 per spring period for drawing the plots. The projectile scene keeps the same metres
per pixel on both axes within a flight and refits at each launch.
