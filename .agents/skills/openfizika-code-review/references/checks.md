# Independent code review acceptance criteria

## Severity rubric

| Priority | Evidence required |
| --- | --- |
| P0 | A credible path to data loss, severe exposure or failure to launch on a supported configuration |
| P1 | Wrong physics, stale experiment state or an essential learning interaction failing |
| P2 | A reproducible secondary regression, accessibility barrier or material performance loss |
| P3 | A small concrete improvement with bounded impact |

Rate by demonstrated impact. An accessibility defect blocking the sole input path can be P1. Keep style preferences separate. Merge duplicate symptoms with the same cause. For each issue specify a test that fails before repair and passes after. Never rewrite expected results to match an implementation without independent justification.

## Evidence template

Priority · location · reproduction · expected vs observed · consequence · regression test. Mark unexecuted commands as proposed. Check that screenshots correspond to the same build and that a changed oracle still has a documented derivation.
