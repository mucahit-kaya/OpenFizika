# Architektur {#architecture}

**Svelte → Tauri / Rust → CXX → C++20**

## Native App {#native}

Svelte sendet einen typisierten Tauri-Befehl. Rust prüft Eingaben und verwaltet Uhr und Reihenfolge für einen aktiven Versuch. CXX überträgt SI-Werte an das C++20-Modell. Svelte verwirft veraltete Antworten und aktualisiert Szene, Werte und beide Zeitmarken aus demselben Zustand.

Rust verwaltet eine aktive Sitzung. Beim Öffnen erhält jeder Lauf eine neue Kennung. Ein Zeitsprung oder Zurücksetzen beginnt eine neue, pausierte Generation. Kennung, Generation und Sequenznummer verhindern, dass verspätete Antworten aktuelle Werte ersetzen.

CXX überträgt Werte mit expliziten Einheiten. Das C++-Pendel bleibt für eine Konfiguration erhalten. Das 20-s-Fenster der Diagramme wandert bei fortlaufender Zeit. Bei einem Fehler bietet die App einen neuen nativen Versuch an.

Beim [Vergleich](./free-fall.md#compare) nutzen beide Kugeln eine Uhr. Der längere Fall steuert die Sitzung. Für den kürzeren Fall interpoliert die App zwischen geprüften C++-Werten im Abstand von höchstens 0,01 s. Jede Kurve endet beim eigenen Bodenkontakt. Für die vier neuen Experimente nutzt die Desktop-App analytische Lösungen.

## Browser-Vorschau {#preview}

Die gekennzeichnete Vorschau skaliert und interpoliert eine Tabelle für den Fall aus 40 m auf der Erde. Beim Pendel nutzt sie eigene Viertelschwingungen und Symmetrie. Zwischenwerte sind Näherungen. Python prüft Referenzdaten offline. Beide Varianten laufen ohne Python.

Für die anderen vier Experimente skaliert der Browser normierte Referenzkurven und interpoliert zwischen den Stützstellen. Die [Akademie](./academy.md) ist Teil der App. Beim Wechsel zwischen Bereichen können Eingaben und Zeit einer Lektion innerhalb der Sitzung wiederhergestellt werden. Die Wiedergabe bleibt pausiert.

## Statische Dokumentation {#docs}

VitePress erzeugt diese Dokumentation aus Markdown. Gleichungen, Bildschirmfotos und lokale Suche sind unabhängig von der App. Die Website lädt keine Simulationstabellen.

Englische Quellen · [ADR-002](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/decisions/ADR-002-desktop-architecture.md) · [CXX](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src-tauri/src/bridge.rs) · [Preview](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src/data/README.md)
