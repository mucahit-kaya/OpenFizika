# Teaching simple pendulum

Ask for a prediction aloud or on paper. Choose **Back to experiment**, run
one trial at a time and record the displayed quantities with units. Reopen
the same activity and ask for an explanation before revealing the key.
Use the sliders, arrow keys or step buttons. **Reset** returns to the
current release. **Play** starts the motion.

The model releases a point bob from rest on a taut, massless, inextensible
string with a fixed pivot and uniform gravity. It ignores friction, air
resistance and driving forces. Values come from a nonlinear model. The
browser interpolates [offline samples](../../apps/desktop/src/data/README.md#simple-pendulum).
The scene rescales to fit. Use the scale bar and readings for comparisons.
A full oscillation visits the other extreme and returns to the starting
extreme. **Time** measures elapsed simulation time. **Period** measures one
full oscillation. Changing playback speed affects wall time only.

## String length · beginners

- **Objective and prerequisite.** Learners who can identify a return to
  the starting side and compare times predict which pendulum returns first.
- **Trial.** Keep Earth, +30° and 1×. Change only length, from 0.50 m to
  2.00 m. Start each trial at release. Watch a full return and read Period.
  Reset and repeat if a learner counted a half swing or timed the animation.
- **Key.** The short pendulum returns first, about 1.443 s versus 2.886 s.
  At the same angle the longer pendulum gains angular speed more slowly.
  At fixed amplitude and gravity, period scales with the square root of
  length. Quadrupling length doubles the period. From 0.25 m to 1.00 m
  the same factor of two applies (about 1.020 s to 2.041 s).
- **Accept** a comparison at the same location and angle that explains the
  longer return time using the smaller angular acceleration. A ruler held
  against the screen can give a misleading comparison.

## First crossing · middle school

- **Objective and prerequisite.** Learners familiar with signed quantities
  read two graphs at one time and distinguish position from motion.
- **Trial.** Keep 1.00 m and +30°. Choose **First crossing** on Earth,
  then on the Moon. Read the clock, period and both cursors. Repeat on Mars.
  The action always seeks to the first passage from release, even after
  several cycles. Scroll down for the graphs on narrow screens.

| Location | Period (s) | First crossing (s) | Angular velocity (rad/s) |
| --- | ---: | ---: | ---: |
| Earth | 2.041 | 0.510 | −1.6213 |
| Moon | 5.022 | 1.256 | −0.6588 |
| Mars | 3.319 | 0.830 | −0.9970 |

- **Key.** A positive angle lies to the right of the downward vertical.
  From +30° the bob moves left at the first crossing. Angle passes through
  zero at maximum angular speed. At either extreme angular velocity is zero.
  The arrow follows tangential motion. The signed angular velocity graph
  gives the rate of change of angle in radians per second. Convert the
  angle plot's degrees to radians before comparing its slope numerically.
- **Accept** a signed observation at fixed length and angle and a comparison
  linking weaker gravity to smaller restoring acceleration and later passage.
  Mars falls between Earth and the Moon. Compute the quarter period from
  unrounded values before formatting.

## Release angle · high school

- **Objective and prerequisite.** Learners who know how to read a time
  axis and interpret a small-angle approximation test its limits.
- **Trial.** Keep Earth and 1.00 m. Compare +10° and +60°. Read Period and
  the time spacing of successive same-side peaks on the angle plot. The
  plots rescale. Solid curves show elapsed motion and dashes show predictions.
- **Key.** The period increases from about 2.010 s to 2.153 s.
  With angle θ in radians, the restoring acceleration is −(g/L) sin θ.
  The small-angle estimate T ≈ 2π√(L/g) replaces sin θ with θ. At larger
  deflections the restoring term grows more slowly. Here T is the period,
  L the length and g the magnitude of gravitational acceleration.
- **Transfer.** At −60° the period is unchanged and the first passage is
  rightward (+3.1321 rad/s). Release at 0° and press Play. The clock advances
  but both plots stay at zero, no period is measured and First crossing is
  disabled. Use **Restore angle** to recover −60°.
- **Accept** a comparison at fixed length and gravity that explains why
  amplitude matters and distinguishes rest at zero from passing through zero.

## Terminology and assessment

**Period** (*Periyot*, *Periodendauer*) is distinct from **Time** (*Zaman*,
*Zeit*). **First crossing** (*İlk alt geçiş*, *Erster Nulldurchgang*) is
the first passage through the lowest point. **Angular velocity** (*Açısal hız*,
*Winkelgeschwindigkeit*) has a sign. Angular speed is its magnitude.

Accept equivalent wording. A complete answer compares outcomes, names the
controlled inputs and explains a physical cause. For a partial answer, ask
which input stayed fixed or what caused the difference. For a guess, ask
for a reading or a graph feature and repeat with just one input changed.

The [experiment contract](../experiments/simple-pendulum.md) gives the
control limits, reference derivation and numerical tolerances. The plots
cover a moving 20 s interval. Crossing its edge does not end an oscillation.
