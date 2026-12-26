---
title: "Technische Dokumentation"
description: "Lokal bauen und einen Messwert vom Desktop bis zum Physikkern verfolgen."
section: guide
---

## Lokale Entwicklung

Im Stammverzeichnis mit Node 22.x (ab 22.12) und npm beginnen. Der erste Block startet die interpolierte Vorschau unter `http://127.0.0.1:5173`. Vor Tauri mit Strg+C beenden.

```sh
cd apps/desktop
npm ci
npm run dev
```

Für die native App in `apps/desktop` bleiben. Linux erfordert Rust und Cargo 1.93.1 oder kompatibel, einen C++20-Compiler, pkg-config sowie Entwicklungsdateien für GTK 3 und WebKitGTK 4.1. Tauri startet Vite selbst.

```sh
npm run tauri dev
```

## Der Weg eines Messwerts

Svelte sendet einen typisierten Tauri-Befehl. Rust prüft Eingaben und verwaltet Uhr und Reihenfolge für einen aktiven Versuch. CXX überträgt SI-Werte an das C++20-Modell. Svelte verwirft veraltete Antworten und aktualisiert Szene, Werte und beide Zeitmarken aus demselben Zustand.

Ein Zeitsprung startet eine pausierte Generation. Der Fall endet beim ersten Kontakt. Das gleitende Diagrammfenster von 20 s begrenzt die Pendelbewegung nicht. Der Browser interpoliert die Fall-CSV oder die Viertelschwingungen des Pendels. Native Fehler erlauben einen neuen Versuch.

## Prüfungen und Pakete

Nach dem Stoppen des Servers in `apps/desktop` die Oberfläche und Rust-Brücke prüfen.

```sh
npm run check
npm test
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

Im Stammverzeichnis CTest und die unabhängigen Python-Prüfungen ausführen. Python dient nur zur Offline-Validierung. Werte mit Vorzeichen zum gleichen Zeitpunkt vergleichen. Für die Interpolation gelten eigene Toleranzen.

```sh
cmake -S core -B build/core -DBUILD_TESTING=ON
cmake --build build/core
ctest --test-dir build/core --output-on-failure --no-tests=error
python3 validation/validate_free_fall.py build/core/drop_probe
python3 validation/validate_pendulum.py build/core/pendulum_probe
```

In `apps/desktop` mit `npm run build:deb`, `npm run build:rpm` oder für beide `npm run build:linux` paketieren. Normale Builds erzeugen keine Pakete. Die Qualitätsprüfung läuft für Pull Requests und Änderungen an main. Der Linux-Workflow baut bei relevanten Pull Requests oder manuell native x86_64- und ARM64-Pakete. Installation und Darstellung erfordern Gerätetests.

## Mitwirken und englische Quellen

Ein minimales Beispiel, Einheiten, beobachtete Werte und Testbefehle angeben. Modellannahmen und unabhängige Toleranzen vorab nennen. ADR-001 bis 006 sind angenommen, ADR-007 ist vorgeschlagen. Die englischen Links beziehen sich auf den Desktop-Ausgangsstand.

[Desktop](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src-tauri/src/main.rs) · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/core/README.md) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/apps/desktop/src/data/README.md) · [Python](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/validation/pendulum_reference.py) · [CI](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/development/quality-gates.md) · [ADRs](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/README.md) · [Contributing](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/CONTRIBUTING.md)
