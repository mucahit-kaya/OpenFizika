#pragma once

#include <optional>

namespace openfizika {

struct DropState {
    double time_s;
    double height_m;
    double velocity_m_s;  // Positive upwards.
};

struct DropStep {
    DropState state;
    bool contact;  // True only when this step first reaches the ground.
};

// Release from rest above a flat ground plane, without drag.
// Height is positive. Gravity is a nonnegative downward magnitude.
// Invalid inputs throw std::invalid_argument. Range errors throw std::overflow_error.
class FreeFall {
public:
    FreeFall(double height_m, double gravity_m_s2);

    // In zero gravity the mass stays at rest and has no finite impact time.
    [[nodiscard]] std::optional<double> impact_time_s() const noexcept { return end_s_; }

    // Times beyond contact return the incident state at first contact.
    [[nodiscard]] DropState sample(double time_s) const;
    [[nodiscard]] DropStep advance(double time_s, double dt_s) const;

private:
    double height_m_;
    double gravity_m_s2_;
    std::optional<double> end_s_;
};

}  // namespace openfizika
