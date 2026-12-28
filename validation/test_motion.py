import unittest

from validate_motion import cases, check, reference, tables, N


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
            total = N * (5 if kind == "spring" else 1)
            for i in (0, 63, 117, 128, 255, 305, 490, 511, total-65, total-1):
                p = (i+.5)/N
                index = i % N
                a, b = model["trace"][index:index+2]
                actual = [(x+y)*s/2 for x, y, s in zip(a, b, factors, strict=True)]
                target = reference(kind, params, scale, p*end)[2:]
                check(actual[:2], target[:2], .0011 if kind == "projectile" else .000031)
                check(actual[2:], target[2:], .00028)
