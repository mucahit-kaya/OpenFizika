---
title: "Benutzerhandbuch"
description: "Erste Schritte, Wiedergabe, Tafelmodus und Linux-Grafik."
section: guide
---

<script setup>
import table from '@shots/table.png'
import gallery from '@shots/gallery.png'
import drop from '@shots/free-fall.png'
import swing from '@shots/simple-pendulum.png'
</script>

## Versuch öffnen

Wähle beim ersten Start deine Sprache. **Tabelle** zeigt die Diagrammnamen, **Galerie** größere Bilder. Tippe auf eine Zeile oder Karte. Der Versuch startet pausiert. Bei verfügbarem lokalem Speicher merkt sich die App Sprache und Ansicht.

<img :src="table" alt="Tabelle mit beiden Versuchen und ihren Diagrammen">

<details>

<summary>Galerieansicht</summary>

<img :src="gallery" alt="Galeriekarten für Kugel und Pendel">

</details>

Der **Tafelmodus** vergrößert die Bedienelemente. Sprache und Design wechselst du oben. **Zurück zum Hauptmenü** beendet den Versuch. Beim nächsten Öffnen gelten wieder die Anfangswerte.

## Anhalten, messen, wiederholen

Drücke **Start** oder gehe um 0,1 s weiter. Der Zeitregler hält am gewählten Zeitpunkt an. **Zurücksetzen** behält die Einstellungen bei. Eine Änderung der Anfangsbedingungen setzt die Uhr auf null. Lies auch bei schneller Wiedergabe die Simulationszeit ab.

**Freier Fall.** Wähle auf der Erde 40 m und **Halbe Fallzeit**. Die Höhe beträgt 30 m. Beide Zeitmarken zeigen denselben Moment. Wiederhole den Versuch auf Mond oder Mars.

<img :src="drop" alt="30 m Höhe nach halber Fallzeit">

**Fadenpendel.** Wähle auf der Erde 1 m und +30°. **Erster Nulldurchgang** führt zum tiefsten Punkt bei 0,510 s. Der Pfeil zeigt die Tangentialgeschwindigkeit, das Diagramm die Winkelgeschwindigkeit mit Vorzeichen. Starte bei 0° im Gleichgewicht und stelle danach den vorigen Winkel wieder her.

<img :src="swing" alt="Erster Nulldurchgang mit negativer Winkelgeschwindigkeit">

Öffne das Buch zum Pausieren und Vermuten. Kehre zum Versuch zurück, probiere ihn aus und öffne dieselbe Aufgabe erneut für die Erklärung. Nach dem Schließen bleibt der Versuch angehalten. Mit **Start** geht es weiter.

## Offline und Linux

Die installierte App berechnet alles lokal und funktioniert offline. Diese Website interpoliert Beispieldaten. DEB und RPM sind lokale Vorschaupakete für Linux. Aktualisiere sie manuell. Beachte vor dem Bauen die [technische Anleitung](./technical.md).

Bleibt das Fenster unter Linux schwarz, schließe die App. Nutze, falls vorhanden, den Kompatibilitätseintrag im Startmenü oder starte die installierte App mit dem folgenden Befehl.

`/usr/bin/openfizika --compatibility`

**Nur dieses Mal** oder Escape lässt den nächsten Start unverändert. **Immer verwenden** speichert die Wahl. Das kann die Grafikleistung senken. Zum Aufheben den Befehl erneut ausführen, **Systemeinstellungen wiederherstellen** wählen und normal starten. Vorgegebene WebKit-Grafikvariablen unterdrücken diese Abfrage.
