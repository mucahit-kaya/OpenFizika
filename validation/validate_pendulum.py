"""Compare the compiled pendulum with the independent energy integral."""

import argparse
import csv
import subprocess
import sys
from dataclasses import replace
from io import StringIO
from math import isfinite, pi, radians, sin, sqrt
from pathlib import Path

if __package__:
    from . import pendulum_reference as reference
else:
    import pendulum_reference as reference


# Absolute budget, relative budget and unit. Time stamps must round-trip exactly.
BUDGETS = {
    "period": (1e-10, 1e-10, "s"),
    "angle": (1e-8, 1e-9, "rad"),
    "angular velocity": (1e-7, 1e-9, "rad/s"),
    "specific energy": (1e-9, 1e-9, "J/kg"),
    "normalized angle": (1e-7, 0, "1"),
    "normalized velocity": (1e-7, 0, "1"),
}
SHORT = (0.25, 9.81, pi / 3)
LONG = (2.0, 1.62, -pi / 3)
CASES = (
    *((1.0, g, pi / 6) for g in reference.GRAVITY.values()),
    SHORT, LONG, (0.25, 9.81, pi / 6), (0.317, 3.71, radians(37)),
    (1.0, 9.81, 1e-8), (1.0, 9.81, -1e-8), (1.0, 9.81, 0.0),
)


def probe_output(probe, parameters, times=None):
    command = [str(probe)] + (["--period"] if times is None else [])
    data = " ".join(map(str, (*parameters, *(times or ())))) + "\n"
    result = subprocess.run(command, input=data, capture_output=True, text=True, timeout=15)
    if result.returncode:
        raise ValueError(f"Probe exited with {result.returncode}: {result.stderr.strip()}")
    return result.stdout


def read_samples(output):
    rows = csv.reader(StringIO(output), strict=True)
    if next(rows, None) != ["time_s", "angle_rad", "angular_velocity_rad_s"]:
        raise ValueError("Invalid sample header")
    samples = []
    for row in rows:
        if len(row) != 3:
            raise ValueError("Expected three fields")
        values = tuple(map(float, row))
        if not all(map(isfinite, values)):
            raise ValueError("Nonfinite sample")
        samples.append(reference.Landmark(*values))
    return samples


def measure(worst, name, actual, expected, parameters, time_s):
    absolute, relative, unit = BUDGETS[name]
    error = abs(actual - expected)
    ratio = error / (absolute + relative * abs(expected))
    if not isfinite(ratio) or ratio > 1:
        raise ValueError(f"{name} mismatch at {parameters}, t={time_s}: "
                         f"{actual} vs {expected} {unit}, {ratio:.6g} budgets")
    if name not in worst or error > worst[name][0]:
        worst[name] = (error, ratio, parameters, time_s)


def check_period(worst, parameters, actual, expected):
    if actual is None or expected is None:
        if actual != expected:
            raise ValueError("Unexpected period presence")
        return
    measure(worst, "period", actual, expected, parameters, expected)


def energy(length, gravity, angle, velocity):
    return (length * velocity) ** 2 / 2 + 2 * gravity * length * sin(angle / 2) ** 2


def check_samples(worst, parameters, expected, samples):
    if len(samples) != len(expected):
        raise ValueError("Wrong sample count")
    length, gravity, release = parameters
    initial = energy(length, gravity, release, 0)
    for row, target in zip(samples, expected, strict=True):
        t = target.time_s
        if row.time_s != t:
            raise ValueError(f"Wrong timestamp {row.time_s} vs {t} s")
        angle, velocity = row.angle_rad, row.angular_velocity_rad_s
        if release == 0 and (angle != 0 or velocity != 0):
            raise ValueError("Equilibrium moved")
        measure(worst, "angle", angle, target.angle_rad, parameters, t)
        measure(worst, "angular velocity", velocity, target.angular_velocity_rad_s, parameters, t)
        measure(worst, "specific energy", energy(length, gravity, angle, velocity),
                initial, parameters, t)
        if 0 < abs(release) <= 1e-8:
            scale = sqrt(gravity / length) * release
            measure(worst, "normalized angle", angle / release, target.angle_rad / release,
                    parameters, t)
            measure(worst, "normalized velocity", velocity / scale,
                    target.angular_velocity_rad_s / scale, parameters, t)


def query_times(period):
    times = [0.0, 0.013, 0.1, 0.79, 1.321, 19.999, 20.0, 20.001]
    if period is not None:
        times.extend([0.13 * period, 0.37 * period])
        for quarter in (0.25, 0.5, 0.75, 1.0):
            times.extend((quarter + offset) * period for offset in (-1e-7, 0, 1e-7))
        times.append(100 * period)
    return times + [0.1, 0.0, 0.1]


