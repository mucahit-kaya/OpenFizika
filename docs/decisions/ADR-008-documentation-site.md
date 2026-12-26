# ADR-008 · Multilingual documentation site

## Status and date

Proposed · 2026-12-26

## Context

Teachers need links to a specific experiment and learning level in three languages.
The desktop must remain usable without a network or a documentation service.
Maintaining a second set of numerical examples as an interactive model would risk drift.

## Decision

Keep a standalone VitePress project in [website](../../website/README.md).
Publish English at the project root and Turkish and German under matching locale paths.
Pre-render Markdown and equations. Enhance lessons with a Vue panel that reads the
existing browser preview modules and data on demand. Identify interpolation explicitly.
Bundle search, fonts and illustrations locally.

Test the built tree under the project base on relevant pull requests. Reserve Pages
deployment for an explicit dispatch on main, with permissions limited to the deployment job.

## Alternatives

A separate wiki would split content review from source review. Embedding the site in the
desktop would tie offline learning to another release cycle. Porting the native solver to
the site would require a separate validation and delivery path.

## Consequences

The website has its own lockfile and browser tests. Translations, links, reference
readings and sample imports need checks together. Static text and equations remain
available without JavaScript. Live controls and search require JavaScript.
The desktop, its guides and its packaging have no dependency on the site.

## Revisit when

Reconsider the adapter if preview inputs stop being portable, the site needs native
precision, or independent publication makes translation parity difficult to maintain.
