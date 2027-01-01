# Entwicklung und Validierung {#development}

## Browser-Vorschau {#preview}

Im Stammverzeichnis mit Node 22.x (ab 22.12) und npm beginnen. Der erste Block startet die interpolierte Vorschau unter `http://127.0.0.1:5173`. Vor Tauri mit Strg+C beenden.

```sh
cd apps/desktop
npm ci
npm run dev
```

## Native App {#native}

Für die native App in `apps/desktop` bleiben. Linux erfordert Rust und Cargo 1.93.1 oder kompatibel, einen C++20-Compiler, pkg-config sowie Entwicklungsdateien für GTK 3 und WebKitGTK 4.1. Tauri startet Vite selbst.

Beachte die [Tauri-Voraussetzungen (Englisch)](https://v2.tauri.app/start/prerequisites/) für dein System. In `apps/desktop` startet der erste Befehl die Entwicklungsversion. Der zweite baut die ausführbare Datei ohne Installationspaket.

```sh
npm run tauri dev
npm run tauri -- build --no-bundle
```

## Oberfläche und Brücke {#tests}

Nach dem Stoppen des Servers in `apps/desktop` die Oberfläche und Rust-Brücke prüfen.

```sh
npm run check
npm test
npm run build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

## Physikalische Validierung {#validation}

Im Stammverzeichnis CTest und die unabhängigen Python-Prüfungen ausführen. Python dient nur zur Offline-Validierung. Werte mit Vorzeichen zum gleichen Zeitpunkt vergleichen. Für die Interpolation gelten eigene Toleranzen.

Verwende CMake ab 3.20, einen C++20-Compiler und Python ab 3.10 in `.venv`. Die portable Prüfung kontrolliert Projektregeln, CTest die Modelle. Die Python-Programme vergleichen Zustände, ersten Kontakt, Periodendauer und Phase mit unabhängigen Berechnungen.

```sh
.venv/bin/python tools/quality_gate.py
cmake -S core -B build/core -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build/core --parallel 2
ctest --test-dir build/core --output-on-failure --no-tests=error
.venv/bin/python -m unittest discover -s validation -p 'test_*.py' -v
.venv/bin/python validation/validate_free_fall.py build/core/drop_probe --desktop-csv apps/desktop/src/data/earth-40m.csv
.venv/bin/python validation/validate_pendulum.py build/core/pendulum_probe
.venv/bin/python validation/validate_motion.py build/core/motion_probe
```

## Kontinuierliche Integration {#ci}

Die Qualitätsprüfungen laufen bei Pull Requests und bei Änderungen an main. Für relevante Pull Requests im prüfbereiten Zustand folgen nach den Pflichtprüfungen die Pakete für Linux, Windows und macOS. Die Artefakte sind temporär. Ein eigener Workflow erstellt einen Release-Entwurf aus geprüften Paketen. Die Veröffentlichung erfolgt manuell.

Englische Quellen · [CTest](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#verification) · [CI](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/development/quality-gates.md) · [GitHub Actions](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/.github/workflows/quality.yml)
