# Earth free fall

`earth-40m.csv` contains model samples, not observations. A one-off Python
standard-library calculation used a release from rest at 40 m, no drag,
upward positive and g = 9.81 m/s². For T = √(80/g), each row stores time t,
height 40 − gt²/2 and signed velocity −gt in SI units. At T, height is exactly
zero and velocity retains its incident value.

Times are the sorted union of i/100 s (integers i ≥ 0, i/100 < T), T/2 and T.
The 288 rows use round-trip precision. Only the browser preview loads this
file. Desktop playback uses C++ directly, including between rows.

## Browser preview

For release height H in metres and gravity g in m/s², let r = H / 40 and
k = √(r × 9.81 / g). Map each original row (t, h, v) to (kt, rh, rv/k).
This works because the drop starts at rest under uniform gravity without
drag. Changing these assumptions would require a new model.

Keep the release, halfway and final samples. The last scaled time ends the
preview. Interpolate linearly between adjacent samples. The original maximum
interval is 0.01 s, so the height error is bounded by r × 9.81 × 0.01² / 8 m,
below 0.00016 m across the controls. This bound applies only to the preview.
Use independent analytical references for scientific checks.

## Display

The downward arrow ends level with the ball's centre. Its length represents
speed at 26% of the ruler span per 28 m/s across all locations. The ruler
spans zero to the selected height. Trail dots mark 0.25 s intervals of
simulation time at every playback rate, interpolated after scaling in the preview.

Run the fixture consistency check from the repository root.

```sh
.venv/bin/python .agents/skills/openfizika-physics-validation/scripts/check_drop.py apps/desktop/src/data/earth-40m.csv --height 40 --gravity 9.81
```
