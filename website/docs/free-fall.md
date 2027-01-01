# Free fall {#free-fall}

A point mass falls from rest under uniform gravity. Ignore air resistance. The desktop accepts heights of 1–50 m in 1 m steps, starting at 40 m on Earth.

## Height and velocity {#model}

Time t is in seconds, length in metres. Use g = 9.81 on Earth, 1.62 on the Moon or 3.71 on Mars, in m/s².

Release from height H with zero initial velocity. Up is positive. Until first contact at T, h is the height remaining and d the distance fallen.

```math
h=H-\tfrac12gt^2,\quad d=H-h
```

```math
v_y=-gt,\quad T=\sqrt{2H/g}
```

Signed vertical velocity is in m/s. Its magnitude is speed. The final value describes the instant just before impact.

In a single drop, the clock stops at first contact. The model preserves the incoming velocity and does not simulate a bounce. Only advancing to contact signals a landing. Seeking to the end is silent.

## Check the halfway point {#check}

What remains after half the fall time? On Earth, select 40 m and press **Halfway**. At t = T/2 the distance fallen is H/4 = 10 m. The height is **30.00 m** at about **1.428 s**. The second half covers more distance because speed increases.

Vertical velocity is **−14.01 m/s**. Speed is **14.01 m/s**.

![Earth drop at half time with both graph cursors aligned at 1.428 s](/project/free-fall.png)

## Compare two locations {#compare}

When the ball on Earth lands, how high is the other ball? Choose **Compare → Earth – Moon**, set 40 m and select **First contact**. At **2.856 s**, the Earth reading is zero and the Moon reading is **33.39 m**.

![At first contact on Earth the Moon ball is still 33.39 m above the ground](/project/comparison.png)

Both balls start together. Keep playing until the second ball lands at **7.027 s**. Each curve ends at its own contact. The speed shown after landing is the speed just before contact. The model does not simulate a bounce.

Try Earth and Mars, then Mars and the Moon. Hold the height fixed. For the faster fall with gravity g₁ and the slower one with g₂, the remaining height at first contact is H(1 − g₂/g₁).

English sources · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/core/README.md#free-fall-from-rest) · [Free fall](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/docs/education/free-fall.md) · [Comparison](https://github.com/mucahit-kaya/OpenFizika/blob/b09a43f48d06fd14da5a0882cb030ca941a6e48b/apps/desktop/src/data/README.md#two-location-comparison)
