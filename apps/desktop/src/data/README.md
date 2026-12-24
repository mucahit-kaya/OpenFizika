# Earth free fall

`earth-40m.csv` contains model samples, not observations. A one-off Python
standard-library calculation used a release from rest at 40 m, no drag,
upward positive and g = 9.81 m/s². For T = √(80/g), each row stores time t,
height 40 − gt²/2 and signed velocity −gt in SI units. At T, height is exactly
zero and velocity retains its incident value.

Times are the sorted union of i/100 s (integers i ≥ 0, i/100 < T), T/2 and T.
The 288 rows use round-trip precision. Only the browser preview loads this
file. It linearly interpolates height and signed velocity at the requested
time and stops at T. The largest interval is 0.01 s. Interpolated heights
are approximate. Desktop playback uses C++ directly, including between rows.

The downward arrow ends level with the ball's centre. Its length represents
speed, reaching 26% of the height scale at impact. Trail dots mark 0.25 s
intervals of simulation time at every playback rate.

Run the fixture consistency check from the repository root.

```sh
.venv/bin/python .agents/skills/openfizika-physics-validation/scripts/check_drop.py apps/desktop/src/data/earth-40m.csv --height 40 --gravity 9.81
```
