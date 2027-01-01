# Inclined plane {#ramp}

How far does the block travel in the first half of the time?

## Follow the marks {#check}

Set the length to 8 m, the angle to 30° and friction to zero. Acceleration is **4.905 m/s²**. Choose **Halfway in time**. At **0.903 s** the block has travelled **2.000 m**. The long marks are one metre apart.

![The pointer has passed two metres on the eight-metre ramp](/project/ramp.png)

## Find the threshold {#change}

Keep the length and angle fixed. Increase μ from 0.5 to 0.6. Does the block still slide? At 0.6, static friction holds it in place for the entire four-second observation. No arrival occurs.

## Model {#model}

Release from rest on Earth. Measure distance s down the ramp of length L in metres. The model uses the same μ for static and kinetic friction. If sin θ ≤ μ cos θ, the block stays at rest. Only when it slides do these equations apply.

```math
a=g(\sin\theta-\mu\cos\theta)
```

```math
s=\tfrac12 at^2,\quad v=at,\quad T=\sqrt{2L/a}
```

Here g = 9.81 m/s². The time T in seconds ends at the foot of the ramp. Distance grows with the square of time, so halving time gives one quarter of the distance.

[Model and verification](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/ramp-and-circle.md)
