---
name: openfizika-physics-validation
description: "Check models against independent physical predictions. Use for units, sign conventions, analytical references, conservation and C++ trajectory validation. Route solver order studies to numerical methods."
---

# Independent physics validation

1. Write down the physical question before opening solver internals. Identify the system boundary, positive direction, initial data, units, forces and stop event.
2. Derive a reference from the equations or select an independent solver with a tighter error budget. Document shared assumptions. Never generate the oracle from the implementation under test.
3. Choose characteristic scales, absolute and relative tolerances before comparing. Keep original results and reference data separate.
4. Test initial state, an interior point, the event, a limiting case and a transformation that should preserve or change the answer predictably.
5. For sampled ideal drops from rest, use [the CSV checker](scripts/check_drop.py). For other models write a separate oracle. Return time and variable of the worst discrepancy, units, and a proposed regression case. Keep changes in validation unless assigned otherwise.

## Evidence and handoff

Read [acceptance criteria](references/checks.md) for the applicable thresholds. Use [worked scenario](examples/scenario.md) to calibrate a new workflow. Identify the revision or input, environment and assumptions. Mark each check PASS, FAIL or UNVERIFIED. Include the smallest reproducer for a failure and name any missing evidence. Distinguish demonstrations from checks run against production.
