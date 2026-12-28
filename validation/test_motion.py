import unittest

from validate_motion import cases, check, reference, tables


class MotionTest(unittest.TestCase):
    def test_bad_samples(self):
        for values in ([1], [1, 2, 3], [1, -2], [1, float("nan")]):
            with self.assertRaises(ValueError):
                check(values, [1, 2])

    def test_off_grid_browser_interpolation(self):
        data = tables()
        for kind, key, params, scale in cases():
            model = data[kind]
            end, *factors = model["scales"][key]
            # Half-grid: maximum interpolation error for a parabola.
            intervals = len(model["trace"]) - 1
            for i in (0, 63, 117, 128, 255, 305, 490, 511, intervals-65, intervals-1):
                p = (i+.5)/intervals
                a, b = model["trace"][i:i+2]
                actual = [(x+y)*s/2 for x, y, s in zip(a, b, factors, strict=True)]
                target = reference(kind, params, scale, p*end)[2:]
                limits = {
                    "projectile": (.0011, 1e-8, 1e-8),
                    "spring": (.000031, .00028, .0025),
                    "ramp": (.000012, 1e-8, 1e-8),
                    "circle": (.00023, .00143, 1e-8),
                }
                dx, dv, da = limits[kind]
                check(actual[:2], target[:2], dx)
                check(actual[2:4], target[2:4], dv)
                check(actual[4:], target[4:], da)
