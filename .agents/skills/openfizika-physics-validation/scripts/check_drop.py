"""Compare SI samples from an ideal drop with an independent analytical oracle."""
import argparse
import csv
import math

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("trajectory")
parser.add_argument("--height", type=float, required=True)
parser.add_argument("--gravity", type=float, required=True)
args = parser.parse_args()
h, g = args.height, args.gravity
if not all(math.isfinite(x) and x > 0 for x in (h, g)):
    parser.error("Expected positive finite H and g")
end = math.sqrt(2 * h / g)
if not math.isfinite(end) or end <= 0:
    parser.error("Flight time outside supported range")
last = -1
count = 0
has_interior = False
worst = (0, "none", 0, 0)
with open(args.trajectory, newline="", encoding="utf-8-sig") as file:
    rows = csv.reader(file)
    if next(rows, []) != ["time_s", "height_m", "velocity_m_s"]:
        parser.error("Invalid CSV header")
    for count, row in enumerate(rows, 1):
        try:
            t, height, velocity = map(float, row)
        except ValueError:
            parser.error(f"Invalid sample {count}")
        if not all(map(math.isfinite, (t, height, velocity))):
            parser.error(f"Nonfinite sample {count}")
        if (count == 1 and t != 0) or t <= last or t > end * (1 + 1e-9):
            parser.error(f"Invalid time at sample {count}")
        if 0 < t < end and not math.isclose(t, end, rel_tol=1e-9):
            has_interior = True
        last = t
        for label, obs, ref in (("height_m", height, max(0, h-g*t*t/2)),
                                ("velocity_m_s", velocity, -g*t)):
            error = abs(obs-ref)
            worst = max(worst, (error/(1e-8 + 1e-9*abs(ref)), label, t, error))
if count < 3 or not has_interior or not math.isclose(last, end, rel_tol=1e-9):
    parser.error("Need release, interior and impact samples")
print(f"{count} rows. Largest tolerance ratio {worst[0]:.6g}, {worst[1]} at {worst[2]} s, absolute error {worst[3]:.6g}")
raise SystemExit(int(worst[0] > 1))
