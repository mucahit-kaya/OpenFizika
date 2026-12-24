# Independent physics validation acceptance criteria

## Comparison contract

Use |actual − reference| ≤ atol + rtol × |reference|. Give atol in the quantity's units. Near zero, absolute error matters. Reject NaN and infinity before comparisons. For a dissipative model compare the change in mechanical energy against work by dissipative forces. At zero initial energy, normalise by a nonzero characteristic scale or use absolute units.

## Free fall from rest

Assume positive height upwards, g > 0, point mass, zero drag. With release height H, impact time T = √(2H/g). During flight h = H − gt²/2 and signed v = −gt. An independent speed check uses v² = 2g(H − h). End on the pre-impact state. For zero gravity and zero initial velocity, height stays constant and there is no finite impact for H > 0. A separate test must cover this case.

Run python3 scripts/check_drop.py trajectory.csv --height 40 --gravity 9.81 from this skill directory. Columns must be time_s,height_m,velocity_m_s. Supply full precision samples at release, within flight and at impact in strict time order. The checker uses 1e-8 absolute SI tolerance and 1e-9 relative tolerance for analytic double-precision fixtures. It checks samples only. It cannot certify interpolation, numerical event detection or the UI.
