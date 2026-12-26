---
title: "Fadenpendel · Hochschule"
description: "Hängt die Periode vom Vorzeichen des Startwinkels ab?"
experiment: "simple-pendulum"
level: "university"
choices: ["Ja", "Nein"]
correct: 1
---

<div class="workshop">

<section class="plan">

## Hängt die Periode vom Vorzeichen des Startwinkels ab?

Betrachte eine Punktmasse an einem masselosen, nicht dehnbaren Faden mit festem Aufhängepunkt. Es gibt weder Dämpfung noch Antrieb. Rechts der Vertikalen ist der Winkel positiv.

<Prediction />

## Ausprobieren

Vergleiche bei 1 m auf der Erde +60° und −60°. Notiere die Periodendauer und die Winkelgeschwindigkeit beim ersten Nulldurchgang.

</section>

<Lab />

<section class="reading">

## Beobachten und erklären

Vergleiche die beiden Kurven der Winkelgeschwindigkeit. Lässt sich die Bewegungsrichtung allein aus der Energie bestimmen?

<details>
<summary>Erklärung anzeigen</summary>

θ wird im Bogenmaß angegeben. Der Sinus ist ungerade. Der Vorzeichenwechsel spiegelt die Bewegung. Beide Perioden betragen etwa 2,153 s, die Winkelgeschwindigkeiten beim ersten Nulldurchgang −3,1321 bzw. +3,1321 rad/s.

Teile die Tangentialbeschleunigung durch L. Multipliziere die Bewegungsgleichung mit ω = dθ/dt und integriere vom Startwinkel a aus der Ruhe. Die Energie liefert nur den Betrag. Die Anfangsbeschleunigung bestimmt die Richtung beim ersten Durchgang. Bei Dämpfung gilt diese Energiegleichung nicht.

```math
\ddot\theta=-\frac{g}{L}\sin\theta
```

```math
\omega^2=\frac{2g}{L}(\cos\theta-\cos a)
```

```math
\omega_1=-2\sqrt{g/L}\sin(a/2)
```

</details>

## Weiterforschen

Setze a = 0. Warum gibt es trotz laufender Uhr weder eine messbare Periodendauer noch einen ersten Durchgang?

</section>

</div>
