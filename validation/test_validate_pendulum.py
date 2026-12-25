"""Exercise the comparison rules independently of the native executable."""

from dataclasses import replace
from math import nan, nextafter, pi
from unittest import TestCase

from validation.pendulum_reference import Landmark, landmarks
from validation.validate_pendulum import check_period, check_samples, energy, read_samples


class PendulumComparisonTest(TestCase):
    def test_strict_csv(self):
        header = "time_s,angle_rad,angular_velocity_rad_s\n"
        self.assertEqual(read_samples(header + "1,0,-0.5\n"), [Landmark(1, 0, -0.5)])
        for invalid in ("", "time,angle,speed\n", header + "0,0\n",
                        header + "0,0,0,0\n", header + "0,nan,0\n", header + "inf,0,0\n"):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                read_samples(invalid)

    def test_exact_time_and_order(self):
        parameters = (1, 9.81, pi / 6)
        start, first, opposite, *_ = landmarks(*parameters)
        rows = [start, opposite, first, start]
        check_samples({}, parameters, rows, rows)
        with self.assertRaisesRegex(ValueError, "sample count"):
            check_samples({}, parameters, rows, rows[1:])
        for wrong in (first, replace(opposite, time_s=nextafter(opposite.time_s, 0))):
            with self.assertRaisesRegex(ValueError, "timestamp"):
                check_samples({}, parameters, rows, [start, wrong, first, start])

    def test_direction_independent_of_energy(self):
        parameters = (2, 1.62, -pi / 3)
        crossing = landmarks(*parameters)[1]
        speed = crossing.angular_velocity_rad_s
        self.assertEqual(energy(2, 1.62, 0, speed), energy(2, 1.62, 0, -speed))
        with self.assertRaisesRegex(ValueError, "angular velocity"):
            check_samples({}, parameters, [crossing], [replace(crossing, angular_velocity_rad_s=-speed)])

    def test_tiny_release_has_nonzero_energy(self):
        # The leading term is g L theta²/2. The quartic correction is below roundoff.
        self.assertAlmostEqual(energy(1, 9.81, 1e-8, 0), 4.905e-16, delta=1e-30)

    def test_normalization_rejects_lost_tiny_motion(self):
        for angle in (-1e-8, 1e-8):
            parameters = (1, 9.81, angle)
            for point in landmarks(*parameters)[:2]:
                with self.assertRaisesRegex(ValueError, "normalized"):
                    check_samples({}, parameters, [point], [Landmark(point.time_s, 0, 0)])

    def test_stationary_and_period(self):
        parameters = (1, 9.81, 0)
        check_period({}, parameters, None, None)
        with self.assertRaisesRegex(ValueError, "Equilibrium"):
            check_samples({}, parameters, [Landmark(1, 0, 0)], [Landmark(1, 0, 1e-14)])
        for wrong, expected in ((2, None), (None, 2), (nan, 2), (2.00001, 2)):
            with self.assertRaisesRegex(ValueError, "period"):
                check_period({}, parameters, wrong, expected)
