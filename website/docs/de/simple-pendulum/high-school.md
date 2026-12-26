---
title: "Fadenpendel · Oberstufe"
description: "Wie ändert ein größerer Startwinkel die Periodendauer?"
experiment: "simple-pendulum"
level: "high-school"
choices: ["Sie sinkt", "Sie bleibt gleich", "Sie steigt"]
correct: 2
---

<div class="workshop">

<section class="plan">

## Wie ändert ein größerer Startwinkel die Periodendauer?

Bei kleinen Winkeln können wir die Periodendauer aus Länge und Fallbeschleunigung abschätzen. Prüfe diese Näherung bei größeren Winkeln.

<Prediction />

## Ausprobieren

Halte die Länge auf der Erde bei 1 m. Vergleiche die Periodendauer bei +10° und +60°. Achte auf die vollständige Rückkehr.

</section>

<Lab />

<section class="reading">

## Beobachten und erklären

Lies die Zeit zwischen zwei Maxima auf derselben Seite ab. Wie vergleichst du die Abstände in Sekunden, wenn sich die Skala ändert?

<details>
<summary>Erklärung anzeigen</summary>

L ist die Fadenlänge, g der Betrag der Fallbeschleunigung. Die Kleinwinkelnäherung liefert 2,006 s. Im nichtlinearen Modell steigt die Periodendauer von 2,010 s auf 2,153 s. Bei größeren Winkeln wird sin θ ≈ θ ungenauer. Verwende das Bogenmaß.

Das Pendel startet ohne Reibung aus der Ruhe. Bei kleinen Auslenkungen ist die rücktreibende Winkelbeschleunigung annähernd proportional zum Winkel. Bei größeren Winkeln wächst der Sinus langsamer.

```math
\ddot\theta=-\frac{g}{L}\sin\theta
```

```math
T_0\approx 2\pi\sqrt{L/g}
```

</details>

## Weiterforschen

Wechsle zu −60°. Was passiert mit Periodendauer und Richtung des ersten Durchgangs?

</section>

</div>
