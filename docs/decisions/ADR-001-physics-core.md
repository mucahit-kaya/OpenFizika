# ADR-001 · Physics core

## Status and date

Accepted · 2026-12-24

## Context

A learner can pause, seek or change playback speed. At the same simulation time,
results on a laptop and a classroom board must agree within the stated tolerances.
The model must also be testable without opening the desktop application.

## Decision

Build a standalone C++20 physics library with CMake and run its native tests with CTest.
The library has no GUI, Rust or Python runtime dependency.

- Use double precision, SI units and explicit quantity names such as `height_m` and `velocity_m_s`.
- Define each experiment's valid inputs, coordinate directions, forces, initial conditions and terminal events.
- Keep simulation time, integration steps, output sampling and display refresh separate.
- Prefer small, experiment-specific models. Use analytical solutions where appropriate
  and introduce a numerical integrator only when an experiment requires one.

### First experiment · analytical free fall

Release a point mass from rest at height H > 0 above ground, with upward positive,
constant downward acceleration of magnitude g > 0 and no drag.
Use H = 40 m and g = 9.81 m/s² for the initial Earth example.

- For 0 ≤ t ≤ T, height is H − gt²/2 and signed vertical velocity is −gt.
- Stop at first contact T = √(2H/g). Clamp height to zero and retain incident velocity.
- Emit contact once when a forward step reaches or crosses T. Further advances at T do nothing.

## Alternatives

A generic framework, entity-component system, plugin architecture or inheritance
hierarchy would add interfaces before experiments demonstrate a need for them.

## Consequences

The [desktop application](ADR-002-desktop-architecture.md) will request physical states
without supplying screen coordinates. Native tests will compare those states with
[independent references](ADR-004-scientific-validation.md). The public C++ API remains open.

## Revisit when

Reconsider shared abstractions when several experiments repeat the same model logic
or a measured accuracy requirement calls for a different solution method.
