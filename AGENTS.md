# OpenFizika engineering guide

OpenFizika is an open-source educational physics simulator for offline use in schools and on interactive boards. Write code, tests and documentation in English. Reply in the user's language. Prepare learner content for English, Turkish and German.

The planned stack is C++20, Rust and Tauri 2, Svelte 5 and TypeScript. Use Python for independent scientific validation. Keep the shipped desktop application independent of Python. Follow the GNOME-inspired [OpenFizika design system](docs/design/OpenFizika-Design-System.md) and its shared tokens.

## Workflow

Handle each task directly. Delegate only at the project owner's explicit request.

- Inspect local changes. Before editing a subtree, read its guide in `core/AGENTS.md`, `validation/AGENTS.md` or `apps/desktop/AGENTS.md`. The desktop guide also covers `src-tauri`.
- Use only relevant skills in `.agents/skills/` and their supporting references. Use `openfizika-education` for teaching material.
- For Turkish UI and lessons, follow the [Turkish writing guide](docs/education/turkish-style.md).
- Check `docs/decisions/` for existing decisions. Use `ADR-template.md` for lasting architectural changes and preserve decision history.
- Keep changes focused and maintainable. Preserve user work, `.venv` and unrelated files. Keep secrets, private logs, build outputs and machine-specific paths out of shared files. Perform version control operations only as authorized.

## Verification

Before implementing or inspecting a solver, state the physical assumptions, units, signs and mathematical reference. Derive expected values independently and justify absolute and relative tolerances. Never generate expectations from the implementation under test. Compare results at matching times, include boundary cases and negative controls, and report discrepancies and limitations.

Use the project virtual environment for `python tools/quality_gate.py`. For skill changes run `python tools/check_skills.py`. Select application tests from available build manifests. Report changed paths, commands, observed results and unverified items. Include a minimal reproducer for failures.
