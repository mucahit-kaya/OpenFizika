#pragma once

namespace openfizika {
// SI coordinates relative to the launch point or the spring equilibrium.
// duration_s is one flight or the observation window of ten spring periods.
struct MotionState {
    double time_s, duration_s;
    double x_m, y_m, vx_m_s, vy_m_s;
    double acceleration_m_s2;  // magnitude
};

MotionState projectile(double speed_m_s, double angle_deg, double gravity_m_s2, double time_s);
MotionState horizontal_spring(double mass_kg, double stiffness_n_m, double amplitude_m, double time_s);

// For the ramp x is along the surface, positive downhill, and y is zero.
MotionState ramp(double length_m, double angle_deg, double friction, double time_s);
MotionState circle(double radius_m, double period_s, bool clockwise, double time_s);
}  // namespace openfizika
