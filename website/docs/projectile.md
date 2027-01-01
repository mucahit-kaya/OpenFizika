# Projectile motion {#projectile}

At the highest point, which component of velocity vanishes?

## Pause at the top {#check}

Keep Earth, 20 m/s and 45°. Choose **Highest point**. At **1.442 s** the height is **10.19 m** and the vertical velocity is **0.000 m/s**. The projectile still moves horizontally at **14.14 m/s**.

![At the apex the height graph is level and the vertical velocity graph crosses zero](/project/projectile.png)

## Compare two angles {#change}

Keep the same speed and gravity. Predict which launch travels farther, 30° or 60°. Both ranges are **35.31 m**. The steeper shot stays in the air longer but moves more slowly across the ground. Compare the readings, since the view rescales for each flight.

## Model {#model}

Launch from the origin with speed u and elevation θ. Right and up are positive. Gravity g is constant and air resistance is neglected. The range R assumes equal launch and landing heights.

```math
x=u t\cos\theta,\quad y=u t\sin\theta-\tfrac12gt^2
```

```math
v_y=u\sin\theta-gt,\quad R=\frac{u^2\sin(2\theta)}{g}
```

Position is in m, time in s and velocity in m/s. The run ends when the projectile returns to the ground.

[Model and verification](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/flight-and-spring.md)
