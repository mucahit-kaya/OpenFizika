---
title: "Simple pendulum · University"
description: "Does the sign of the initial angle affect the period?"
experiment: "simple-pendulum"
level: "university"
choices: ["Yes", "No"]
correct: 1
---

<div class="workshop">

<section class="plan">

## Does the sign of the initial angle affect the period?

Consider a point mass on a massless inextensible string with a fixed pivot. Ignore damping and driving. Measure positive angles to the right of the downward vertical.

<Prediction />

## Try it

Compare +60° and −60° at 1 m on Earth. Record the period and angular velocity at the first crossing.

</section>

<Lab />

<section class="reading">

## Observe and explain

Compare the two angular velocity curves. Can energy alone tell you the direction of motion?

<details>
<summary>Show explanation</summary>

Use radians for θ. Sine is odd, so reversing the release angle mirrors the motion. Both periods are about 2.153 s. First-crossing angular velocities are −3.1321 and +3.1321 rad/s respectively.

Divide tangential acceleration by L. Multiply the equation of motion by ω = dθ/dt and integrate from rest at angle a. Energy gives only the magnitude. Initial acceleration sets the first crossing direction. Damping invalidates this energy equality.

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

## Try another case

Set a = 0. Why is there no measurable period or first crossing even as the clock advances?

</section>

</div>
