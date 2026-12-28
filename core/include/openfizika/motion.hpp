#pragma once

namespace openfizika {
// SI coordinates relative to the launch point or the spring equilibrium.
// duration_s is one flight or the observation window of ten spring periods.
struct MotionState {
    double time_s, duration_s;
    double x_m, y_m, vx_m_s, vy_m_s;
};

MotionState projectile(double speed_m_s, double angle_deg, double gravity_m_s2, double time_s);
MotionState horizontal_spring(double mass_kg, double stiffness_n_m, double amplitude_m, double time_s);
}  // namespace openfizika
