# <img src="apps/desktop/src-tauri/icons/icon.png" width="24" height="24" alt=""> OpenFizika

OpenFizika is an open-source physics simulator for desktops and classroom boards.
Run experiments offline, read synchronized graphs and explore guided activities
in English, Turkish or German.

## Download and install

In [GitHub Releases](https://github.com/mucahit-kaya/OpenFizika/releases), open **Assets** and choose a Linux, Windows or macOS installer.
Download its matching `.sha256` file and check the SHA-256 checksum before installing.
The checksum helps detect incomplete or altered downloads. If it differs, stop and download both files again.

**Installation and SHA-256** · [English](https://mucahit-kaya.github.io/OpenFizika/install.html) · [Türkçe](https://mucahit-kaya.github.io/OpenFizika/tr/install.html) · [Deutsch](https://mucahit-kaya.github.io/OpenFizika/de/install.html)

**Documentation** · [English](https://mucahit-kaya.github.io/OpenFizika/) · [Türkçe](https://mucahit-kaya.github.io/OpenFizika/tr/) · [Deutsch](https://mucahit-kaya.github.io/OpenFizika/de/) · [Local preview](website/README.md)

![OpenFizika's experiment table with Free fall and Simple pendulum](docs/screenshots/table.png)

## Experiments to try

| Experiment | Try it | What to look for |
| --- | --- | --- |
| [Free fall](docs/education/free-fall.md) | Drop a ball from 40 m and choose **Halfway**. | After half the time, the ball is still 30 m above the ground. |
| [Simple pendulum](docs/education/simple-pendulum.md) | Keep the location and nonzero release angle fixed. Change the length from 0.50 m to 2.00 m. | The period doubles. |
| [Projectile motion](docs/experiments/flight-and-spring.md) | Launch at 20 m/s on Earth at 30° and 60°. | Both ranges are 35.31 m, but the peak heights differ. |
| [Mass–spring system](docs/experiments/flight-and-spring.md) | Double the amplitude with the same mass and spring. | The period stays the same and the peak speed doubles. |
| [Inclined plane](docs/experiments/ramp-and-circle.md) | Release a block on an 8 m, 30° ramp without friction. Choose **Halfway in time**. | The block has travelled 2 m. Set the friction coefficient to 0.6 and it stays at rest. |
| [Uniform circular motion](docs/experiments/ramp-and-circle.md) | Keep the radius at 2 m and change the period from 4 s to 2 s. | Speed doubles and centripetal acceleration quadruples. |

The last four experiments are in the development build for v0.2.0.
Open the book in an experiment for guided activities or choose a level in the Academy.

<details>
<summary>Gallery and experiment screenshots</summary>

![Gallery view](docs/screenshots/gallery.png)
![Free fall at half the fall time](docs/screenshots/free-fall.png)
![Pendulum at its first crossing with negative angular velocity](docs/screenshots/simple-pendulum.png)

</details>

## Run locally

For the browser preview, use Node.js 22.x (22.12 or later) and npm.

```sh
cd apps/desktop
npm ci
npm run dev
```

Open [the preview](http://127.0.0.1:5173). It interpolates [recorded samples](apps/desktop/src/data/README.md).
The offline desktop app computes each state in [C++20](core/README.md).
To run it, stop the preview, install the [native prerequisites](website/docs/development.md)
and run `npm run tauri dev` from `apps/desktop`.

### Local Linux packages

See the [Linux guide](website/docs/linux.md) for local DEB and RPM builds.

### Linux startup

If the installed app opens a blank window, close it and run `/usr/bin/openfizika --compatibility`.
The [Linux guide](website/docs/linux.md) explains how to remember this choice, restore defaults and diagnose graphics issues.

## Verification

See the [development guide](website/docs/development.md) for frontend and Rust checks,
the [physics reference](core/README.md#verification) for numerical tests and the
[quality checklist](docs/development/quality-gates.md) for package verification.

The desktop build includes notices for [Lucide](https://lucide.dev/license) and other dependencies.

[Contributing](CONTRIBUTING.md) · [Architecture decisions](docs/decisions/README.md) · [MIT License](LICENSE) © 2026 Mücahit Kaya

Made in Istanbul with ❤️
