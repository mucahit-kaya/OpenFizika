# Simple pendulum {#simple-pendulum}

The default is 1.00 m and +30° on Earth. Set length from 0.25 to 2.00 m in 0.05 m steps and release angle from −60° to +60° in 1° steps. Gravity is constant on each of the [three bodies](./free-fall.md#model).

## Nonlinear motion {#model}

A point bob on a taut massless string of length L starts at rest at angle a. Measure θ in radians from downward vertical, positive to the right. No damping or drive. Dots denote time derivatives.

The pivot is fixed and the string cannot stretch. Time is in seconds, length L in metres and the magnitude of gravity g in m/s². The desktop displays degrees. The graph shows signed angular velocity ω in rad/s. The arrow shows tangential velocity along the arc.

```math
\ddot\theta=-\frac{g}{L}\sin\theta,\quad \omega=\dot\theta
```

The period T is the time to return to the same extreme after visiting the opposite side. From rest at a nonzero release angle a the first bottom crossing occurs at T/4.

```math
t_1=T/4,\quad\omega_1=-2\sqrt{g/L}\sin(a/2)
```

## Check the first crossing {#check}

At the default settings press **First crossing**. With T ≈ 2.041 s, the clock shows **0.510 s**. The angle passes through zero at **−1.6213 rad/s**. The bob moves left. Starting at −30° reverses the direction without changing T.

![Leftward crossing with negative angular velocity on Earth](/project/simple-pendulum.png)

## Small angles and equilibrium {#limits}

For small oscillations only, replace sin θ by θ. A release at 0° stays at equilibrium and has no measured period.

```math
T\approx 2\pi\sqrt{L/g}
```

At 60° the approximation underestimates T. At 0° release the clock can advance, but there is no crossing and its button is disabled.

English sources · [Simple pendulum](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/simple-pendulum.md) · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#simple-pendulum)
