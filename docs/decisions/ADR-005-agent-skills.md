# ADR-005 · Project skills and independent verification

## Status and date

Accepted · 2026-12-23

Updated · 2026-12-24

## Context

The solver and its tests can share a sign error. Interface changes can also
affect the consistency of measurements across devices. Contributors need
repeatable checks for both scientific accuracy and presentation.

## Decision history

The original decision established seven project skills and allowed a separate
reviewer to perform independent checks. The revision retired the custom agent
roles and retained the requirement for independent reference calculations.

## Current decision

Use a single primary agent and select only the relevant workflows from
[`.agents/skills/`](../../.agents/skills/). Keep visual inspection, physical
validation and release review distinct. Reuse the [design tokens](../design/openfizika-tokens.css)
and existing controls.

Derive expected values and set tolerances before inspecting or writing the solver.
Follow [ADR-004](ADR-004-scientific-validation.md) for reference calculations,
boundary cases, negative controls and reporting.

## Alternatives considered

A single instruction file would expose unrelated rules on every task.
Global installation would affect unrelated projects.

## Consequences

Keep design references and fixtures with the skills. Update examples when
physical contracts change. Review false alarms and missed regressions.
A passing package check covers structure and fixtures only.

## Revisit when

Reassess after the first native free-fall implementation or a reproducible missed regression.
