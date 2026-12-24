"""Validate native free fall analytically and optionally against the desktop CSV."""

import argparse
import csv
import io
import math
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CHECKER = ROOT / ".agents/skills/openfizika-physics-validation/scripts/check_drop.py"
HEADER = ["time_s", "height_m", "velocity_m_s"]
UNITS = ["s", "m", "m/s"]


def time_grid(h, g):
    end = math.sqrt(2 * h / g)
    times = {i / 100 for i in range(math.ceil(end * 100)) if i / 100 < end}
    return sorted(times | {end / 2, end})


def read_samples(stream, source):
    reader = csv.reader(stream, strict=True)
    if next(reader, None) != HEADER:
        raise SystemExit(f"{source}: expected header {','.join(HEADER)}")
    samples = []
    for line, row in enumerate(reader, 2):
        try:
            t, height, velocity = map(float, row)
        except ValueError:
            raise SystemExit(f"{source} line {line}: expected three numbers") from None
        if not all(map(math.isfinite, (t, height, velocity))):
            raise SystemExit(f"{source} line {line}: nonfinite sample")
        if (not samples and t != 0) or (samples and t <= samples[-1][0]):
            raise SystemExit(f"{source} line {line}: times must increase strictly from zero")
        samples.append((t, height, velocity))
    return samples


def run_probe(probe, h, g, times):
    result = subprocess.run(
        [str(probe.resolve())],
        input=" ".join(map(str, [h, g, *times])),
        capture_output=True, text=True, timeout=15, check=True,
    )
    samples = read_samples(io.StringIO(result.stdout), "drop_probe")
    if len(samples) != len(times):
        raise SystemExit(f"drop_probe: expected {len(times)} samples, got {len(samples)}")
    return samples


def difference(actual, expected, column, t, source):
    atol, rtol = (1e-12, 1e-12) if column == 0 else (1e-8, 1e-9)
    error = abs(actual - expected)
    limit = atol + rtol * abs(expected)
    if error > limit:
        raise SystemExit(f"{source}: {HEADER[column]} at {t} s, expected {expected}, "
                         f"got {actual}, error {error:.6g} > {limit:.6g} {UNITS[column]}")
    return error


def compare_desktop(probe, path):
    with path.open(newline="", encoding="utf-8") as file:
        desktop = read_samples(file, path)
    if len(desktop) != 288:
        raise SystemExit(f"{path}: expected 288 samples, got {len(desktop)}")
    times = [row[0] for row in desktop]
    for t, expected in zip(times, time_grid(40, 9.81), strict=True):
        difference(t, expected, 0, expected, "desktop grid")

    # Query the original timestamps, including the two non-centisecond rows.
    native = run_probe(probe, 40, 9.81, times)
    for column, name in enumerate(HEADER):
        maximum, when = 0.0, times[0]
        for actual, ref in zip(native, desktop, strict=True):
            error = difference(actual[column], ref[column], column, ref[0], "desktop comparison")
            if error > maximum:
                maximum, when = error, ref[0]
        print(f"Desktop {name}: max absolute error {maximum:.6g} {UNITS[column]} at {when} s")
    print(f"PASS: {len(desktop)} desktop samples")


def write_samples(path, samples):
    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(HEADER)
        writer.writerows(samples)


def verify(path, h, g, expected=0, reason=""):
    result = subprocess.run(
        [sys.executable, str(CHECKER), str(path), "--height", str(h), "--gravity", str(g)],
        capture_output=True, text=True, timeout=15,
    )
    detail = (result.stdout + result.stderr).strip()
    if result.returncode != expected or reason not in detail:
        raise SystemExit(f"Unexpected checker status {result.returncode} for {path}: {detail}")
    if expected == 0:
        print(f"H={h} m, g={g} m/s². {detail}")


def check_analytic(probe):
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "drop.csv"
        for h, g in [(40, 9.81), (40, 1.62), (40, 3.71), (1, 9.81), (50, 9.81)]:
            # Select times from the reference, independently of native output.
            # Sample by centiseconds, also including half flight. Request a
            # time beyond contact to check the native stopping time separately.
            times = time_grid(h, g)
            end = times[-1]
            rows = run_probe(probe, h, g, [*times[:-1], end + 1])
            for row, t in zip(rows, times, strict=True):
                difference(row[0], t, 0, t, "analytic comparison")
            write_samples(path, rows)
            verify(path, h, g)
            print(f"  Contact at {rows[-1][0]} s, absolute time error {abs(rows[-1][0] - end):.6g} s")
            if (h, g) == (40, 9.81):
                index = times.index(1.0)
                t, height, velocity = rows[index]
                rows[index] = (t, height, -velocity)
                write_samples(path, rows)
                verify(path, h, g, 1, "velocity_m_s")

        # Three rows can still omit the interior point. Both last times
        # are within the checker's tolerance of the exact 3 s endpoint.
        path.write_text("time_s,height_m,velocity_m_s\n0,18,0\n3,0,-12\n3.000000001,0,-12\n",
                        encoding="utf-8")
        verify(path, 18, 4, 2, "interior")
        print("PASS: native trajectories, flipped sign and missing interior controls")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("probe", type=Path)
    parser.add_argument("--desktop-csv", type=Path, help="Compare the 40 m Earth example")
    args = parser.parse_args()
    try:
        check_analytic(args.probe)
        if args.desktop_csv is not None:
            compare_desktop(args.probe, args.desktop_csv)
    except (OSError, ValueError, csv.Error, subprocess.SubprocessError) as error:
        raise SystemExit(f"Validation failed: {error}") from None


if __name__ == "__main__":
    main()
