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

Beim ersten Kontakt stoppt die Uhr. Das Modell behält die Geschwindigkeit unmittelbar vor dem Aufprall bei und simuliert keinen Rückprall. Nur das Erreichen des Bodens beim Vorwärtslauf meldet einen Aufprall. Ein Sprung zum Ende bleibt stumm.

## Kontrolle bei halber Fallzeit {#check}

Wie viel Höhe bleibt nach der halben Fallzeit? Wähle auf der Erde 40 m und drücke **Halbe Fallzeit**. Bei t = T/2 beträgt die Fallstrecke H/4 = 10 m. Nach etwa **1,428 s** verbleiben **30,00 m** Höhe. Mit zunehmendem Tempo legt die Kugel in der zweiten Hälfte mehr Strecke zurück.

Die Vertikalgeschwindigkeit beträgt **−14,01 m/s**, das Tempo **14,01 m/s**.

![Fall auf der Erde mit beiden Zeitmarken bei 1,428 s](/project/free-fall.png)

Englische Quellen · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/core/README.md#free-fall-from-rest) · [Free fall](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/education/free-fall.md)
