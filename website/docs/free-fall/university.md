---
title: "Free fall · University"
description: "Does gravity affect the remaining height at half time?"
experiment: "free-fall"
level: "university"
choices: ["Yes", "No"]
correct: 1
---

<div class="workshop">

<section class="plan">

## Does gravity affect the remaining height at half time?

Take upward as positive, acceleration as −g, initial velocity as zero and initial height as H. Normalize time by the total fall time.

<Prediction />

## Try it

At 40 m repeat the halfway reading on all three worlds. Compare remaining heights, times and speeds.

</section>

<Lab />

<section class="reading">

## Observe and explain

Divide each time axis by its own fall time. Should you compare heights at the same second or the same fraction of the fall?

<details>
<summary>Show explanation</summary>

τ is the fraction of total fall time. At τ = 1/2 we get h/H = 3/4. The normalized position curves coincide even though time and speed depend on g. This assumes constant g and release from rest.

Integrate acceleration twice. The conditions v(0) = 0 and h(0) = H fix the constants. At h(T) = 0 we have gT² = 2H. Substitute t = τT in the position equation. Air resistance can break the scaling.

```math
v=-gt,\qquad h=H-\tfrac12 gt^2
```

```math
\tau=t/T,\qquad h/H=1-\tau^2
```

</details>

## Try another case

Predict the fraction remaining at τ = 1/4. What term would appear for a nonzero initial velocity?

</section>

</div>
