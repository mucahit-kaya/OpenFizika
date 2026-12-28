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
    return {t, end, u * t, 0.5 * g * t * (end - t), u, vy};
}

MotionState horizontal_spring(double mass, double stiffness, double amplitude, double time_s) {
    if (!(mass >= 0.5 && mass <= 3 && stiffness >= 5 && stiffness <= 40 &&
          amplitude >= 0.05 && amplitude <= 0.4))
        throw std::invalid_argument("Invalid spring conditions");
    const double w = std::sqrt(stiffness / mass);
    constexpr int cycles = 10;
    const double end = cycles * (2 * std::numbers::pi / w);
    const double t = bounded_time(time_s, end);
    if (t == end || t == 0) return {t, end, amplitude, 0, 0, 0};
    if (t == end / (4 * cycles)) return {t, end, 0, 0, -amplitude * w, 0};
    return {t, end, amplitude * std::cos(w * t), 0, -amplitude * w * std::sin(w * t), 0};
}
}  // namespace openfizika
