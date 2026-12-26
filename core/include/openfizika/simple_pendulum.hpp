#pragma once

#include <array>
#include <optional>
#include <vector>

namespace openfizika {

struct PendulumState {
    double time_s;
    double angle_rad;               // Positive to the right of the downward vertical.
    double angular_velocity_rad_s;
};

// Undamped point bob released from rest. Length and gravity are positive.
// Invalid inputs throw std::invalid_argument, unsupported scales std::overflow_error.
class SimplePendulum {
public:
    SimplePendulum(double length_m, double gravity_m_s2, double initial_angle_rad);

    // Equilibrium has no measured oscillation period.
    [[nodiscard]] std::optional<double> period_s() const noexcept { return period_s_; }
    [[nodiscard]] PendulumState sample(double time_s) const;

private:
    double frequency_ = 0;
    double direction_ = 1;
    std::optional<double> period_s_;
    std::vector<std::array<double, 2>> quarter_;  // Angle and d(angle)/d(tau).
};

}  // namespace openfizika
