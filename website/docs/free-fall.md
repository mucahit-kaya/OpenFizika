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

The clock stops at first contact. The model preserves the incoming velocity and does not simulate a bounce. Only advancing to contact signals a landing. Seeking to the end is silent.

## Check the halfway point {#check}

What remains after half the fall time? On Earth, select 40 m and press **Halfway**. At t = T/2 the distance fallen is H/4 = 10 m. The height is **30.00 m** at about **1.428 s**. The second half covers more distance because speed increases.

Vertical velocity is **−14.01 m/s**. Speed is **14.01 m/s**.

![Earth drop at half time with both graph cursors aligned at 1.428 s](/project/free-fall.png)

English sources · [C++20](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/core/README.md#free-fall-from-rest) · [Free fall](https://github.com/mucahit-kaya/OpenFizika/blob/2e26154f7298d479fa54ef37e2261372f3a13925/docs/education/free-fall.md)
