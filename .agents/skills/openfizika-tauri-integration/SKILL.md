---
name: openfizika-tauri-integration
description: "Review the Rust and C++ boundary for Tauri 2. Use for CXX bindings, ownership, IPC payloads, scheduling, errors and native packaging."
---

# Tauri and C++ integration

1. Trace one command from TypeScript through Rust to the C++ core and one snapshot back. Identify the owner of the simulation, authoritative clock and shutdown path.
2. Specify SI quantities, valid ranges, finite values, identifiers, errors and event order. Check actual bindings before assuming transfer semantics.
3. Keep C++ independent of UI libraries. Transfer owned values across asynchronous boundaries. Map failures into explicit results before crossing unsupported boundaries.
4. Batch native work. Keep UI updates independent of integration steps. Bound pending work and invalidate stale snapshots after reset or seek.
5. Test the native boundary separately from the browser demo. Report OS, toolchain, commands, results, unsupported targets and measured costs.

## Evidence and handoff

Read [acceptance criteria](references/checks.md) for the applicable thresholds. Use [worked scenario](examples/scenario.md) to calibrate a new workflow. Identify the revision or input, environment and assumptions. Mark each check PASS, FAIL or UNVERIFIED. Include the smallest reproducer for a failure and name any missing evidence. Distinguish demonstrations from checks run against production.
