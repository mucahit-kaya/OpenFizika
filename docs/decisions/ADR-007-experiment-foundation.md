# ADR-007 · Shared experiment interface and simple pendulum

## Status and date

Proposed · 2026-12-25

## Context

Free fall ends at contact. A pendulum oscillates and its angular velocity
changes sign. Sharing the drop protocol would impose a terminal event and
a height field on an experiment with neither.

## Decision

Use a static typed catalogue with runnable and planned entries. The shell
keeps language, theme and board preferences while one active view owns
its player, controls, measurements, overlays and activities. Reuse playback
presentation, signed scientific plots and guide interaction. Keep each
experiment's scientific quantities and transition rules local.

Use the [simple pendulum contract](../experiments/simple-pendulum.md)
for the proposed second model. Validate finite-amplitude periods offline
before implementing the native trajectory.

## Alternatives

Duplicating the desktop screen would duplicate accessibility behavior.
A universal snapshot with optional fields would allow invalid combinations
and obscure physical units.

## Consequences

The shared components run Free fall today. Simple pendulum has typed metadata
and an independent reference only. The existing `open_drop`, `configure_drop`,
`control_drop` commands and CXX interface remain unchanged. A future switch
will require a fresh native run identity and invalidation of pending work.

## Revisit when

Review the boundaries when a second native session type and bounded plotting
window can be exercised together.
