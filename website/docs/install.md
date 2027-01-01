# Install OpenFizika {#install}

This guide covers v0.2.0. Check the version on the release page before downloading. In v0.2.0, **Settings → About** shows the installed version.

Open [GitHub Releases](https://github.com/mucahit-kaya/OpenFizika/releases) and read the release notes for tested systems and known issues. Under **Assets**, download **one installer** and the file with the same name followed by `.sha256`. The **Source code** archives are for developers.

If no package is listed for your system, check back when a compatible build is available.

## Choose a package {#choose}

Match the end of the filename to your system. For example, an Ubuntu computer with an Intel 64-bit processor uses `_amd64.deb` and `_amd64.deb.sha256`.

| System | Filename ending |
| --- | --- |
| Windows · Intel or AMD 64-bit | `_x64-setup.exe` |
| Windows · ARM64 | `_arm64-setup.exe` |
| macOS · Apple Silicon or Intel | `_universal.dmg` |
| Debian or Ubuntu · x86_64 | `_amd64.deb` |
| Debian or Ubuntu · aarch64 | `_arm64.deb` |
| Fedora · x86_64 | `.x86_64.rpm` |
| Fedora on ARM64, including Fedora Asahi Remix | `.aarch64.rpm` |

## Verify the download {#verify}

Save the pair in an empty folder and keep the original filenames. Open a terminal in that folder. Run the check for [Windows](#windows), [macOS](#macos) or [Linux](#linux) below.

**Continue only if you see `OK`.** On an error or mismatch, stop and download both files again from the same release. A matching SHA-256 checksum confirms the file matches the published digest. It does not authenticate the publisher.

## Windows {#windows}

Check **Settings → System → About → System type**. In PowerShell, paste the entire block.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $files = @(Get-ChildItem -File -Filter 'OpenFizika_*-setup.exe')
    if ($files.Count -ne 1) { throw 'Expected one installer' }
    $file = $files[0].FullName
    $sum = Get-Content -LiteralPath "$file.sha256" -Raw
    $hash = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
    if ($hash -ne ($sum -split '\s+')[0]) { throw 'SHA-256 mismatch' }
    'OK'
}
```

Open the verified `.exe` and follow the prompts. Setup installs for your account and may need internet access to download WebView2. The installer is unsigned. If SmartScreen or school policy blocks installation, contact your administrator.

## macOS {#macos}

The universal disk image contains both the Apple Silicon and Intel builds. In Terminal, run the following check.

```sh
shasum -a 256 -c OpenFizika*.dmg.sha256
```

Open the verified `.dmg` and drag OpenFizika to **Applications**. Launch it from there. The app has an ad-hoc signature and no Apple notarization.

If macOS cannot verify the developer, review [Apple’s guidance](https://support.apple.com/en-us/102445). Only if you trust the source and your device policy allows it, use **System Settings → Privacy & Security → Open Anyway** for OpenFizika after the first launch attempt. Stop if macOS reports malware or a damaged app.

## Linux {#linux}

Run `uname -m` to identify the architecture. Choose DEB for Debian or Ubuntu and RPM for Fedora. On Fedora Asahi Remix, choose `.aarch64.rpm`.

```sh
sha256sum --check OpenFizika*.sha256
```

Open the verified file with your system package manager and review the dependencies. See [installation and updates](./linux.md#install). If the window stays blank, close OpenFizika and try [compatibility mode](./linux.md#graphics).
