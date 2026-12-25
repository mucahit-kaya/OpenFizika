"""Generate or verify the browser's positive quarter cycles using the native probe."""

import argparse
import json
from math import isclose, radians, sin, sqrt
from pathlib import Path

import pendulum_reference as reference
from validate_pendulum import probe_output, read_samples

TARGET = Path(__file__).resolve().parents[1] / "apps/desktop/src/data/pendulum.json"


def quarter(probe, degrees):
    params = (1, 9.81, radians(degrees))
    period = float(probe_output(probe, params))
    if not isclose(period, reference.period(*params), abs_tol=1e-10, rel_tol=1e-10):
        raise ValueError(f"Bad period at {degrees} degrees")
    times = [period * i / 512 for i in range(129)]
    samples = read_samples(probe_output(probe, params, times))
    if [row.time_s for row in samples] != times:
        raise ValueError("Quarter grid mismatch")
    peak = 2 * sqrt(9.81) * sin(params[2] / 2)
    for i, row in enumerate(samples):
        if i and not (row.angle_rad < samples[i-1].angle_rad
                      and row.angular_velocity_rad_s < samples[i-1].angular_velocity_rad_s):
            raise ValueError("Wrong direction")
        if i % 32 == 0:
            expected = reference.sample(*params, row.time_s)
            if (abs(row.angle_rad - expected.angle_rad) > 1e-8
                    or abs(row.angular_velocity_rad_s - expected.angular_velocity_rad_s) > 1e-7):
                raise ValueError("Reference mismatch")
    if abs(samples[-1].angular_velocity_rad_s + peak) > 1e-7:
        raise ValueError("Wrong crossing")
    return {"period_s": period, "samples": [[row.angle_rad, row.angular_velocity_rad_s] for row in samples]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("probe", type=Path)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    rows = [json.dumps(quarter(args.probe, i), separators=(",", ":"), allow_nan=False)
            for i in range(1, 61)]
    data = "[\n" + ",\n".join(rows) + "\n]\n"
    if args.check:
        if TARGET.read_bytes() != data.encode():
            raise SystemExit("Preview differs from the native probe")
    else:
        TARGET.write_bytes(data.encode())
    print("60 amplitudes, 7740 samples at 1 m and 9.81 m/s²")


if __name__ == "__main__":
    main()
