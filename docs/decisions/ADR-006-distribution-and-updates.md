# ADR-006 · Distribution and update strategy

## Status and date

Accepted · 2026-12-24

## Context

Teachers may install OpenFizika on a personal laptop or on a classroom
computer managed by a school. A lesson must work without internet access.
An update must never interrupt a running experiment.

## Decision

Use GitHub Releases as the primary source of versioned downloads and
release notes. Publish only builds that have passed the relevant scientific
checks and installation tests. Introduce channels as we can maintain them.

Each installation has one update mechanism. The table describes target
channels. Each release will list the platforms and architectures tested.

| Distribution | Initial installation | Update mechanism |
| --- | --- | --- |
| Debian and Ubuntu | DEB | APT once a compatible repository is configured |
| Fedora and compatible systems | RPM | DNF once a compatible repository is configured |
| openSUSE | Compatible RPM | Zypper with a configured repository |
| Flatpak | Flatpak remote or a .flatpakref file | Flatpak |
| Snap | Snap Store | snapd |
| Direct Linux download | AppImage | Signed Tauri updates |
| Direct Windows download | EXE or MSI | Signed Tauri updates unless managed by the school |
| Direct macOS download | DMG containing the app | Signed Tauri updates using the app archive |

A standalone DEB or RPM download does not register an update source.
Until a suitable repository is available, users can install a newer package
manually. Keep the in-app updater disabled for installations managed by
a package manager, a store with managed updates or school administrators.

For builds using Tauri updates, publish update metadata with the release.
Let users check for updates, read the release notes and defer installation.
Verify the update signature before installation. A failed check must leave
the current installation usable. Keep updater signatures separate from
platform code signing and macOS notarization.

## Alternatives

Manual downloads alone simplify publishing but leave every upgrade to
the user. A single in-app updater would compete with system package
managers and school deployment policies.

## Consequences

Start with tested downloads. As demand grows, automate builds with GitHub
Actions and consider signed APT, RPM and Flatpak repositories. A project
Flatpak repository can operate independently of Flathub. Evaluate stores
and official distribution archives separately against their current rules.

For each supported target, test a clean install, an upgrade from the previous
release where available and an offline launch. Check classroom hardware
separately. Keep signing keys out of the source tree.

## Revisit when

Reconsider the channels if schools require centrally managed or offline
installation, a platform changes its update rules, or the project can no
longer test a supported target reliably.
