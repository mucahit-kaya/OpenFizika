# Mass–spring system {#spring}

Does a block stop when it passes through equilibrium?

## Check the first crossing {#check}

Set the mass to 1 kg, spring constant to 10 N/m and amplitude to 0.20 m. Choose **First crossing**. At **0.497 s** the displacement is **0.000 m** and the velocity is **−0.632 m/s**. The block is moving left at its maximum speed.

![The block crosses equilibrium as the velocity graph reaches its first minimum](/project/spring.png)

## Double the amplitude {#change}

Predict how the period changes at 0.40 m. With the same mass and spring, the period stays at **1.987 s**. The peak speed doubles. The spring exerts no force at equilibrium, where the kinetic energy is greatest.

## Model {#model}

The block starts from rest at +A on a horizontal surface. Right is positive. The ideal spring obeys Hooke’s law, with no friction, damping or driving force.

```math
T=2\pi\sqrt{m/k},\quad \omega=2\pi/T
```

```math
x=A\cos(\omega t),\quad v_x=-A\omega\sin(\omega t)
```

Mass m is in kg, stiffness k in N/m, displacement x in m and period T in s. Playback stops after ten periods. The ideal motion would continue.

[Model and verification](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/experiments/flight-and-spring.md)
