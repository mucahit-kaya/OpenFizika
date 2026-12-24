"""Estimate observed order from errors on successively halved time steps."""
import argparse
import math

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("errors", nargs="+", type=float)
parser.add_argument("--expected", type=float, required=True)
parser.add_argument("--tolerance", type=float, default=0.2)
args = parser.parse_args()
e = args.errors
if len(e) < 3 or not all(math.isfinite(x) and x > 0 for x in e + [args.expected]):
    parser.error("Provide at least three positive finite errors and a positive order")
if not math.isfinite(args.tolerance) or args.tolerance < 0:
    parser.error("Invalid tolerance")
orders = [math.log2(a)-math.log2(b) for a, b in zip(e, e[1:])]
print("Observed orders", *[round(x, 6) for x in orders])
passed = all(x > 0 for x in orders) and all(abs(x-args.expected) <= args.tolerance for x in orders[-2:])
raise SystemExit(0 if passed else 1)
