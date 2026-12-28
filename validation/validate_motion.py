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
SPRING_STEPS = 256


def cases():
    for u, angle, place in itertools.product(range(5, 31, 5), range(15, 76, 5), GRAVITY):
        g = GRAVITY[place]
        vx = u * math.cos(math.radians(angle))
        vy = math.sqrt(u*u - vx*vx)
        yield "projectile", f"{u}-{angle}-{place}", (u, angle, g), (
            2*vy/g, u*u*math.sin(math.radians(2*angle))/g, vy*vy/(2*g), vx, vy, g)
    for grams, k, cm in itertools.product(range(500, 3001, 500), range(5, 41, 5), range(5, 41, 5)):
        m, a = grams/1000, cm/100
        yield "spring", f"{grams}-{k}-{cm}", (m, k, a), (
            SPRING_CYCLES*math.tau*math.sqrt(m/k), a, 0, a*math.sqrt(k/m), 0, a*k/m)
    for length, angle, k in itertools.product(range(2, 13), range(0, 61, 5), range(7)):
        # Use the gravitational work minus friction work at the finish.
        alpha, mu = math.radians(angle), k/10
        work = 9.81*length*math.cos(alpha)*(math.tan(alpha) - mu)
        speed = math.sqrt(2*max(0, work))
        end = 2*length/speed if speed else 4
        yield "ramp", f"{length}-{angle}-{k}", (length, angle, mu), (
            end, length if speed else 0, 0, speed, 0, speed/end)
    for cm, ms, sign in itertools.product(range(50, 301, 50), range(1000, 6001, 500), (1, -1)):
        radius, period = cm/100, ms/1000
        speed = math.tau*radius/period
        rev = int(sign < 0)
        yield "circle", f"{cm}-{ms}-{rev}", (radius, period, rev), (
            2*period, radius, sign*radius, speed, sign*speed, speed**2/radius)


def reference(kind, params, scale, time):
    end = scale[0]
    t = min(time, end)
    a, b, c = params
    if kind == "projectile":
        u, v = scale[3:5]
        return t, end, u*t, t*(v - c*t/2), u, v - c*t, c
    if kind == "ramp":
        ratio = t/end
        return t, end, scale[1]*ratio**2, 0, scale[3]*ratio, 0, scale[5]
    if kind == "circle":
        phase = math.tau*(t/b % 1)
        sine, cosine = math.sin(phase), math.cos(phase)
        return t, end, a*cosine, scale[2]*sine, -scale[3]*sine, scale[4]*cosine, scale[5]
    w = math.sqrt(b/a)
    return t, end, c*math.cos(w*t), 0, -c*w*math.sin(w*t), 0, abs(c*b/a*math.cos(w*t))


def rounded(values):
    return [round(x, 10) for x in values]


def tables():
    # Normalized columns x, y, vx, vy and acceleration magnitude. No trigonometry in the preview.
    data = {kind: {"trace": [], "scales": {}} for kind in ("projectile", "spring", "ramp", "circle")}
    for i in range(SPRING_CYCLES*SPRING_STEPS+1):
        phase = math.tau*(i % SPRING_STEPS)/SPRING_STEPS
        c, s = math.cos(phase), math.sin(phase)
        data["spring"]["trace"].append(rounded([c, 0, -s, 0, abs(c)]))
    for i in range(N+1):
        p = i/N
        data["projectile"]["trace"].append(rounded([p, 4*p*(1-p), 1, 1-2*p, 1]))
        c, s = math.cos(2*math.tau*p), math.sin(2*math.tau*p)
        data["ramp"]["trace"].append(rounded([p*p, 0, p, 0, 1]))
        data["circle"]["trace"].append(rounded([c, s, -s, c, 1]))
    for kind, key, _, scale in cases():
        data[kind]["scales"][key] = rounded(scale)
    return data


def check(actual, expected, tolerance=1e-10):
    for value, target in zip(actual, expected, strict=True):
        if not math.isclose(value, target, rel_tol=1e-12, abs_tol=tolerance):
            raise ValueError(f"{value} != {target}")


def validate(probe):
    lines, expected = [], []
    for kind, key, params, scale in cases():
        times = (0, .031, .125, .247, .25, .5, .739, .875, .99999, 1, 1.1)
        if kind == "spring":
            times += (.025, .199, .2, .225, .925, .975)
        for fraction in times:
            t = fraction*scale[0]
            lines.append(" ".join(map(str, (kind[0], *params, t))))
            expected.append((key, reference(kind, params, scale, t)))
    output = subprocess.run([probe], input="\n".join(lines)+"\n", capture_output=True,
                            text=True, check=True).stdout.splitlines()
    worst = (0, "")
    fields = ("time_s", "duration_s", "x_m", "y_m", "vx_m_s", "vy_m_s", "acceleration_m_s2")
    for line, (key, values) in zip(output, expected, strict=True):
        try:
            actual = list(map(float, line.split()))
            check(actual, values)
            for name, result, ref in zip(fields, actual, values, strict=True):
                score = abs(result-ref)/(1e-10 + 1e-12*abs(ref))
                if score > worst[0]:
                    worst = score, f"{key} t={values[0]:.10g} s {name} error={abs(result-ref):.3g}"
        except ValueError as exc:
            raise ValueError(f"{key}: {exc}") from exc
    print(f"Worst budget fraction {worst[0]:.4g} at {worst[1]}")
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
    stored = json.loads(TABLE.read_text(encoding="utf-8"))
    if stored != data:
        raise ValueError("Stale motion preview")
    print(f"Motion: {count} native states and offline tables PASS")
