# Linux-Pakete {#linux}

DEB und RPM sind lokale Vorschaupakete für Version 0.1.0. Ein erfolgreicher Build garantiert weder Installation noch Grafikausgabe auf einer bestimmten Distribution.

## Lokal bauen {#build}

Beachte die [Voraussetzungen für den nativen Build](./development.md#native) und führe in `apps/desktop` den Befehl `npm ci` aus. Wähle dort für das lokale System **einen** Befehl.

- `npm run build:deb` — DEB (amd64, arm64)
- `npm run build:rpm` — RPM (x86_64, aarch64)
- `npm run build:linux` — DEB + RPM

Die Pakete liegen unter `src-tauri/target/release/bundle/` in `deb/` oder `rpm/`. Ein eigenes `CARGO_TARGET_DIR` ersetzt `src-tauri/target`. Prüfe die Prüfsumme vor der Installation anhand einer vertrauenswürdigen Prüfsummendatei.

## Installieren und aktualisieren {#install}

Prüfe `uname -m`. Für `x86_64` passt amd64 bei DEB oder x86_64 bei RPM. Für `aarch64` wähle arm64 bei DEB oder aarch64 bei RPM. Prüfe auf Fedora Asahi zusätzlich `getconf PAGESIZE` und die ELF-Ausrichtung vor der Installation.

Öffne die passende Datei mit der Paketverwaltung des Systems (APT unter Ubuntu, DNF unter Fedora). Prüfe vor dem Bestätigen die Abhängigkeiten. Starte **OpenFizika** im Menü oder über `/usr/bin/openfizika`. Installiere neuere Pakete manuell. Das Paket richtet keine Paketquelle ein.

## Schwarzes oder leeres Fenster {#graphics}

Bleibt das Fenster unter Linux schwarz, schließe die App. Nutze, falls vorhanden, den Kompatibilitätseintrag im Startmenü oder starte die installierte App mit dem folgenden Befehl.

```sh
/usr/bin/openfizika --compatibility
```

**Nur dieses Mal** oder Escape lässt den nächsten Start unverändert. **Immer verwenden** speichert die Wahl. Das kann die Grafikleistung senken. Zum Aufheben den Befehl erneut ausführen, **Systemeinstellungen wiederherstellen** wählen und normal starten. Vorgegebene WebKit-Grafikvariablen unterdrücken diese Abfrage.

Englische Quellen · [Linux](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/development/quality-gates.md#linux-package-checks) · [ADR-006](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/decisions/ADR-006-distribution-and-updates.md)
