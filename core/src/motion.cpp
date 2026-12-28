#include "openfizika/motion.hpp"

#include <algorithm>
#include <cmath>
#include <numbers>
#include <stdexcept>

namespace openfizika {
namespace {
double bounded_time(double t, double end) {
    if (!std::isfinite(t) || t < 0) throw std::invalid_argument("Invalid sampling time");
    return std::min(t, end);
}
}  // namespace

MotionState projectile(double speed, double degrees, double g, double time_s) {
    if (!(speed >= 5 && speed <= 30 && degrees >= 15 && degrees <= 75 && g >= 1.62 && g <= 9.81))
        throw std::invalid_argument("Invalid launch conditions");
    const double angle = degrees * std::numbers::pi / 180;
    const double u = speed * std::cos(angle);
    const double v = speed * std::sin(angle);
    const double end = 2 * v / g;
    const double t = bounded_time(time_s, end);
    // Factored height avoids cancellation just before impact.
    const double vy = t == end ? -v : t == end / 2 ? 0.0 : v - g * t;
    return {t, end, u * t, 0.5 * g * t * (end - t), u, vy, g};
}

MotionState horizontal_spring(double mass, double stiffness, double amplitude, double time_s) {
    if (!(mass >= 0.5 && mass <= 3 && stiffness >= 5 && stiffness <= 40 &&
          amplitude >= 0.05 && amplitude <= 0.4))
        throw std::invalid_argument("Invalid spring conditions");
    const double w = std::sqrt(stiffness / mass);
    constexpr int cycles = 10;
    const double end = cycles * (2 * std::numbers::pi / w);
    const double t = bounded_time(time_s, end);
    if (t == end || t == 0) return {t, end, amplitude, 0, 0, 0, amplitude * w * w};
    if (t == end / (4 * cycles)) return {t, end, 0, 0, -amplitude * w, 0, 0};
    const double x = amplitude * std::cos(w * t);
    return {t, end, x, 0, -amplitude * w * std::sin(w * t), 0, std::abs(x) * w * w};
}

MotionState ramp(double length, double degrees, double friction, double time_s) {
    if (!(length >= 2 && length <= 12 && degrees >= 0 && degrees <= 60 &&
          friction >= 0 && friction <= 0.6))
        throw std::invalid_argument("Invalid ramp conditions");
    const double angle = degrees * std::numbers::pi / 180;
    const double excess = std::sin(angle) - friction * std::cos(angle);
    // Closed static threshold, with roundoff allowance at equality.
    if (excess <= 1e-14) return {bounded_time(time_s, 4), 4, 0, 0, 0, 0, 0};
    const double acceleration = 9.81 * excess;
    const double end = std::sqrt(2 * length / acceleration);
    const double t = bounded_time(time_s, end);
    const double speed = acceleration * t;
    return {t, end, t == end ? length : t * speed / 2, 0, speed, 0, acceleration};
}

MotionState circle(double radius, double period, bool clockwise, double time_s) {
    if (!(radius >= 0.5 && radius <= 3 && period >= 1 && period <= 6))
        throw std::invalid_argument("Invalid circular motion");
    const double t = bounded_time(time_s, 2 * period);
    const double omega = (clockwise ? -2 : 2) * std::numbers::pi / period;
    const double phase = omega * t;
    double x = radius * std::cos(phase);
    double y = radius * std::sin(phase);
    // Keep the displayed axes exact at cardinal points.
    if (std::abs(x) < 1e-14) x = 0;
    if (std::abs(y) < 1e-14) y = 0;
    return {t, 2 * period, x, y, -omega * y, omega * x, omega * omega * radius};
}
}  // namespace openfizika
