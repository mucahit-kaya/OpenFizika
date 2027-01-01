# Schräger Wurf {#projectile}

Welche Geschwindigkeitskomponente verschwindet am höchsten Punkt?

## Am höchsten Punkt anhalten {#check}

Lass die Erde, 20 m/s und 45° eingestellt. Wähle **Höchster Punkt**. Nach **1,442 s** beträgt die Höhe **10,19 m** und die Vertikalgeschwindigkeit **0,000 m/s**. Horizontal bewegt sich der Körper mit **14,14 m/s** weiter.

![Am Scheitelpunkt ist die Steigung der Höhenkurve null und die Vertikalgeschwindigkeit wechselt das Vorzeichen](/project/de/projectile.png)

## Zwei Winkel vergleichen {#change}

Halte Anfangstempo und Fallbeschleunigung konstant. Welcher Wurf reicht weiter, der mit 30° oder der mit 60°? Beide erreichen **35,31 m**. Beim steileren Wurf bleibt der Körper länger in der Luft, bewegt sich horizontal aber langsamer. Vergleiche die Messwerte, da sich der Maßstab bei jedem Wurf anpasst.

## Modell {#model}

Der Körper startet im Ursprung mit dem Tempo u unter dem Winkel θ zur Horizontalen. Rechts und oben sind positiv. Die Fallbeschleunigung g ist konstant. Der Luftwiderstand entfällt. Die Formel für die Wurfweite R setzt gleiche Abwurf- und Landehöhe voraus.

```math
x=u t\cos\theta,\quad y=u t\sin\theta-\tfrac12gt^2
```

```math
v_y=u\sin\theta-gt,\quad R=\frac{u^2\sin(2\theta)}{g}
```

Die Position wird in m, die Zeit in s und die Geschwindigkeit in m/s angegeben. Der Versuch endet bei der Rückkehr zum Boden.

[Modell und Prüfung (Englisch)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/flight-and-spring.md)
