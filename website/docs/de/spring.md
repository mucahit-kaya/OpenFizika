# Federpendel {#spring}

Bleibt der Klotz beim Durchgang durch die Ruhelage kurz stehen?

## Ersten Nulldurchgang prüfen {#check}

Stelle 1 kg, eine Federkonstante von 10 N/m und eine Amplitude von 0,20 m ein. Wähle **Erster Nulldurchgang**. Nach **0,497 s** beträgt die Auslenkung **0,000 m** und die Geschwindigkeit **−0,632 m/s**. Der Klotz bewegt sich mit maximalem Tempo nach links.

![Der Klotz passiert die Ruhelage beim ersten Minimum der Geschwindigkeitskurve](/project/de/spring.png)

## Amplitude verdoppeln {#change}

Wie ändert sich die Periode bei 0,40 m? Bei unveränderter Masse und Feder bleibt sie bei **1,987 s**. Das maximale Tempo verdoppelt sich. In der Ruhelage ist die Federkraft null und die kinetische Energie maximal.

## Modell {#model}

Der Klotz startet auf einer horizontalen Fläche bei +A aus der Ruhe. Rechts ist positiv. Die ideale Feder folgt dem Hookeschen Gesetz. Reibung, Dämpfung und Antrieb entfallen.

```math
T=2\pi\sqrt{m/k},\quad \omega=2\pi/T
```

```math
x=A\cos(\omega t),\quad v_x=-A\omega\sin(\omega t)
```

Die Masse m ist in kg angegeben, die Federkonstante k in N/m, die Auslenkung x in m und die Periode T in s. Die Wiedergabe endet nach zehn vollen Schwingungen. Das ideale System würde weiter schwingen.

[Modell und Prüfung (Englisch)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/flight-and-spring.md)
