# OpenFizika development checks

Run these checks from the repository root with Python 3.10 or later. They use only the standard library and work offline.

| Command | Scope |
| --- | --- |
| `python tools/quality_gate.py` | Check required guides, ADR-005, design resources, skills and contracts |
| `python tools/quality_gate.py --json` | Run the same checks and emit one JSON object on stdout |
| `python tools/check_skills.py` | Check seven skill packages, their local links and 20 numerical cases |
| `python tools/check_contracts.py` | Run 13 physical and integration examples with individual results |

The gate gives each Python checker 90 seconds. It reads JSON from stdout and requires exit 0, explicit success and the expected integer counts. Console colour and test runner messages do not determine the result. The JSON report includes the overall `status`, each check's `status` and `detail`, and the areas `outside_scope`.

| Gate exit | Meaning |
| --- | --- |
| 0 · PASS | All checks passed with complete evidence |
| 1 · FAIL | A check failed, a required file was missing or a success report was invalid. A failure takes precedence over incomplete checks. |
| 2 · UNVERIFIED | A checker timed out or returned exit 2 and no check failed |

The numerical count comes from 15 drop cases across Earth, Moon and Mars, four order inputs and one RK4 oscillator calculation. The contract count comes from the test runner. A missing case fails the gate. Counts alone cannot detect a duplicate replacing another case. Review changes to the cases and their expected totals together.

## Reference contract

For release from rest at 40 m with upward positive and gravity 9.81 m/s², stop on the first contact and preserve the incident velocity. Store signed vertical velocity separately from displayed speed. Use the same instantaneous snapshot for position, arrows and graph cursors. Test chart fractions against the full zero-based axis domains.

A trusted reset or seek pauses playback and establishes a new generation at sequence zero. Accept subsequent frames only for the active run and generation with a strictly increasing sequence. Use `time_s` as the physical clock. The ordering guard assumes valid payloads. Validate units, finite numbers, bounds and identifier precision separately at the native boundary.

## Coverage limits

The thirteen examples exercise a small Python specification. They establish expectations for future implementations. A pass covers the development fixtures only.

## Native physics

The separate physics job runs on pull requests and pushes to main. The portable gate remains compiler-independent. Run the following in a Python environment with CMake and a C++20 compiler available.

```sh
cmake -S core -B build/core -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build/core --parallel 2
ctest --test-dir build/core --output-on-failure --no-tests=error
python validation/validate_free_fall.py build/core/drop_probe --desktop-csv apps/desktop/src/data/earth-40m.csv
python -m unittest discover -s validation -p 'test_*.py' -v
python validation/validate_pendulum.py build/core/pendulum_probe
```

