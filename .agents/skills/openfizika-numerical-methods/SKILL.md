---
name: openfizika-numerical-methods
description: "Evaluate integration order, stability and numerical drift. Use for Euler, Verlet, RK4 or adaptive solvers, time step selection and benchmark interpretation."
---

# Numerical methods

1. Identify autonomous or driven dynamics, smooth intervals, constraints, stiffness and events. Separate physics step, output sampling and display refresh.
2. Select a baseline. Use a smooth oscillator for order, a long conservative trajectory for bounded drift and an isolated event for interpolation error.
3. Hold the final physical time fixed. Halve the step repeatedly, use the same initial conditions and compare in a dimensionless norm. Use [the order calculator](scripts/order.py) for positive errors on nested grids.
4. Inspect the error curve before naming an order. Explain pre-asymptotic behaviour, cancellation or a floating-point floor. For adaptive routines vary tolerances and report cost and observed error.
5. Recommend a step or tolerance only for a stated physical regime. Include function evaluations and feasible frame budget if measured.

## Evidence and handoff

Read [acceptance criteria](references/checks.md) for the applicable thresholds. Use [worked scenario](examples/scenario.md) to calibrate a new workflow. Identify the revision or input, environment and assumptions. Mark each check PASS, FAIL or UNVERIFIED. Include the smallest reproducer for a failure and name any missing evidence. Distinguish demonstrations from checks run against production.
