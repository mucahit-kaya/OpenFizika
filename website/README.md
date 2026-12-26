# OpenFizika Docs

Static technical documentation for the 0.1.0 preview. Use Node 22.22.1 and npm
in `website/`. The desktop toolchain is unnecessary.

## Local review

```sh
npm ci
npm run docs:dev
```

Open [the development server](http://127.0.0.1:5174/OpenFizika/).
Stop it with Ctrl+C. Build once and test that output before previewing it.

```sh
npm run docs:build
npm run docs:test
npm run docs:preview
```

Open [English](http://127.0.0.1:4174/OpenFizika/),
[Türkçe](http://127.0.0.1:4174/OpenFizika/tr/) or
[Deutsch](http://127.0.0.1:4174/OpenFizika/de/). Check direct reloads,
language changes on nested pages, the outline and local search (Ctrl/Cmd+K).
Try the sidebar at phone width, keyboard navigation and both themes.

## Editing

Keep Markdown file names and explicit heading IDs aligned across languages.
The default VitePress theme uses system text fonts. Write display equations in
fenced `math` blocks. KaTeX renders HTML and MathML during the build.

The [asset script](scripts/assets.mjs) copies three screenshots and the icon
from the repository and assembles license notices in the ignored
`docs/public/project/` directory. Run the development or build command again
after updating these inputs. The [Lucide notice](licenses/lucide.txt) covers
theme icons. The GitHub symbol is from Simple Icons (CC0). No simulator runtime
or preview dataset is part of the site.

## Owner setup for later publication

After the [Documentation workflow](../.github/workflows/docs.yml) is on the
default branch, select GitHub Actions under Settings → Pages. Restrict the
`github-pages` environment to `main` and configure any required approvals.
Only when publication is intended, run **Documentation** manually on **main**.
Approve the environment if required, then verify the project base
`/OpenFizika/` and both locale roots. Relevant pull requests build and test
only. A branch push cannot deploy the site.
