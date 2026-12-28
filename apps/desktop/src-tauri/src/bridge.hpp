#pragma once

#include "openfizika/simple_pendulum.hpp"
#include <memory>

namespace openfizika::desktop {
struct SwingSample;
std::unique_ptr<SimplePendulum> make_pendulum(double length_m, double gravity_m_s2,
                                              double initial_angle_rad);
bool read_period(const SimplePendulum& model, double& seconds) noexcept;
SwingSample swing(const SimplePendulum& model, double time_s);

struct MotionSample;
MotionSample launch(double speed, double angle, double gravity, double time_s);
MotionSample oscillate(double mass, double k, double amplitude, double time_s);

MotionSample slide(double length, double angle, double friction, double time_s);
MotionSample rotate_mass(double radius, double period, bool clockwise, double time_s);

struct Model;
struct Sample;
struct Step;

double impact_time_s(Model model);
Sample sample(Model model, double time_s);
Step advance(Model model, double time_s, double dt_s);
}  // namespace openfizika::desktop
