#include "openfizika/motion.hpp"

#include <cmath>
#include <iostream>
#include <limits>
#include <stdexcept>

using namespace openfizika;

void near(double actual, double expected) {
    if (!(std::abs(actual - expected) <= 1e-10 + 1e-12 * std::abs(expected)))
        throw std::runtime_error("Unexpected motion component");
}

template<class Call>
void rejects(Call f) {
    try { f(); } catch (const std::invalid_argument&) { return; }
    throw std::runtime_error("Expected a rejected input");
}

int main() {
    const auto start = projectile(20, 30, 9.81, 0);
    near(start.vy_m_s, 10);
    near(start.vx_m_s, std::sqrt(300.0));
    near(start.duration_s, 20 / 9.81);
    const auto apex = projectile(20, 30, 9.81, start.duration_s / 2);
    near(apex.y_m, 50 / 9.81);
    near(apex.vy_m_s, 0);
    for (double g : {9.81, 1.62, 3.71}) {
        for (int a = 15; a <= 75; a += 5) {
            const auto hit = projectile(30, a, g, 100);
            near(hit.time_s, hit.duration_s);
            near(hit.y_m, 0);
            near(hit.vy_m_s, -projectile(30, a, g, 0).vy_m_s);
            near(hit.x_m, projectile(30, 90 - a, g, 100).x_m);
            const auto mid = projectile(30, a, g, hit.time_s * 0.31);
            near(mid.vx_m_s * mid.vx_m_s + mid.vy_m_s * mid.vy_m_s + 2 * g * mid.y_m, 900);
        }
    }

    const auto s = horizontal_spring(1, 16, 0.2, 0);
    const double period = std::acos(-1.0) / 2;
    near(s.duration_s, 10 * period);
    near(s.vx_m_s, 0);
    near(s.acceleration_m_s2, 3.2);
    near(horizontal_spring(1, 16, 0.2, s.duration_s / 40).vx_m_s, -0.8);
    for (int cycle = 0; cycle < 10; ++cycle) {
        const double time = (cycle + 0.25) * period;
        const auto crossing = horizontal_spring(1, 16, 0.2, time);
        near(crossing.time_s, time);
        near(crossing.acceleration_m_s2, 0);
        near(crossing.x_m, 0);
        near(crossing.vx_m_s, -0.8);
        near(horizontal_spring(1, 16, 0.2, (cycle + 0.5) * period).x_m, -0.2);
    }
    const auto stopped = horizontal_spring(1, 16, 0.2, 11 * period);
    near(stopped.time_s, 10 * period);
    near(stopped.x_m, 0.2);
    near(stopped.vx_m_s, 0);
    near(horizontal_spring(1, 16, 0.4, 0).duration_s, s.duration_s);
    near(horizontal_spring(2, 16, 0.2, 0).duration_s, s.duration_s * std::sqrt(2.0));
    for (int i = 0; i <= 160; ++i) {
        const auto p = horizontal_spring(1, 16, 0.2, i * s.duration_s / 160);
        near(p.vx_m_s * p.vx_m_s + 16 * p.x_m * p.x_m, 0.64);
    }
    const auto slide = ramp(8, 30, 0, 50);
    near(slide.acceleration_m_s2, 4.905);
    near(slide.x_m, 8);
    near(slide.vx_m_s, std::sqrt(2 * 9.81 * 4));
    near(ramp(8, 30, 0, slide.duration_s / 2).x_m, 2);
    near(ramp(8, 0, 0, 100).x_m, 0);
    near(ramp(8, 30, 1 / std::sqrt(3.0), 2).x_m, 0);
    near(ramp(8, 30, 0.6, 8).time_s, 4);
    for (double t : {0.0, 0.27, 0.81, 1.0, 3.2, 7.999, 9.0}) {
        const auto q = circle(2, 4, false, t);
        const auto rev = circle(2, 4, true, t);
        const double pi = std::acos(-1.0);
        near(std::hypot(q.x_m, q.y_m), 2);
        near(std::hypot(q.vx_m_s, q.vy_m_s), pi);
        near(q.x_m * q.vx_m_s + q.y_m * q.vy_m_s, 0);
        near(q.acceleration_m_s2, pi * pi / 2);
        near(rev.y_m, -q.y_m);
        near(rev.vx_m_s, q.vx_m_s);
        near(rev.vy_m_s, -q.vy_m_s);
        near(rev.x_m, q.x_m);
    }
    near(circle(2, 4, false, 1).y_m, 2);
    near(circle(2, 4, true, 1).y_m, -2);
    near(circle(2, 4, false, 50).time_s, 8);
    const auto nan = std::numeric_limits<double>::quiet_NaN();
    rejects([&] { ramp(8, nan, 0, 0); });
    rejects([] { ramp(8, 30, -0.1, 0); });
    rejects([] { ramp(0, 60, 0, 0); });
    rejects([] { circle(0, 3, true, 0); });
    rejects([] { circle(2, 0, false, 0); });
    rejects([] { circle(2, 4, false, -1); });
    rejects([] { projectile(20, 30, 0, 0); });
    rejects([] { projectile(20, 90, 9.81, 0); });
    rejects([&] { projectile(nan, 30, 9.81, 0); });
    rejects([] { projectile(20, 30, 9.81, -1); });
    rejects([&] { horizontal_spring(1, 16, 0.2, nan); });
    rejects([] { horizontal_spring(0, 16, 0.2, 0); });
    rejects([] { horizontal_spring(1, -1, 0.2, 0); });
    rejects([] { horizontal_spring(1, 16, 0, 0); });
}
