#pragma once

#include "openfizika/simple_pendulum.hpp"
#include <memory>

namespace openfizika::desktop {
struct SwingSample;
std::unique_ptr<SimplePendulum> make_pendulum(double length_m, double gravity_m_s2,
                                              double initial_angle_rad);
bool read_period(const SimplePendulum& model, double& seconds) noexcept;
SwingSample swing(const SimplePendulum& model, double time_s);

struct Model;
struct Sample;
struct Step;

double impact_time_s(Model model);
Sample sample(Model model, double time_s);
Step advance(Model model, double time_s, double dt_s);
}  // namespace openfizika::desktop