Compare signed samples at the requested simulation times. Check [pendulum](../experiments/simple-pendulum.md) period, phase and energy separately. The validator rejects altered direction, missing rows, shifted timestamps and a corrupted period. The [core instructions](../../core/README.md#pendulum-samples) explain how to inspect individual samples.

## Desktop checks

Run the [frontend and bridge tests](../../README.md#verification) separately. Check rendering, synchronized plots and state preservation across theme and board mode changes against the [OpenFizika design system](../design/OpenFizika-Design-System.md). Measure actual hit areas of at least 46 × 46 CSS pixels in standard mode and 60 × 60 in board mode. Record physical hardware results independently.

The frontend job runs on pull requests and pushes to main. From `apps/desktop`
with Node 22.22.1, run `npm ci --no-audit --no-fund`, `npm run check`,
`npm test` and `npm run build`. Server-rendered tests cannot verify native
pointer hit areas.

### CI and package selection

[Quality checks](../../.github/workflows/quality.yml) runs `quality`, `physics`
and `frontend` on PRs and pushes to `main`. Keep these required job names
unconditional. New runs for the same PR cancel older ones. A conversion
back to draft cancels in-progress packaging. Pushes to `main` run separately.

| Event | Desktop packages |
| --- | --- |
| Draft PR, PR to another branch or push to main | Skip |
| README, website or validation-only PR | Skip. Documentation keeps its own checks. |
| Ready PR into main with package inputs | After all three checks pass |
| Manual Linux, Windows or macOS package run on main | Verify only that platform |
| Manual Quality checks run on main | Build all three platforms after the required checks pass |

[Package selection](../../tools/ci_paths.py) compares the checked-out PR merge
with its first parent, including deletions and both sides of renames. A missing
parent fails the quality job. Marking a draft ready checks the full PR again.
For a new platform, add its inputs to the selector and a caller job with the
same three dependencies. Reuse shared inputs and keep platform-specific build
steps in the corresponding workflow.

### macOS package checks

[macOS packages](../../.github/workflows/macos-packages.yml) builds one
`OpenFizika_<version>_universal.dmg` on an Apple Silicon runner after the
required checks or on manual dispatch from `main`. Both Rust targets compile
the same C++ core. The job tests the arm64 sessions and also runs the x86_64
session tests through Rosetta when available. It never installs Rosetta.

The [DMG settings](../../apps/desktop/src-tauri/tauri.dmg.conf.json) target
macOS 11.0 with updated WebKit (see the [Vite browser baseline](https://vite.dev/guide/build)
and [Safari 16.4 availability](https://developer.apple.com/documentation/safari-release-notes/safari-16_4-release-notes)).
This is a build target. Record the OS versions actually tested separately.
The preview uses an [ad-hoc app signature](https://v2.tauri.app/distribute/sign/macos/).
It has no Developer ID or Apple notarization. Gatekeeper or school policy can
block it. Leave system security settings in place and record any warning.

To reproduce on a Mac with Xcode Command Line Tools, Node 22.22.1, Rust
1.93.1 via rustup and Python 3.11+, start at the repository root in a fresh
checkout without signing credentials. CI mode skips Finder automation.

```bash
export RUSTUP_TOOLCHAIN=1.93.1
rustup target add aarch64-apple-darwin x86_64-apple-darwin
cd apps/desktop
npm ci --no-audit --no-fund
CI=true npm run build:macos
cd ../..
python3 tools/verify_macos_package.py
```

The [verifier](../../tools/verify_macos_package.py) verifies the image,
mounts it read-only and inspects the actual app, both Mach-O architectures,
signatures, identifier, versions, icon, license, third-party notices and
Applications link. Requesting both app and DMG keeps the signed app locally.
The verifier checks both UUIDs against the universal build and compares the
mounted executable byte for byte with the signed app before detaching.
Start with an empty `build/macos-artifacts` directory.
The `OpenFizika-macos-universal-<sha>` artifact contains the DMG and its
`.dmg.sha256` for seven days. The app bundle stays on the runner.

Before distribution, test the same checked image on Apple Silicon and Intel
when available. Compare the SHA-256 with the run summary. Record model, CPU,
macOS and WebKit versions, launch warnings, copying to Applications and
offline launch. Check all three languages, both home views, guides, return
navigation, the default 30 m halfway reading and 0.510 s first crossing.
Check relaunch and removal on a test profile. Keep Rosetta results separate
from physical Intel tests. Mark missing device checks as unverified.

### Windows package checks

[Windows packages](../../.github/workflows/windows-packages.yml) runs after the
three required jobs on a relevant ready PR or by manual dispatch on `main`.
The [NSIS configuration](../../apps/desktop/src-tauri/tauri.nsis.conf.json)
builds an unsigned, per-user installer with English, Turkish and German.
Installation may need internet access to obtain WebView2 if the runtime is
missing. Once installed, the experiments should work offline.

| Windows runner | Rust target | Installer suffix |
| --- | --- | --- |
| windows-2025 | x86_64-pc-windows-msvc | `_x64-setup.exe` |
| windows-11-arm | aarch64-pc-windows-msvc | `_arm64-setup.exe` |

For a local check, use a fresh checkout on the matching Windows architecture.
Install the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/),
including MSVC C++ tools for the target, plus Node 22.22.1, Rust 1.93.1,
Python 3.11+ and 7-Zip on PATH. From the repository root in PowerShell,
choose the matching row above. This example uses ARM64.

```powershell
$target = 'aarch64-pc-windows-msvc'
$arch = 'arm64'
Set-Location apps/desktop
npm.cmd ci --no-audit --no-fund
npm.cmd run build:windows -- --target $target -- --locked
Set-Location ../..
python tools/verify_windows_packages.py $arch
```

The [verifier](../../tools/verify_windows_packages.py) reads the NSIS archive
without launching it. The license and third-party notices must match exactly.
For the unsigned app it reproduces [Tauri's NSIS marker change](https://github.com/tauri-apps/tauri/blob/e8a798648533627cda58889c09ec970a47e56dc8/crates/tauri-bundler/src/bundle.rs#L42-L100)
on the build output in memory and compares every byte with the packaged copy.
Revisit this check when upgrading the bundler or adding code signing.
The installer stub can be x86. The embedded
`openfizika.exe` must be a 64-bit GUI executable of the requested architecture.
Use an empty `build/windows-artifacts` directory for the installer and its
`.exe.sha256`. CI also tests native Rust and C++ sessions before uploading
`OpenFizika-windows-<arch>-<sha>` for seven days.

On each device, compare `Get-FileHash -Algorithm SHA256` for the installer
with the Actions summary. Record the commit, OS version, CPU, WebView2 status
and any SmartScreen or policy warning. Respect device policy. Check per-user
installation, Start menu launch, language selection, both experiments offline,
the 30 m halfway reading and the 0.510 s first crossing using defaults,
return to the home screen and uninstall. Record untested steps separately.
CI inspection alone does not establish installation or hardware compatibility.

### Linux package checks

The [package workflow](../../.github/workflows/linux-packages.yml) runs inside
the PR's **Quality checks** run or via [manual dispatch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch)
on `main`. Each [native runner](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)
builds once with Node 22.22.1 and Rust 1.93.1. The four short-lived artifacts
are named by format, architecture and checked-out SHA and retained for seven
days. On Linux-only and partial builds, the Linux preview verifies these
four archives. When all three platforms build, the shared preview verifies
all seven archives once. See [Drafting a desktop release](#drafting-a-desktop-release).

| Runner | ELF | DEB | RPM |
| --- | --- | --- | --- |
| ubuntu-24.04 | x86-64 | amd64 | x86_64 |
| ubuntu-24.04-arm | AArch64 | arm64 | aarch64 |

Use the [local prerequisites](../../README.md#local-linux-packages) plus
Python 3, dpkg-deb, rpm, bsdtar (libarchive-tools on Ubuntu), binutils,
desktop-file-utils and sha256sum. From the repository root, choose unused
build and staging paths.
Keep the Vite notices from this build available for the byte comparison.

```sh
export CARGO_TARGET_DIR="$PWD/apps/desktop/src-tauri/target/linux-preview"
(cd apps/desktop && npm run build:linux)
python3 tools/verify_linux_packages.py "$CARGO_TARGET_DIR/release/bundle" --stage build/linux-artifacts
```

`--stage` inspects both bundles and generates a relative SHA-256 manifest
beside each copy. To check **existing** manifests without regenerating them,
run the following. For one downloaded artifact, use only the corresponding
`sha256sum` command inside its extracted directory. A matching checksum
detects changed bytes but cannot establish publisher identity.

```sh
python3 tools/verify_linux_packages.py build/linux-artifacts --check
(cd build/linux-artifacts/deb && sha256sum --check *.deb.sha256)
(cd build/linux-artifacts/rpm && sha256sum --check *.rpm.sha256)
```

For manual diagnosis set `deb` and `rpm` to the respective absolute package
paths. Record OS, architecture, byte size, version and digest. Use
`dpkg-deb --info "$deb"`, `dpkg-deb --contents "$deb"`, `rpm -qpi "$rpm"`,
`rpm -qp --requires "$rpm"`, `rpm -qpl "$rpm"` and `rpm -qp --scripts "$rpm"`.
Check the executable mode, icon, both desktop actions, MIT license, generated
notices and absence of unexpected payloads or install hooks. Extract the DEB
with `dpkg-deb -x "$deb" "$scratch"` in a fresh private directory. For the
unsigned RPM, check its digests before extracting it into a separate empty
directory. Stop on any error.

```sh
work=$(mktemp -d) &&
  mkdir "$work/rpmdb" "$work/payload" &&
  rpm --dbpath "$work/rpmdb" -K "$rpm" &&
  bsdtar --no-same-owner --no-same-permissions -xf "$rpm" -C "$work/payload"
```

Inspect the program and bundled GStreamer plugin with `readelf -hW -lW -dW`.
Validate the rendered launcher with `desktop-file-validate`.

The owner observed a black window on ordinary launch of the original
installed 0.1.0 Ubuntu amd64 DEB. Each of the two [per-launch workarounds](../../website/docs/linux.md#graphics)
worked independently. This suggests a graphics-path issue without identifying
a particular GPU or driver fault. Keep ordinary startup on that hardware open
until tested again. Record virtual-display results separately.

### Step 14.4 installation and device checks

- [ ] Keep separate evidence for build, package inspection, installation,
  visible startup, input and removal. For extraction tests run
  `"$scratch/usr/bin/openfizika"` offline outside the checkout with a disposable
  profile. For the compatibility action append `--compatibility` to that same
  absolute path. Verify `readlink -f "/proc/$pid/exe"` and target only its window.
- [ ] With no inherited overrides, check a fresh normal start uses system
  defaults. On explicit compatibility launch check language selection precedes
  a single localized prompt on Home. Test Tab in both directions, focus
  return, Escape, close and **Just this once**. None should save a choice.
  Choose **Always use it**, restart normally and check compatibility without
  a prompt. Start explicitly again and try keeping the choice, then restoring
  defaults on a subsequent explicit launch. Verify the next normal process
  runs without the override. Check the [preference file](../../website/docs/linux.md#graphics)
  only in a disposable profile. Test malformed data, write failure, and
  inherited WebKit overrides independently. Verify no false success, global
  change or automatic restart. Record the time to visible content and input.
- [ ] In separate clean, compatible disposable systems install each local
  package through its package manager. Check dependency resolution, launch
  normally and via the compatibility action, then test offline Home, each
  experiment, playback and return. Check an upgrade if available. Remove
  `open-fizika` and check for leftover package files and menu entries.
- [ ] In WebKitGTK and separately in Chromium, press and release at measured
  coordinates. Margins, headers, gaps and the skyline must stay on Home.
  Each thumbnail, graph, row, Open button and Gallery card must open the
  correct experiment once, paused at zero. Drag across rows to cancel.
  Check keyboard focus on return and Gallery credit visibility at 1280×720,
  1280×721 and 1280×760. Repeat with enlarged text and allow scrolling.
- [ ] On real Fedora Asahi Remix hardware record `uname -m` and
  `getconf PAGESIZE`. Check the RPM requirements against available packages
  including [WebKitGTK 4.1](https://packages.fedoraproject.org/pkgs/webkitgtk/webkit2gtk4.1/).
  For 16 KiB pages check every PT_LOAD in both `openfizika` and
  `libgsttauriasset.so` for alignment of at least 0x4000 and equal file
  offset and virtual address modulo 16384. Record any warnings and test
  rendering and input natively. An Ubuntu ARM64 build alone cannot certify
  this system.

## Drafting a desktop release

Follow [ADR-006](../decisions/ADR-006-distribution-and-updates.md).
Use **one** successful first attempt of **Quality checks**. Keep the desktop,
Tauri and Cargo versions in sync. Standalone platform runs are for testing.

1. For a ready PR from this repository into `main`, wait for the three required
   checks, both Linux builds, both Windows builds, the universal macOS build
   and **release-preview**. Review the seven SHA-256 values in the summary.
   Save the numeric run ID from `/actions/runs/<id>`.
2. Download the packages from that run, verify the checksums and test them
   before merging. Record file, digest, OS, CPU, installation and offline
   launch results. Select **Create a merge commit**. The temporary PR merge
   and the real merge must have identical trees and ordered parents.
   Wait for the push checks on the new `main` to pass.
3. Choose **Actions → Release → Run workflow** on `main`. Enter the version
   (for example `v0.1.0`) and the tested **Quality checks** run ID.
   The [workflow](../../.github/workflows/release.yml) validates the source,
   ZIP digests, exact contents and checksums without rebuilding or executing
   the installers. Only the draft job can write. It rechecks the verified
   files, targets the current commit and compares the uploaded digests.
4. Review the unpublished draft, its target, generated notes and 14 assets.
   Expect two DEBs, two RPMs, two Windows NSIS installers, one universal DMG
   and seven matching `.sha256` files. Keep historical preview reports
   separate from tests of these exact files. Complete installation checks
   or withhold untested pairs and adjust the notes before selecting
   **Publish release** yourself. No workflow publishes automatically.

Before publication, check each installer and its matching `.sha256` file
in a fresh folder using **Verify your download** in the draft. Confirm that
the checksum check fails on an altered test copy. For an existing draft,
edit the body and save the draft without changing its target or assets.
A change to the generator only affects future drafts.

After publication, check the [Releases page](https://github.com/mucahit-kaya/OpenFizika/releases)
while signed out. Confirm the offered installer pairs download and verify
against the original run summary. Check the three installation guides after
deploying [Documentation](../../.github/workflows/docs.yml) from `main`.

If the source run was retried, partial, from a fork, older than the seven-day
retention period or incompatible with the current merge, run **Actions →
Quality checks → Run workflow** on `main`. Test that full set and use its ID
while `main` still points to the same commit. Never combine runs.

The intermediate verified bundle lasts one day. A failed upload may leave
a partial draft. Inspect it before retrying. Existing tags and releases,
including drafts, block creation. The workflow never replaces them.

Run the offline checks with Git and Python 3.11+ using
`python3 -m unittest discover -s tools -p 'test_*.py'`.
