# ADR-002 · Desktop architecture

## Status and date

Accepted · 2026-12-24

## Context

Classroom experiments must work offline. A delayed frame after reset or seek can
move the object back to an earlier state even when the physics is correct.

## Decision

Use Tauri 2 for the offline desktop application. Assign application lifecycle,
playback sessions and transport metadata to Rust. Keep all production physics in
the [C++ core](ADR-001-physics-core.md). Use Svelte 5 and TypeScript for input
and presentation, with Vite as the frontend build tool. The first release
should run without a backend server, database or Python runtime.

### Free-fall snapshot

| Field | Owner | Meaning |
| --- | --- | --- |
| `run_id` | Rust | Active experiment run |
| `generation` | Rust | Playback interval established by a trusted control operation |
| `sequence` | Rust | Frame order within that generation |
| `time_s` | C++ | Simulation time in seconds, independent of frame order |
| `height_m` | C++ | Height above ground in metres |
| `velocity_m_s` | C++ | Signed vertical velocity in m/s, positive upward |

- Reset and seek pause playback, increment the generation and establish sequence zero.
  Reset returns to release. A seek may move simulation time backwards.
- Accept ordinary frames only when the run and generation match the active session
  and the sequence exceeds the last accepted value. Allow gaps. Reject duplicates,
  stale frames and unsolicited generations.
- A forward step reaching or crossing first contact emits contact exactly once.
  Preserve the terminal state and incident velocity even if intermediate frames are skipped.
- Theme and board mode changes preserve physical state and simulation time.

### Proposed integration

Use CXX for the Rust/C++ bridge. Exact bindings, message delivery and update cadence
remain open. Validate finite values, ranges and identifier precision at the boundary.

## Alternatives

A second solver in TypeScript could drift from the native model. A server would
add a deployment dependency to an experiment that can run locally.

## Consequences

Test ordering against the [contract examples](../../tools/check_contracts.py).
Verify native ownership, cancellation and shutdown separately when the bridge exists.

## Revisit when

Reconsider the bridge if a binding cannot express the required ownership safely.
Add IPC or concurrency optimizations only for measured responsiveness problems.
