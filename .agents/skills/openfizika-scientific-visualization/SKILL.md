---
name: openfizika-scientific-visualization
description: "Audit plots, units, vectors and time synchronisation. Use for scientific SVG or Canvas charts, time cursors, trajectory trails, uncertainty and data export."
---

# Scientific visualization

1. Specify the quantity, sign, units, time origin, sample source, coordinate transform and event semantics. Read the [OpenFizika design system](../../../docs/design/OpenFizika-Design-System.md) for visual conventions.
2. Build the scene and all readouts from one immutable snapshot. Use the same time domain in aligned plots. Separate raw samples from decimated display points.
3. Distinguish model history, model forecast and independent observations with labelled strokes or markers. Explain any interpolation and uncertainty.
4. Verify start, midpoint, end, reverse seek and resize against numerical values. Compare SVG coordinates or Canvas mapping with the physical state. Check labels without colour.
5. Return the data mapping, evidence and any renderer-specific limitations.

## Evidence and handoff

Read [acceptance criteria](references/checks.md) for the applicable thresholds. Use [worked scenario](examples/scenario.md) to calibrate a new workflow. Identify the revision or input, environment and assumptions. Mark each check PASS, FAIL or UNVERIFIED. Include the smallest reproducer for a failure and name any missing evidence. Distinguish demonstrations from checks run against production.
