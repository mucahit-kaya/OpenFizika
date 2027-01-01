# Fadenpendel {#simple-pendulum}

Voreingestellt sind 1,00 m und +30° auf der Erde. Wähle eine Fadenlänge von 0,25 bis 2,00 m in Schritten von 0,05 m und einen Startwinkel von −60° bis +60° in Schritten von 1°. Auf jedem der [drei Himmelskörper](./free-fall.md#model) ist die Fallbeschleunigung konstant.

## Nichtlineare Bewegung {#model}

Eine Punktmasse am gespannten, masselosen Faden der Länge L startet bei Winkel a aus der Ruhe. θ zählt vom Lot nach rechts positiv im Bogenmaß. Es gibt weder Dämpfung noch Antrieb. Punkte bedeuten Zeitableitungen.

Der Aufhängepunkt ist fest und der Faden nicht dehnbar. Die Zeit wird in Sekunden gemessen, L in Metern und die Fallbeschleunigung g in m/s². Die App zeigt Winkel in Grad an. Das Diagramm zeigt die Winkelgeschwindigkeit ω mit Vorzeichen in rad/s. Der Pfeil zeigt die Tangentialgeschwindigkeit.

```math
\ddot\theta=-\frac{g}{L}\sin\theta,\quad \omega=\dot\theta
```

Die Periodendauer T ist die Zeit bis zur Rückkehr zum selben Umkehrpunkt über die Gegenseite. Beim Start aus der Ruhe mit einem Winkel a ungleich null erfolgt der erste Nulldurchgang nach T/4.

```math
t_1=T/4,\quad\omega_1=-2\sqrt{g/L}\sin(a/2)
```

## Ersten Nulldurchgang prüfen {#check}

Drücke bei den Anfangseinstellungen **Erster Nulldurchgang**. Bei T ≈ 2,041 s zeigt die Uhr **0,510 s**. Beim Durchgang durch null beträgt die Winkelgeschwindigkeit **−1,6213 rad/s**. Die Kugel bewegt sich nach links. Ein Start bei −30° kehrt die Richtung bei gleicher Periodendauer um.

![Erster Durchgang nach links mit negativer Winkelgeschwindigkeit auf der Erde](/project/de/simple-pendulum.png)

## Kleine Winkel und Gleichgewicht {#limits}

Nur für kleine Schwingungen kann man sin θ durch θ ersetzen. Beim Start mit 0° bleibt die Kugel in Ruhe. Es gibt keine messbare Periodendauer.

```math
T\approx 2\pi\sqrt{L/g}
```

Bei 60° unterschätzt die Näherung T. Bei einem Start mit 0° kann die Uhr weiterlaufen. Es gibt keinen Nulldurchgang und die Taste bleibt deaktiviert.

Englische Quellen · [Simple pendulum](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/simple-pendulum.md) · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#simple-pendulum)
