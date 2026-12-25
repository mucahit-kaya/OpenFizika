"""Check the offline reference against independent values, signs and limits."""

from math import cos, inf, nan, pi, radians, sin, sqrt
from unittest import TestCase

from validation.pendulum_reference import GRAVITY, landmarks, period, quarter_integral

# Rounded benchmark periods in seconds for a one-metre pendulum.
BENCHMARKS = (
    (9.81, 2.04098988951913, 2.15287466688052),
    (1.62, 5.02247576441255, 5.29780225455829),
    (3.71, 3.31885594480813, 3.50079190656189),
)


class PendulumReferenceTest(TestCase):
    def close_si(self, actual, expected, unit):
        absolute = {"s": 1e-11, "rad": 1e-12, "rad/s": 1e-12, "J/kg": 1e-12}[unit]
        self.assertLessEqual(abs(actual - expected), absolute + 1e-12 * abs(expected),
                             f"{actual} vs {expected} {unit}")

    def test_six_periods(self):
        self.assertEqual(GRAVITY, {"Earth": 9.81, "Moon": 1.62, "Mars": 3.71})
        errors = []
        for g, at_30, at_60 in BENCHMARKS:
            for degrees, expected in ((30, at_30), (60, at_60)):
                actual = period(1, g, radians(degrees))
                self.close_si(actual, expected, "s")
                errors.append((abs(actual - expected), degrees, g))
        error, degrees, g = max(errors)
        print(f"Maximum period error {error:.6g} s at {degrees} degrees, g = {g} m/s²")

    def test_refinement_at_maximum_amplitude(self):
        # The longest default-length period is the most sensitive to absolute error.
        estimates = [4 * quarter_integral(0.5, n) / sqrt(1.62) for n in (4, 8, 16, 32, 64)]
        differences = [abs(a - b) for a, b in zip(estimates, estimates[1:])]
        self.assertLess(differences[1], differences[0])
        self.assertLess(differences[2], differences[1])
        for estimate in estimates[-3:]:
            self.close_si(estimate, 5.29780225455829, "s")
        self.assertLessEqual(differences[-1], 1e-13 + 1e-14 * estimates[-1])

    def test_earth_quarters_and_energy(self):
        duration = 2.04098988951913
        speed = 1.62129009672832
        angles = (pi / 6, 0, -pi / 6, 0, pi / 6)
        velocities = (0, -speed, 0, speed, 0)
        points = landmarks(1, 9.81, pi / 6)
        self.assertEqual(len(points), 5)
        for i, point in enumerate(points):
            self.close_si(point.time_s, i * duration / 4, "s")
            self.close_si(point.angle_rad, angles[i], "rad")
            self.close_si(point.angular_velocity_rad_s, velocities[i], "rad/s")
            energy = point.angular_velocity_rad_s**2 / 2 + 9.81 * (1 - cos(point.angle_rad))
            self.close_si(energy, 9.81 * (1 - sqrt(3) / 2), "J/kg")

    def test_mirrored_releases(self):
        for angle in (pi / 6, pi / 3):
            for length in (0.25, 2.0):
                right = landmarks(length, 3.71, angle)
                left = landmarks(length, 3.71, -angle)
                for a, b in zip(right, left, strict=True):
                    self.close_si(a.time_s, b.time_s, "s")
                    self.close_si(a.angle_rad, -b.angle_rad, "rad")
                    self.close_si(a.angular_velocity_rad_s, -b.angular_velocity_rad_s, "rad/s")

    def test_stationary_and_small_angle_limit(self):
        self.assertIsNone(period(1, 9.81, 0))
        release, = landmarks(1, 9.81, -0.0)
        self.assertEqual((release.time_s, release.angle_rad, release.angular_velocity_rad_s), (0, 0, 0))
        for angle in (1e-8, -1e-8):
            self.close_si(period(1, 9.81, angle), 2 * pi / sqrt(9.81), "s")

    def test_continuous_length_and_gravity_scaling(self):
        for length in (0.25, 0.317, 0.5):
            t = period(length, 9.81, pi / 6)
            self.close_si(period(4 * length, 9.81, pi / 6), 2 * t, "s")
            self.close_si(period(length, 1.62, pi / 6), t * sqrt(9.81 / 1.62), "s")

    def test_reject_linear_period_and_reversed_crossing(self):
        with self.assertRaises(AssertionError):
            self.close_si(2 * pi / sqrt(9.81), 2.15287466688052, "s")
        first = landmarks(1, 9.81, pi / 6)[1]
        wrong = -first.angular_velocity_rad_s
        self.close_si(wrong**2 / 2, first.angular_velocity_rad_s**2 / 2, "J/kg")
        with self.assertRaises(AssertionError):
            self.close_si(wrong, -1.62129009672832, "rad/s")

    def test_invalid_inputs(self):
        for value in (0, -1, nan, inf, -inf):
            with self.assertRaises(ValueError):
                period(value, 9.81, 0)
            with self.assertRaises(ValueError):
                landmarks(1, value, pi / 6)
        for angle in (pi / 3 + 1e-9, -pi / 3 - 1e-9, inf, -inf, nan):
            with self.assertRaises(ValueError):
                period(1, 9.81, angle)
        for n in (0, -2, 3, 4.5):
            with self.assertRaises(ValueError):
                quarter_integral(sin(pi / 12), n)
