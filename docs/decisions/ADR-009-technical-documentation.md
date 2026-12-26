# ADR-009 · Static technical documentation for 0.1.0

## Status and date

Proposed · 2026-12-26

## Context

Readers need a concise reference for the desktop, Linux previews and physical
models in three languages. The interactive Academy prototype is reserved for
a later version. ADR-008 is reserved for that separate proposal.

## Decision

Maintain [OpenFizika Docs](../../website/README.md) as a standalone VitePress
project using the default theme, matching Markdown paths, local search and
build-time math. Reuse the application icon and selected screenshots. Keep
the site independent of application code and simulation data.

Check the static output on relevant pull requests. Allow Pages publication
only by explicit dispatch on main with a separate deployment job.

## Alternatives

Expanding the repository README in three languages makes navigation harder.
Using the interactive prototype would couple this reference to playback and
sample data outside the scope of the preview.

## Consequences

The site has its own lockfile and does not require the desktop toolchain.
Editors must keep translations, heading IDs and worked values aligned with
the models. Links to the technical baseline identify the reviewed revision.

## Revisit when

Revisit the content boundary when Academy has a defined integration plan
or when the project needs simultaneous documentation for multiple releases.
