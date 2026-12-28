"""Independent SI oracle, compact offline tables and differential check."""
import argparse
import itertools
import json
import math
from pathlib import Path
import subprocess

TABLE = Path(__file__).resolve().parents[1] / "apps/desktop/src/data/motion.json"
GRAVITY = {"earth": 9.81, "moon": 1.62, "mars": 3.71}
N = 512
SPRING_CYCLES = 10
TRACE_CYCLES = 2


def cases():
    for u, angle, place in itertools.product(range(5, 31, 5), range(15, 76, 5), GRAVITY):
        g = GRAVITY[place]
        vx = u * math.cos(math.radians(angle))
        vy = math.sqrt(u*u - vx*vx)
        yield "projectile", f"{u}-{angle}-{place}", (u, angle, g), (
            2*vy/g, u*u*math.sin(math.radians(2*angle))/g, vy*vy/(2*g), vx, vy)
    for grams, k, cm in itertools.product(range(500, 3001, 500), range(5, 41, 5), range(5, 41, 5)):
        m, a = grams/1000, cm/100
        yield "spring", f"{grams}-{k}-{cm}", (m, k, a), (
            SPRING_CYCLES*math.tau*math.sqrt(m/k), a, 0, a*math.sqrt(k/m), 0)


def reference(kind, params, scale, time):
    end = scale[0]
    t = min(time, end)
    a, b, c = params
    if kind == "projectile":
        u, v = scale[-2:]
        return t, end, u*t, t*(v - c*t/2), u, v - c*t
    w = math.sqrt(b/a)
    return t, end, c*math.cos(w*t), 0, -c*w*math.sin(w*t), 0


def rounded(values):
    return [round(x, 10) for x in values]


def tables():
    # Normalized columns x, y, vx, vy. No trigonometry in the preview.
    data = {kind: {"trace": [], "scales": {}} for kind in ("projectile", "spring")}
    for i in range(N+1):
        p = i/N
        data["projectile"]["trace"].append(rounded([p, 4*p*(1-p), 1, 1-2*p]))
        phase = TRACE_CYCLES*math.tau*p
        data["spring"]["trace"].append(rounded([math.cos(phase), 0, -math.sin(phase), 0]))
    for kind, key, params, scale in cases():
        if kind == "spring":
            # Store only the duration of the reusable two-cycle trace.
            m, k, _ = params
            scale = (TRACE_CYCLES*math.tau*math.sqrt(m/k), *scale[1:])
        data[kind]["scales"][key] = rounded(scale)
    return data


def check(actual, expected, tolerance=1e-10):
    for value, target in zip(actual, expected, strict=True):
        if not math.isclose(value, target, rel_tol=1e-12, abs_tol=tolerance):
            raise ValueError(f"{value} != {target}")


def validate(probe):
    lines, expected = [], []
    for kind, key, params, scale in cases():
        fractions = (0, .031, .125, .247, .25, .5, .739, .875, .99999, 1, 1.1)
        if kind == "spring":
            fractions += (.025, .2, .225, .925, .975)
        for fraction in fractions:
            t = fraction*scale[0]
            lines.append(" ".join(map(str, (kind[0], *params, t))))
            expected.append((key, reference(kind, params, scale, t)))
    output = subprocess.run([probe], input="\n".join(lines)+"\n", capture_output=True,
                            text=True, check=True).stdout.splitlines()
    for line, (key, values) in zip(output, expected, strict=True):
        try:
            check(map(float, line.split()), values)
        except ValueError as exc:
            raise ValueError(f"{key}: {exc}") from exc
    return len(expected)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("probe", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    count = validate(args.probe)
    data = tables()
    if args.write:
        TABLE.write_text(json.dumps(data, separators=(",", ":"))+"\n", encoding="utf-8")
    if json.loads(TABLE.read_text(encoding="utf-8")) != data:
        raise ValueError("Stale motion preview")
    print(f"Motion: {count} native states and offline tables PASS")
