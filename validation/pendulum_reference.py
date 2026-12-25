"""Independent nonlinear pendulum periods and exact phase landmarks in SI units."""

from dataclasses import dataclass
from math import copysign, fsum, isfinite, pi, sin, sqrt

GRAVITY = {"Earth": 9.81, "Moon": 1.62, "Mars": 3.71}


@dataclass(frozen=True)
class Landmark:
    time_s: float
    angle_rad: float
    angular_velocity_rad_s: float


def _validate(length_m, gravity_m_s2, angle_rad):
    if not all(map(isfinite, (length_m, gravity_m_s2, angle_rad))):
        raise ValueError("Inputs must be finite")
    if length_m <= 0 or gravity_m_s2 <= 0 or abs(angle_rad) > pi / 3:
        raise ValueError("Require positive length and gravity and at most 60 degrees")


def quarter_integral(k: float, intervals: int) -> float:
    """Composite Simpson integral after sin(theta/2) = k sin(u)."""
    if not isinstance(intervals, int) or intervals < 2 or intervals % 2:
        raise ValueError("Use a positive even interval count")
    if not 0 <= k <= 0.5:
        raise ValueError("Amplitude outside the reference range")
    step = (pi / 2) / intervals

    def integrand(i):
        return 1 / sqrt(1 - (k * sin(i * step)) ** 2)

    interior = fsum((4 if i % 2 else 2) * integrand(i) for i in range(1, intervals))
    return step * (integrand(0) + interior + integrand(intervals)) / 3


def period(length_m: float, gravity_m_s2: float, angle_rad: float) -> float | None:
    """Return no measured period for release at equilibrium."""
    _validate(length_m, gravity_m_s2, angle_rad)
    if angle_rad == 0:
        return None
    k = sin(abs(angle_rad) / 2)
    factor = 4 * sqrt(length_m) / sqrt(gravity_m_s2)
    previous = factor * quarter_integral(k, 4)
    for power in range(3, 13):
        current = factor * quarter_integral(k, 2**power)
        if isfinite(current) and abs(current - previous) <= 1e-13 + 1e-14 * current:
            return current
        previous = current
    raise ArithmeticError("Period failed to converge by 4096 intervals")


def landmarks(length_m: float, gravity_m_s2: float, angle_rad: float) -> tuple[Landmark, ...]:
    """Positive angles point right. The first crossing moves toward the other side."""
    duration = period(length_m, gravity_m_s2, angle_rad)
    release = Landmark(0.0, angle_rad, 0.0)
    if duration is None:
        return (release,)
    peak = 2 * sqrt(gravity_m_s2) / sqrt(length_m) * sin(abs(angle_rad) / 2)
    first = -copysign(peak, angle_rad)
    return (
        release,
        Landmark(duration / 4, 0.0, first),
        Landmark(duration / 2, -angle_rad, 0.0),
        Landmark(3 * duration / 4, 0.0, -first),
        Landmark(duration, angle_rad, 0.0),
    )


if __name__ == "__main__":
    print("Simple pendulum at 1.00 m, released from rest at +30 degrees")
    for name, gravity in GRAVITY.items():
        print(f"{name:5}  {period(1.0, gravity, pi / 6):.14f} s")
