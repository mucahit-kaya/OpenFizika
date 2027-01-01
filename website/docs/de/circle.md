# Gleichförmige Kreisbewegung {#circle}

Wie kann ein Körper bei konstantem Tempo beschleunigen?

## Nach einer Vierteldrehung anhalten {#check}

Stelle den Radius R auf 2 m und die Periode T auf 4 s. Wähle **Gegen den Uhrzeigersinn** und **Vierteldrehung**. Nach **1,000 s** beträgt x **0,000 m** und y **2,000 m**. Das Tempo beträgt **3,142 m/s**, die Zentripetalbeschleunigung **4,935 m/s²**.

![Am oberen Punkt zeigt die Geschwindigkeit nach links und die Beschleunigung zum Mittelpunkt](/project/de/circle.png)

## Drehsinn umkehren {#change}

Wähle **Im Uhrzeigersinn** und erneut **Vierteldrehung**. Jetzt beträgt y **−2,000 m**. Das Tempo bleibt gleich. Was passiert, wenn du stattdessen T halbierst? Bei festem Radius verdoppelt sich das Tempo und die Zentripetalbeschleunigung vervierfacht sich.

## Modell {#model}

Von oben betrachtet startet der Körper bei (R, 0). Rechts und oben sind positiv. Gegen den Uhrzeigersinn ist die Winkelgeschwindigkeit positiv. Die Geschwindigkeit verläuft tangential zum Kreis, die Beschleunigung zeigt nach innen.

```math
\omega=\pm\frac{2\pi}{T},\quad (x,y)=R(\cos\omega t,\sin\omega t)
```

```math
v=R|\omega|,\quad a_\mathrm{c}=v^2/R
```

R wird in m, T in s und ω in rad/s angegeben. Für die Pfeile gelten unterschiedliche Maßstäbe. Die Wiedergabe endet nach zwei Umläufen.

[Modell und Prüfung (Englisch)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/ramp-and-circle.md)
