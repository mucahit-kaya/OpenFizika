#include "openfizika/simple_pendulum.hpp"
#include "pendulum_rk4.hpp"

#include <algorithm>
#include <cmath>
#include <limits>
#include <numbers>
#include <stdexcept>

namespace openfizika {

detail::Phase detail::pendulum_step(Phase state, double step) {
    const auto [angle, v] = state;
    const double half = step / 2;
    const double a1 = -std::sin(angle);
    const double v2 = v + half * a1;
    const double a2 = -std::sin(angle + half * v);
    const double v3 = v + half * a2;
    const double a3 = -std::sin(angle + half * v2);
    const double v4 = v + step * a3;
    const double a4 = -std::sin(angle + step * v3);
    return {angle + step / 6 * (v + 2 * v2 + 2 * v3 + v4),
            v + step / 6 * (a1 + 2 * a2 + 2 * a3 + a4)};
}

namespace {
constexpr int steps_per_unit = 256;
constexpr double step = 1.0 / steps_per_unit;
// The quarter in scaled time is at most pi/sqrt(3), strictly below 2.
constexpr int max_steps = 2 * steps_per_unit;

double crossing_offset(detail::Phase left) {
    double lo = 0;
    double hi = step;
    for (int i = 0; i < 48; ++i) {
        const double mid = (lo + hi) / 2;
        if (hi - lo <= 1e-15) return mid;
        if (detail::pendulum_step(left, mid)[0] > 0) lo = mid;
        else hi = mid;
    }
    throw std::runtime_error("Pendulum crossing did not converge");
}
}  // namespace

SimplePendulum::SimplePendulum(double length_m, double gravity_m_s2, double initial_angle_rad) {
    const double amplitude = std::abs(initial_angle_rad);
    if (!std::isfinite(length_m) || length_m <= 0 ||
        !std::isfinite(gravity_m_s2) || gravity_m_s2 <= 0 ||
        !std::isfinite(amplitude) || amplitude > std::numbers::pi / 3) {
        throw std::invalid_argument("Expected positive length and gravity and |angle| <= pi/3");
    }
    if (amplitude == 0) return;

    direction_ = std::copysign(1.0, initial_angle_rad);
    frequency_ = std::sqrt(gravity_m_s2) / std::sqrt(length_m);
    // Keep increments and the bottom speed resolvable in double precision.
    if (amplitude < std::numeric_limits<double>::min() / std::numeric_limits<double>::epsilon() ||
        !std::isnormal(frequency_) || !std::isnormal(frequency_ * amplitude)) {
        throw std::overflow_error("Unsupported pendulum scale");
    }

    quarter_.reserve(max_steps);
    quarter_.push_back({amplitude, 0});
    for (int i = 0; i < max_steps; ++i) {
        const auto left = quarter_.back();
        const auto right = detail::pendulum_step(left, step);
        if (right[0] <= 0) {
            const double quarter_tau = i * step + crossing_offset(left);
            const double period = 4 * quarter_tau / frequency_;
            if (!std::isnormal(period / 4)) {
                throw std::overflow_error("Unrepresentable pendulum period");
            }
            period_s_ = period;
            return;
        }
        quarter_.push_back(right);
    }
    throw std::runtime_error("Pendulum crossing not bracketed");
}

PendulumState SimplePendulum::sample(double time_s) const {
    if (!std::isfinite(time_s) || time_s < 0) {
        throw std::invalid_argument("Expected finite nonnegative time");
    }
    if (!period_s_) return {time_s, 0, 0};
    const double period = *period_s_;
    if (time_s / period > 1e6) {
        throw std::overflow_error("Time exceeds supported pendulum phase resolution");
    }

    // Time reversal about release flips velocity. Reflection about the bottom
    // flips angle. Only the phase is folded, never the requested timestamp.
    const double relative = std::remainder(time_s, period);
    const double elapsed = std::abs(relative);
    const bool opposite = elapsed > period / 4;
    const double local = opposite ? period / 2 - elapsed : elapsed;
    const double tau = local * frequency_;
    if (local > 0 && !std::isnormal(tau)) throw std::overflow_error("Unrepresentable pendulum phase");

    const auto index = std::min(static_cast<std::size_t>(tau * steps_per_unit), quarter_.size() - 1);
    const auto [angle, v] = detail::pendulum_step(quarter_.at(index), tau - index * step);
    const double velocity = v * frequency_;
    // A nonzero quarter time must have a resolved, nonzero angular speed.
    if (local > 0 && !std::isnormal(velocity)) {
        throw std::overflow_error("Unrepresentable angular velocity");
    }
    return {time_s, direction_ * (opposite ? -angle : angle),
            direction_ * (relative < 0 ? -velocity : velocity)};
}

}  // namespace openfizika
