# OpenFizika Wiki

Use Node 22.22.1 and npm in this directory. The site has its own dependencies.
Run `npm ci`, then `npm run docs:dev` and open
[the local wiki](http://127.0.0.1:5174/OpenFizika/).
The English root, [Turkish](docs/tr/index.md) and [German](docs/de/index.md)
share experiment and level slugs. Keep those paths, question choices and zero-based
answer indices in sync. Write equations in fenced `math` blocks for build-time KaTeX.

## Test the static site

```sh
npx --no-install playwright install chromium --only-shell
npm run docs:build
npm run docs:test
npm run docs:preview
```

Open [the preview](http://127.0.0.1:4174/OpenFizika/). The tests start a separate
loopback server for the existing output. They require a Chromium headless shell
and a host with its shared libraries. A build does not require the browser.

The theme reads only the two desktop preview datasets, their pure TypeScript
adapters and the four [screenshots](../docs/screenshots/). Build from a checkout
with those inputs. No desktop install, native library or reference HTML is needed.
The website illustrates two swings or five seconds at equilibrium. The app's
rolling observation window is independent. See [asset notices](docs/public/NOTICES.txt).

## Owner setup for a later deployment

After [the workflow](../.github/workflows/docs.yml) is on the default branch,
select GitHub Actions as the Pages source in repository settings. Restrict the
`github-pages` environment to main and configure any required approvals. In
Actions, run **Documentation** manually with **main** selected. Review the
environment approval and the project path `/OpenFizika/`. Use the same manual
process for updates. Pull requests only build and test. No push trigger is configured.
See the [GitHub Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
