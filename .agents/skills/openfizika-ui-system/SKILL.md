---
name: openfizika-ui-system
description: "Build or audit the OpenFizika laboratory interface. Use for Svelte components, Bits UI, visual hierarchy, theme, touch, whiteboard and responsive layouts."
---

# OpenFizika design system

1. Read [the accepted design](../../../docs/design/OpenFizika-Design-System.md) and [tokens](../../../docs/design/openfizika-tokens.css). Identify the learner's action and the observation it should reveal.
2. Map each element to setup, experiment, measurement or playback. Reuse an existing component, then native HTML or Bits UI. Explain any new dependency.
3. Sketch the smallest change. Keep the experiment visually dominant. Use the removal test in the checklist before implementing decoration.
4. Preserve one simulation clock and shared state. Theme, board mode and reflow must keep the same physical time. Provide a keyboard and tap alternative for dragging.
5. Compare rendered screens in light and dark modes. Report viewport, input method, state, target sizes, overflow and any unavailable physical device. Return visual evidence alongside functional checks.

## Evidence and handoff

Read [acceptance criteria](references/checks.md) for the applicable thresholds. Use [worked scenario](examples/scenario.md) to calibrate a new workflow. Identify the revision or input, environment and assumptions. Mark each check PASS, FAIL or UNVERIFIED. Include the smallest reproducer for a failure and name any missing evidence. Distinguish demonstrations from checks run against production.
