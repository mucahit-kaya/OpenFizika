# ADR-003 · OpenFizika design system

## Status and date

Accepted · 2026-12-24

The layout was approved on 2026-12-23.

## Context

Learners need to see how changing an input affects both the moving object and its
measurements. The same experiment must work at a desk and on an interactive whiteboard.

## Decision

Use one experiment layout across the application. The [OpenFizika design system](../design/OpenFizika-Design-System.md)
and [shared tokens](../design/openfizika-tokens.css) define layout, appearance and behaviour.

- Follow GNOME-inspired desktop conventions. Give the experiment visual priority,
  group related controls, use clear typography and provide one primary playback action.
- Build with Svelte 5, TypeScript and custom CSS using the shared tokens.
  Prefer native HTML controls. Use Bits UI for accessible interactions that need it
  and Lucide icons with text labels for primary actions.
- Support keyboard, mouse and touch. Show keyboard focus. Offer both key presses
  and taps as alternatives to dragging. Measure effective hit areas, including step buttons.
  Require at least 46 × 46 CSS pixels in standard mode and 60 × 60 CSS pixels in board mode.
- Support light and dark themes independently of whiteboard mode. Preserve the
  experiment and clock across preference changes and responsive layouts.
- Allow English, Turkish and German labels to wrap. Localize decimal punctuation
  while preserving physical signs and unit symbols.

### Scientific display

Start with SVG for scenes and charts. Drive the object, readouts and aligned chart
cursors from one [snapshot](ADR-002-desktop-architecture.md). Share the time domain
in seconds and label each quantity with its SI unit. Keep signed velocity for the
arrow and plot its magnitude as speed. Show elapsed model motion with solid lines
and predicted trajectories with dashed lines, both from the same model.

## Alternatives

Avoid generic dashboards, excessive cards, decorative gradients,
unnecessary shadows, fake metrics, meaningless badges, oversized promotional
headings and idle animations. These compete with the experiment for attention.

## Consequences

Check graph alignment, input access and label fit across layouts and themes.
Verify effective target sizes and real board interaction separately.

## Revisit when

Revisit layout choices if classroom tests expose a barrier. Consider a different
renderer only if profiling shows that SVG limits a specific experiment.
