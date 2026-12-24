---
name: openfizika-code-review
description: "Review an OpenFizika change for reproducible regressions. Use for pull requests, correctness, numerical validity, integration defects and release readiness."
---

# Independent code review

1. Determine the requested scope, base revision, changed behaviour and applicable design or scientific contract. If a base is missing, state the inspected scope.
2. Read the diff and relevant callers. Derive expected behaviour independently. Look for an executable counterexample before relying on author conclusions.
3. Trace one ordinary input and one boundary case through affected layers. Select focused tests and check whether they would catch the reported problem.
4. Review without source edits unless asked for fixes. Keep proposed fixes separate. Cite file, line or symbol, triggering condition, actual behaviour, expected behaviour and user impact.
5. Lead with confirmed findings in severity order. Distinguish open questions and untested paths. When no issue is found, name the checks and residual risk.

## Evidence and handoff

Read [acceptance criteria](references/checks.md) for the applicable thresholds. Use [worked scenario](examples/scenario.md) to calibrate a new workflow. Identify the revision or input, environment and assumptions. Mark each check PASS, FAIL or UNVERIFIED. Include the smallest reproducer for a failure and name any missing evidence. Distinguish demonstrations from checks run against production.
