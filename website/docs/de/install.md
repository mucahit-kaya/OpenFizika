# OpenFizika installieren {#install}

Diese Anleitung beschreibt v0.2.0. Prüfe vor dem Download die Versionsnummer auf der Release-Seite. Ab v0.2.0 findest du die installierte Version unter **Einstellungen → Info**.

Lies auf [GitHub Releases](https://github.com/mucahit-kaya/OpenFizika/releases) die Versionshinweise zu getesteten Systemen und bekannten Problemen. Lade unter **Assets** ein Installationspaket und die gleichnamige Datei mit der zusätzlichen Endung `.sha256` herunter. Die Archive unter **Source code** enthalten den Quellcode.

Falls für dein System kein Paket aufgeführt ist, warte auf eine passende Version.

## Paket auswählen {#choose}

Achte auf das Ende des Dateinamens. Für einen Ubuntu-Rechner mit 64-Bit-Intel-Prozessor brauchst du beispielsweise die beiden Dateien, die auf `_amd64.deb` und `_amd64.deb.sha256` enden.

| System | Ende des Dateinamens |
| --- | --- |
| Windows · Intel oder AMD mit 64 Bit | `_x64-setup.exe` |
| Windows · ARM64 | `_arm64-setup.exe` |
| macOS · Apple Silicon oder Intel | `_universal.dmg` |
| Debian oder Ubuntu · x86_64 | `_amd64.deb` |
| Debian oder Ubuntu · aarch64 | `_arm64.deb` |
| Fedora · x86_64 | `.x86_64.rpm` |
| Fedora auf ARM64, einschließlich Fedora Asahi Remix | `.aarch64.rpm` |

## Download prüfen {#verify}

Speichere beide Dateien mit ihren ursprünglichen Namen in einem leeren Ordner. Öffne dort ein Terminal. Führe die Prüfung für [Windows](#windows), [macOS](#macos) oder [Linux](#linux) aus.

**Fahre nur fort, wenn `OK` erscheint.** Bei einem Fehler oder einer Abweichung brich die Installation ab und lade beide Dateien aus derselben Version erneut herunter. Eine passende SHA-256-Prüfsumme bestätigt die Übereinstimmung mit dem veröffentlichten Prüfwert. Sie bestätigt nicht die Identität des Herausgebers.

## Windows {#windows}

Prüfe unter **Einstellungen → System → Info → Systemtyp** die Prozessorarchitektur. Kopiere den gesamten Block in PowerShell.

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

Öffne die geprüfte `.exe`-Datei und folge den Anweisungen. Die App wird für dein Benutzerkonto installiert. Fehlt WebView2, kann zum Herunterladen eine Internetverbindung erforderlich sein. Das Installationsprogramm ist unsigniert. Falls SmartScreen oder die Schulrichtlinien die Installation blockieren, wende dich an die IT-Betreuung.

## macOS {#macos}

Dasselbe universelle Image enthält die App für beide Prozessorfamilien. Führe im Terminal den folgenden Befehl aus.

```sh
shasum -a 256 -c OpenFizika*.dmg.sha256
```

Öffne die geprüfte `.dmg`-Datei, ziehe OpenFizika in den Ordner **Programme** und starte die App von dort. Die App hat eine Ad-hoc-Signatur und wurde von Apple nicht notarisiert.

Falls macOS den Entwickler nicht verifizieren kann, lies die [Hinweise von Apple](https://support.apple.com/de-de/102445). Nur wenn du der Quelle vertraust und deine Geräterichtlinien es erlauben, wähle nach dem ersten Startversuch für OpenFizika **Systemeinstellungen → Datenschutz und Sicherheit → Dennoch öffnen**. Brich bei einer Warnung vor Schadsoftware oder einer beschädigten App ab.

## Linux {#linux}

Prüfe mit `uname -m` die Prozessorarchitektur. Wähle DEB für Debian oder Ubuntu und RPM für Fedora. Für Fedora Asahi Remix brauchst du die Datei mit der Endung `.aarch64.rpm`.

```sh
sha256sum --check OpenFizika*.sha256
```

Öffne die geprüfte Datei mit der Paketverwaltung deines Systems und prüfe die Abhängigkeiten. Weitere Hinweise findest du unter [Installation und Updates](./linux.md#install). Bei einem schwarzen Fenster schließe OpenFizika und probiere den [Kompatibilitätsmodus](./linux.md#graphics) aus.