def long_run(probe, parameters, period, native_period):
    # Every observation time comes from the quadrature period, including the
    # two sides of the first bottom crossing of the last cycle.
    times = [(cycle + phase) * period for cycle in range(100)
             for phase in (0, 0.13, 0.25 - 1e-7, 0.25, 0.25 + 1e-7, 0.37, 0.75)]
    times.append(100 * period)
    samples = read_samples(probe_output(probe, parameters, times))
    worst = {}
    check_samples(worst, parameters, [reference.sample(*parameters, t) for t in times], samples)
    length, gravity, release = parameters
    for cycle in range(100):
        before, crossing, after = samples[cycle * 7 + 2:cycle * 7 + 5]
        if (before.angle_rad * release <= 0 or after.angle_rad * release >= 0
                or crossing.angular_velocity_rad_s * release >= 0):
            raise ValueError(f"Incorrect crossing in cycle {cycle + 1}")
    final = samples[-1]
    drift = abs(energy(length, gravity, final.angle_rad, final.angular_velocity_rad_s)
                - energy(length, gravity, release, 0))
    print(f"100 cycles {parameters}: angle {worst['angle'][0]:.6g} rad, "
          f"velocity {worst['angular velocity'][0]:.6g} rad/s, "
          f"energy max/final {worst['specific energy'][0]:.6g}/{drift:.6g} J/kg")
    print("cycles  timing_error_s  cycle_phase_error_rad")
    for n in (0, 1, 10, 25, 50, 75, 100):
        delay = n * (native_period - period)
        phase_error = -2 * pi * delay / native_period
        print(f"{n:6}  {delay:14.7e}  {phase_error:20.7e}")
        if abs(phase_error) > 1e-6:
            raise ValueError("Excessive accumulated cycle phase error")
    return worst, len(samples)


def negative_controls(parameters, expected, samples, period, native_period):
    """Corrupt copies of real rows, leaving the measured output untouched."""
    reversed_rows = samples.copy()
    reversed_rows[2] = replace(samples[2], angular_velocity_rad_s=-samples[2].angular_velocity_rad_s)
    shifted = samples.copy()
    shifted[2] = replace(samples[2], time_s=samples[2].time_s + 0.001)
    for reason, rows, duration in (
        ("angular velocity", reversed_rows, native_period),
        ("Wrong sample count", samples[:2] + samples[3:], native_period),
        ("Wrong timestamp", shifted, native_period),
        ("period mismatch", samples, native_period + 0.01),
    ):
        try:
            check_period({}, parameters, duration, period)
            check_samples({}, parameters, expected, rows)
        except ValueError as error:
            if not str(error).startswith(reason):
                raise
            print(f"Rejected negative control: {reason}")
        else:
            raise ValueError(f"Undetected negative control: {reason}")


def check_invalid_requests(probe):
    for option, data in (
        ([], ""), ([], "1 9.81 0.5"), ([], "1 9.81 0.5 -1"),
        ([], "1 9.81 0.5 0 1e"), ([], "1 9.81 0.5 0 trailing"),
        ([], "1 nan 0 0"), ([], "1 9.81 0 inf"), (["--period"], "1 9.81 0.5 1"),
    ):
        result = subprocess.run([str(probe), *option], input=data, capture_output=True,
                                text=True, timeout=5)
        if result.returncode <= 0 or not result.stderr.startswith("pendulum_probe:"):
            raise ValueError(f"Expected a diagnostic for {option}, input {data!r}")


def validate(probe):
    check_invalid_requests(probe)
    worst = {}
    count = 0
    for parameters in CASES:
        period = reference.period(*parameters)
        output = probe_output(probe, parameters).strip()
        native = None if output == "none" else float(output)
        check_period(worst, parameters, native, period)
        print(f"L, g, release = {parameters}, period C++ / Python = {native} / {period} s")
        times = query_times(period)
        expected = [reference.sample(*parameters, t) for t in times]
        samples = read_samples(probe_output(probe, parameters, times))
        check_samples(worst, parameters, expected, samples)
        count += len(samples)
        if period is not None:
            rows = {s.time_s: s for s in samples}
            if (rows[period / 4].angular_velocity_rad_s * parameters[2] >= 0
                    or rows[0.75 * period].angular_velocity_rad_s * parameters[2] <= 0):
                raise ValueError("Wrong bottom crossing direction")
        if parameters == CASES[0]:
            negative_controls(parameters, expected, samples, period, native)
        if parameters in (SHORT, LONG):
            drift, size = long_run(probe, parameters, period, native)
            count += size
            for key, entry in drift.items():
                if entry[0] > worst[key][0]:
                    worst[key] = entry

    print(f"Passed {len(CASES)} cases and {count} samples with exact timestamps")
    for name, (error, ratio, parameters, time_s) in worst.items():
        print(f"Max {name} error {error:.8g} {BUDGETS[name][2]} at {parameters}, "
              f"t={time_s:.12g} s, budget fraction {ratio:.6g}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("probe", type=Path)
    try:
        validate(parser.parse_args().probe.resolve())
    except (OSError, ValueError, ArithmeticError, subprocess.TimeoutExpired, csv.Error) as error:
        sys.exit(f"Pendulum validation failed: {error}")
