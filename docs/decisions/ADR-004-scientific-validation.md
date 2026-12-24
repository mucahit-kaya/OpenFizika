# ADR-004 · Independent scientific validation

## Status and date

Accepted · 2026-12-24

## Context

An incorrect velocity sign can leave speed and energy unchanged. Tests that copy
the solver's calculations can reproduce the same error.

## Decision

Use Python for independent reference calculations during development and validation.
Keep it outside the shipped application. Prefer standard-library arithmetic.
Justify and document any use of NumPy or SciPy.

1. Define the physical assumptions, initial conditions, coordinate signs, SI units
   and event definition before implementing or inspecting the production solution.
2. Derive expected values analytically where possible. Otherwise use an independent
   method with a tighter error budget. Identify shared assumptions and inputs.
   Never generate expected values from the implementation under test.
3. Choose absolute and relative tolerances in advance. Require finite values and
   `abs(actual − reference) ≤ atol + rtol × abs(reference)`. Give `atol` in the
   quantity's units for values near zero and use a dimensionless `rtol`.
4. Compare actual and reference states at matching simulation times. Check event
   timing separately from the physical state at the event.
5. Test release, an interior point, the endpoint, limiting cases and invalid inputs.
   Include a negative control that must fail a specific assertion.

For the [Earth drop](ADR-001-physics-core.md) at 1 s, expect 35.095 m and −9.81 m/s.
Substituting +9.81 m/s must fail the signed comparison despite preserving speed.
Test both a step ending exactly at contact and one crossing it.
As a separate limit, a mass at rest above ground in zero gravity stays there
without a finite contact time.

For fixed-step integrators, halve the step at a fixed final time and measure
convergence against the reference on a smooth interval. For adaptive methods,
vary tolerances and report observed error and cost. Assess event detection separately.

## Alternatives

Saving solver output as the reference would preserve existing mistakes.
An independent derivation allows the same developer to write both the reference
and the production solution.

## Consequences

Keep inputs, derivations, tolerances, commands and original observations reproducible.
Report the worst discrepancy with its quantity, time, units and tolerance. Record
limitations and mark missing native results unverified. The [portable checks](../development/quality-gates.md)
exercise fixtures and contract examples only.

## Revisit when

Reassess the reference method or error budget when a model introduces new physical
scales, discontinuities or a reproducible discrepancy the current checks miss.
