# Uniform circular motion {#circle}

How can the object accelerate while its speed stays constant?

## Pause after a quarter turn {#check}

Set radius R to 2 m and period T to 4 s. Choose **Counterclockwise** and **Quarter turn**. At **1.000 s**, x is **0.000 m** and y is **2.000 m**. Speed is **3.142 m/s** and centripetal acceleration is **4.935 m/s²**.

![At the top of the circle the velocity points left and the acceleration points toward the centre](/project/circle.png)

## Reverse direction {#change}

Choose **Clockwise**, then **Quarter turn** again. The y coordinate is now **−2.000 m**. Speed is unchanged. What happens if you halve T instead? At fixed radius the speed doubles and the centripetal acceleration quadruples.

## Model {#model}

Viewed from above, the object starts at (R, 0). Right and up are positive. Choose the positive sign for counterclockwise motion. Velocity is tangent to the circle and acceleration points inward.

```math
\omega=\pm\frac{2\pi}{T},\quad (x,y)=R(\cos\omega t,\sin\omega t)
```

```math
v=R|\omega|,\quad a_\mathrm{c}=v^2/R
```

R is in m, T in s and ω in rad/s. Arrows use separate scales. Playback ends after two revolutions.

[Model and verification](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/ramp-and-circle.md)
