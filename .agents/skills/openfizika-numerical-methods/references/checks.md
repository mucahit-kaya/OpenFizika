# Numerical methods acceptance criteria

## Smooth oscillator fixture

Use x'' = −x, x(0)=1, v(0)=0 in nondimensional units. Compare to (cos T, −sin T) at T=1 with N=8,16,32,64 steps. Define E as Euclidean error in both components. With factor-two refinement p = log₂(E_coarse/E_fine).

For this fixture only, target the final two orders within 0.2 of 1 for explicit Euler, 2 for velocity Verlet and 4 for classical RK4 in double precision. Check that errors decline and are well above roundoff. Do not assign a formal order across an unresolved bounce. Evaluate impact time separately.

## Long runs

Report maximum and final energy errors separately over a specified period count. Plot phase drift too. Energy alone can conceal a period error. Require a predeclared error budget for the intended lesson. Compare speed at matching accuracy and record compiler flags.
