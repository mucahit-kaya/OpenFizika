# Linux packages {#linux}

For a ready-made DEB or RPM, [choose your package and verify its SHA-256](./install.md#linux).

## Install and update {#install}

Check the release notes for the distributions and architectures tested.

Open the matching local file with the system package manager (APT for Ubuntu, DNF for Fedora). Review dependencies before confirming. Launch **OpenFizika** from the menu or run `/usr/bin/openfizika`. Update manually with a newer package. The package adds no update repository.

## Black or blank window {#graphics}

If the Linux window stays black, close the app and use the launcher’s compatibility action if available, or run the installed application with the following command.

```sh
/usr/bin/openfizika --compatibility
```

Compatibility mode disables WebKit’s DMA-BUF renderer and may reduce graphics performance. After choosing a language, select **Just this once**, press Escape or close the dialog to use it for this session only.

**Always use it** saves the choice in `$XDG_CONFIG_HOME/io.github.mucahit-kaya.openfizika/graphics.json`. If `XDG_CONFIG_HOME` is unset, empty or relative, OpenFizika uses `$HOME/.config` instead. To clear the preference, run `/usr/bin/openfizika --compatibility` again and select **Restore system defaults**. The change takes effect the next time you start the app normally.

If either WebKit variable below is already set, OpenFizika respects it, skips the prompt and leaves your saved choice unchanged. For a one-time diagnostic, close the app and use a terminal where neither variable is set. Never combine these flags or set them globally.

```sh
WEBKIT_DISABLE_DMABUF_RENDERER=1 /usr/bin/openfizika
```

Only if the window stays blank, close the app and try this separate launch as a last resort.

```sh
WEBKIT_DISABLE_COMPOSITING_MODE=1 /usr/bin/openfizika
```

## Slow scrolling {#scrolling}

Scrolling through Experiments or Academy may feel uneven on some Linux systems. This was observed in compatibility mode on an iMac running Ubuntu with X11 and WebKitGTK 2.52.6. If it persists, [report the issue](https://github.com/mucahit-kaya/OpenFizika/issues) with your graphics hardware, session type, WebKitGTK version and input device. Mention whether window size or compatibility mode makes a difference.

## Build locally {#build}

Follow the [native prerequisites](./development.md#native) and run `npm ci` in `apps/desktop`. In that directory choose **one** command for the native host.

- `npm run build:deb` — DEB (amd64, arm64)
- `npm run build:rpm` — RPM (x86_64, aarch64)
- `npm run build:linux` — DEB + RPM

Find packages under `src-tauri/target/release/bundle/` in `deb/` or `rpm/`. A custom `CARGO_TARGET_DIR` replaces `src-tauri/target`. For Fedora Asahi Remix, check `getconf PAGESIZE` and the ELF segment alignment of local builds. Verify checksums against trusted manifests before installing.

English sources · [Linux](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/development/quality-gates.md#linux-package-checks) · [ADR-006](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/decisions/ADR-006-distribution-and-updates.md)
