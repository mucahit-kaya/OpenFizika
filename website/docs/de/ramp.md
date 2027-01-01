# Schiefe Ebene {#ramp}

Welche Strecke legt der Klotz in der ersten Hälfte der Zeit zurück?

## Die Skala ablesen {#check}

Stelle 8 m, 30° und den Reibungskoeffizienten null ein. Die Beschleunigung beträgt **4,905 m/s²**. Wähle **Halbe Zeit**. Nach **0,903 s** hat der Klotz **2,000 m** zurückgelegt. Zwei lange Striche liegen einen Meter auseinander.

![Der Zeiger am Klotz steht an der Zwei-Meter-Marke der acht Meter langen Rampe](/project/de/ramp.png)

## Die Grenze zum Gleiten finden {#change}

Lass Länge und Winkel unverändert. Erhöhe μ von 0,5 auf 0,6. Rutscht der Klotz noch? Bei 0,6 hält ihn die Haftreibung während der gesamten vier Sekunden in Ruhe. Er erreicht das Rampenende nicht.

## Modell {#model}

Der Klotz startet auf der Erde aus der Ruhe. Die Strecke s zählt entlang der Rampe der Länge L abwärts, jeweils in Metern. Für Haft- und Gleitreibung gilt dasselbe μ. Bei sin θ ≤ μ cos θ bleibt der Klotz in Ruhe. Nur beim Gleiten gelten die folgenden Gleichungen.

```math
a=g(\sin\theta-\mu\cos\theta)
```

```math
s=\tfrac12 at^2,\quad v=at,\quad T=\sqrt{2L/a}
```

Es gilt g = 9,81 m/s². Nach der Zeit T in Sekunden erreicht der Klotz das Rampenende. Die Strecke wächst quadratisch mit der Zeit, daher ist nach der halben Zeit ein Viertel der Strecke zurückgelegt.

[Modell und Prüfung (Englisch)](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/ramp-and-circle.md)
