---
title: "Simple pendulum · High school"
description: "How does a larger release angle affect the period?"
experiment: "simple-pendulum"
level: "high-school"
choices: ["It decreases", "It stays constant", "It increases"]
correct: 2
---

<div class="workshop">

<section class="plan">

## How does a larger release angle affect the period?

At small angles, length and gravity let us estimate the period. Test that approximation at a larger angle.

<Prediction />

## Try it

On Earth keep the string at 1 m. Compare periods at +10° and +60°. Watch for a full return to the start.

</section>

<Lab />

<section class="reading">

## Observe and explain

Read the time between peaks on the same side. How do you compare the gaps in seconds when the axes rescale?

<details>
<summary>Show explanation</summary>

L is string length and g is gravitational acceleration in magnitude. The small-angle estimate gives 2.006 s. The nonlinear period rises from 2.010 s to 2.153 s. The approximation sin θ ≈ θ becomes less accurate at larger angles. Use radians.

Release from rest without friction. For small deflections the restoring angular acceleration is nearly proportional to the angle. At larger deflections the sine grows more slowly.

```math
\ddot\theta=-\frac{g}{L}\sin\theta
```

```math
T_0\approx 2\pi\sqrt{L/g}
```

</details>

## Try another case

Switch to −60°. What happens to the period and first crossing direction?

</section>

</div>
