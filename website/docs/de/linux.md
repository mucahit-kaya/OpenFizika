# Linux-Pakete {#linux}

Wenn du ein fertiges DEB- oder RPM-Paket verwenden möchtest, [wähle das passende Paket und prüfe die SHA-256-Prüfsumme](./install.md#linux).

## Installieren und aktualisieren {#install}

Die Versionshinweise nennen die getesteten Distributionen und Prozessorarchitekturen.

Öffne die passende Datei mit der Paketverwaltung des Systems (APT unter Ubuntu, DNF unter Fedora). Prüfe vor dem Bestätigen die Abhängigkeiten. Starte **OpenFizika** im Menü oder über `/usr/bin/openfizika`. Installiere neuere Pakete manuell. Das Paket richtet keine Paketquelle ein.

## Schwarzes oder leeres Fenster {#graphics}

Bleibt das Fenster unter Linux schwarz, schließe die App. Nutze, falls vorhanden, den Kompatibilitätseintrag im Startmenü oder starte die installierte App mit dem folgenden Befehl.

```sh
/usr/bin/openfizika --compatibility
```

Der Kompatibilitätsmodus deaktiviert den DMA-BUF-Renderer von WebKit. Das kann die Grafikleistung senken. Für eine einzelne Sitzung wähle nach der Sprachauswahl **Nur dieses Mal**, drücke Escape oder schließe den Dialog.

**Immer verwenden** speichert deine Wahl in `$XDG_CONFIG_HOME/io.github.mucahit-kaya.openfizika/graphics.json`. Ist `XDG_CONFIG_HOME` nicht gesetzt, leer oder ein relativer Pfad, verwendet OpenFizika stattdessen `$HOME/.config`. Um die Einstellung zu löschen, führe `/usr/bin/openfizika --compatibility` erneut aus und wähle **Systemeinstellungen wiederherstellen**. Die Änderung gilt ab dem nächsten normalen Start.

Ist eine der beiden folgenden WebKit-Variablen bereits gesetzt, übernimmt OpenFizika diese Vorgabe ohne Rückfrage und lässt die gespeicherte Wahl unverändert. Schließe für einen einmaligen Test die App und nutze ein Terminal, in dem keine der beiden Variablen gesetzt ist. Kombiniere die beiden Optionen nie und setze sie nicht global.

```sh
WEBKIT_DISABLE_DMABUF_RENDERER=1 /usr/bin/openfizika
```

Bleibt das Fenster leer, schließe die App. Versuche als letzten Ausweg einen separaten Start mit diesem Befehl.

```sh
WEBKIT_DISABLE_COMPOSITING_MODE=1 /usr/bin/openfizika
```

## Verzögertes Scrollen {#scrolling}

Auf manchen Linux-Systemen kann das Scrollen in der Experimentübersicht oder der Akademie ruckeln. Das wurde im Kompatibilitätsmodus auf einem iMac mit Ubuntu, X11 und WebKitGTK 2.52.6 beobachtet. Falls das Problem anhält, gib in der [Fehlermeldung](https://github.com/mucahit-kaya/OpenFizika/issues) Grafikkarte, Sitzungstyp, WebKitGTK-Version und Eingabegerät an. Beschreibe auch, ob Fenstergröße oder Kompatibilitätsmodus einen Unterschied machen.

## Lokal bauen {#build}

Beachte die [Voraussetzungen für den nativen Build](./development.md#native) und führe in `apps/desktop` den Befehl `npm ci` aus. Wähle dort für das lokale System **einen** Befehl.

- `npm run build:deb` — DEB (amd64, arm64)
- `npm run build:rpm` — RPM (x86_64, aarch64)
- `npm run build:linux` — DEB + RPM

Die Pakete liegen unter `src-tauri/target/release/bundle/` in `deb/` oder `rpm/`. Ein eigenes `CARGO_TARGET_DIR` ersetzt `src-tauri/target`. Prüfe bei eigenen Builds für Fedora Asahi Remix auch die Ausgabe von `getconf PAGESIZE` und die Ausrichtung der ELF-Segmente. Prüfe die Prüfsumme vor der Installation anhand einer vertrauenswürdigen Prüfsummendatei.

Englische Quellen · [Linux](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/development/quality-gates.md#linux-package-checks) · [ADR-006](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/decisions/ADR-006-distribution-and-updates.md)
