#include "openfizika/src/bridge.rs.h"
#include "openfizika/free_fall.hpp"

#include "openfizika/motion.hpp"
#include <stdexcept>

namespace openfizika::desktop {
namespace {
FreeFall drop(Model model) {
    return FreeFall(model.height_m, model.gravity_m_s2);
}

Sample copy_state(DropState state) {
    return {state.time_s, state.height_m, state.velocity_m_s};
}

MotionSample copy_motion(MotionState s) {
    return {s.time_s, s.duration_s, s.x_m, s.y_m, s.vx_m_s, s.vy_m_s, s.acceleration_m_s2};
}
}  // namespace

MotionSample launch(double speed, double angle, double gravity, double time_s) {
    return copy_motion(projectile(speed, angle, gravity, time_s));
}

MotionSample oscillate(double mass, double k, double amplitude, double time_s) {
    return copy_motion(horizontal_spring(mass, k, amplitude, time_s));
}

MotionSample slide(double length, double angle, double friction, double time_s) {
    return copy_motion(ramp(length, angle, friction, time_s));
}

MotionSample rotate_mass(double radius, double period, bool clockwise, double time_s) {
    return copy_motion(circle(radius, period, clockwise, time_s));
}

std::unique_ptr<SimplePendulum> make_pendulum(double length_m, double gravity_m_s2,
                                              double initial_angle_rad) {
    return std::make_unique<SimplePendulum>(length_m, gravity_m_s2, initial_angle_rad);
}

bool read_period(const SimplePendulum& model, double& seconds) noexcept {
    const auto period = model.period_s();
    if (period) seconds = *period;
    return period.has_value();
}

SwingSample swing(const SimplePendulum& model, double time_s) {
    const auto state = model.sample(time_s);
    return {state.time_s, state.angle_rad, state.angular_velocity_rad_s};
}

double impact_time_s(Model model) {
    const auto end = drop(model).impact_time_s();
    if (!end) throw std::runtime_error("This drop has no finite contact time");
    return *end;
}

Sample sample(Model model, double time_s) {
    return copy_state(drop(model).sample(time_s));
}

Step advance(Model model, double time_s, double dt_s) {
    const auto step = drop(model).advance(time_s, dt_s);
    return {copy_state(step.state), step.contact};
}
}  // namespace openfizika::desktop
