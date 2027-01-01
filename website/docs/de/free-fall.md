# Freier Fall {#free-fall}

Eine Punktmasse fällt aus der Ruhe bei konstanter Fallbeschleunigung ohne Luftwiderstand. In der App lässt sich die Höhe von 1 bis 50 m in Schritten von 1 m einstellen. Voreingestellt sind 40 m auf der Erde.

## Höhe und Geschwindigkeit {#model}

Die Zeit t wird in Sekunden gemessen, Längen in Metern. Für g gelten 9,81 auf der Erde, 1,62 auf dem Mond und 3,71 auf dem Mars, jeweils in m/s².

Start aus Höhe H ohne Anfangsgeschwindigkeit. Nach oben ist positiv. Bis zum ersten Bodenkontakt bei T ist h die verbleibende Höhe und d die Fallstrecke.

```math
h=H-\tfrac12gt^2,\quad d=H-h
```

```math
v_y=-gt,\quad T=\sqrt{2H/g}
```

Die Vertikalgeschwindigkeit hat die Einheit m/s. Ihr Betrag ist das Tempo. Der letzte Wert gilt unmittelbar vor dem Aufprall.

Im Einzelversuch stoppt die Uhr beim ersten Kontakt. Das Modell behält die Geschwindigkeit unmittelbar vor dem Aufprall bei und simuliert keinen Rückprall. Nur das Erreichen des Bodens beim Vorwärtslauf meldet einen Aufprall. Ein Sprung zum Ende bleibt stumm.

## Kontrolle bei halber Fallzeit {#check}

Wie viel Höhe bleibt nach der halben Fallzeit? Wähle auf der Erde 40 m und drücke **Halbe Fallzeit**. Bei t = T/2 beträgt die Fallstrecke H/4 = 10 m. Nach etwa **1,428 s** verbleiben **30,00 m** Höhe. Mit zunehmendem Tempo legt die Kugel in der zweiten Hälfte mehr Strecke zurück.

Die Vertikalgeschwindigkeit beträgt **−14,01 m/s**, das Tempo **14,01 m/s**.

![Fall auf der Erde mit beiden Zeitmarken bei 1,428 s](/project/de/free-fall.png)

## Zwei Orte vergleichen {#compare}

Wie hoch ist die Kugel auf dem Mond, wenn die Kugel auf der Erde landet? Wähle **Vergleichen → Erde – Mond**, stelle 40 m ein und drücke **Erster Kontakt**. Nach **2,856 s** ist die Höhe auf der Erde null, auf dem Mond beträgt sie noch **33,39 m**.

![Beim ersten Bodenkontakt auf der Erde ist die Kugel auf dem Mond noch 33,39 m hoch](/project/de/comparison.png)

Beide Kugeln starten gleichzeitig. Lass die Simulation weiterlaufen, bis die zweite Kugel nach **7,027 s** landet. Jede Kurve endet beim jeweiligen Bodenkontakt. Danach bleibt das Tempo unmittelbar vor dem Aufprall angezeigt. Die Kugeln springen im Modell nicht zurück.

Vergleiche bei gleicher Starthöhe erst Erde und Mars, dann Mars und Mond. Ist g₁ die größere und g₂ die kleinere Fallbeschleunigung, so beträgt die verbleibende Höhe beim ersten Kontakt H(1 − g₂/g₁).

Englische Quellen · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#free-fall-from-rest) · [Free fall](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/education/free-fall.md) · [Vergleich](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src/data/README.md#two-location-comparison)
