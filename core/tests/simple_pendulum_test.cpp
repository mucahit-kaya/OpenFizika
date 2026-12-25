#include "openfizika/simple_pendulum.hpp"
#include "pendulum_rk4.hpp"

#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include <numbers>
#include <stdexcept>

using openfizika::SimplePendulum;
using openfizika::detail::pendulum_step;
using std::numbers::pi;

namespace {
void require(bool passed, const char* message) {
    if (!passed) throw std::runtime_error(message);
}

void close(double actual, double expected, double absolute, const char* label, double relative = 1e-9) {
    require(std::isfinite(actual) && std::abs(actual - expected) <= absolute + relative * std::abs(expected),
            label);
}

template <class Exception = std::invalid_argument>
void rejects(auto operation) {
    try {
        operation();
    } catch (const Exception&) {
        return;
    }
    throw std::runtime_error("Invalid pendulum input accepted");
}

double energy(double length, double g, double angle, double velocity) {
    const double speed = length * velocity;
    const double half = std::sin(angle / 2);
    return speed * speed / 2 + 2 * g * length * half * half;
}

void trajectories() {
    // SI landmarks from independent energy quadrature, not the sampled cycle.
    struct Example {
        double length, g, angle, period, first_velocity;
    };
    for (const auto& [length, g, angle, period, first] : {
             Example{0.25, 9.81, pi / 6, 1.020494944759565, -3.242580193456632},
             Example{2.0, 1.62, -pi / 3, 7.492223799167093, 0.9},
             Example{0.317, 3.71, 37 * pi / 180, 1.885679333873290, -2.171019702157952},
             Example{0.25, 9.81, pi / 3, 1.076437333440258, -6.26418390534633}}) {
        const SimplePendulum model(length, g, angle);
        close(model.period_s().value(), period, 1e-10, "period", 1e-10);
        const double angles[] = {angle, 0, -angle, 0, angle};
        const double velocities[] = {0, first, 0, -first, 0};
        const double initial = energy(length, g, angle, 0);
        for (int i = 0; i <= 4; ++i) {
            const double t = i * period / 4;
            const auto state = model.sample(t);
            require(state.time_s == t, "lost absolute time");
            close(state.angle_rad, angles[i], 1e-8, "angle at quarter");
            close(state.angular_velocity_rad_s, velocities[i], 1e-7, "velocity at quarter");
            close(energy(length, g, state.angle_rad, state.angular_velocity_rad_s), initial, 1e-9,
                  "specific energy");
            if (i == 0) continue;
            const auto before = model.sample(t - period * 1e-8);
            const auto after = model.sample(t + period * 1e-8);
            if (i % 2) {
                require(before.angle_rad * velocities[i] < 0 && after.angle_rad * velocities[i] > 0,
                        "bottom crossing direction");
            } else {
                require(before.angular_velocity_rad_s * angles[i] > 0 &&
                        after.angular_velocity_rad_s * angles[i] < 0, "turning direction");
            }
        }
        const auto near = model.sample(0.013);
        require(near.angular_velocity_rad_s * angle < 0, "initial direction");
        const auto far = model.sample(100 * period);
        require(far.time_s == 100 * period, "cycle replaced timestamp");
        close(far.angle_rad, angle, 1e-8, "angle after 100 periods");
        close(far.angular_velocity_rad_s, 0, 1e-7, "velocity after 100 periods");
        for (int i = 0; i < 500; ++i) (void)model.sample(i / 24.0);
        const auto again = model.sample(0.013);
        require(near.angle_rad == again.angle_rad &&
                near.angular_velocity_rad_s == again.angular_velocity_rad_s, "query order dependence");
    }
    const SimplePendulum earth(1, 9.81, pi / 6);
    const auto interior = earth.sample(0.1);
    close(interior.angle_rad, 0.499247399251999, 1e-8, "interior angle");
    close(interior.angular_velocity_rad_s, -0.483555348857663, 1e-7, "interior velocity");
    require(earth.sample(19.999).angle_rad < earth.sample(20).angle_rad, "before 20 s");
    const auto later = earth.sample(20.001);
    close(later.angle_rad, 0.161573433420636, 1e-8, "after 20 s");
    close(later.angular_velocity_rad_s, 1.540467016382162, 1e-7, "continued motion");
}

void limits() {
    const SimplePendulum rest(1, 9.81, 0);
    require(!rest.period_s(), "equilibrium has no measured period");
    for (double t : {0.0, 20.001, 1e100}) {
        const auto s = rest.sample(t);
        require(s.time_s == t && s.angle_rad == 0 && s.angular_velocity_rad_s == 0, "equilibrium");
    }
    for (double a : {-1e-8, 1e-8}) {
        const SimplePendulum small(1, 9.81, a);
        const double frequency = std::sqrt(9.81);
        close(small.period_s().value(), 2 * pi / frequency, 1e-10, "small-angle period", 1e-10);
        for (double t : {0.1, 1.321, 20.001}) {
            const auto state = small.sample(t);
            close(state.angle_rad / a, std::cos(frequency * t), 1e-7, "normalized angle", 0);
            close(state.angular_velocity_rad_s / (frequency * a), -std::sin(frequency * t),
                  1e-7, "normalized velocity", 0);
        }
    }

    constexpr double inf = std::numeric_limits<double>::infinity();
    constexpr double nan = std::numeric_limits<double>::quiet_NaN();
    for (double invalid : {0., -1., nan, inf, -inf}) {
        rejects([&] { SimplePendulum(invalid, 9.81, 0); });
        rejects([&] { SimplePendulum(1, invalid, 0); });
        if (invalid != 0) rejects([&] { (void)rest.sample(invalid); });
    }
    for (double a : {nan, inf, -inf, std::nextafter(pi / 3, inf), std::nextafter(-pi / 3, -inf)})
        rejects([&] { SimplePendulum(1, 9.81, a); });
    constexpr double tiny = std::numeric_limits<double>::denorm_min();
    constexpr double huge = std::numeric_limits<double>::max();
    rejects<std::overflow_error>([&] { SimplePendulum(tiny, huge, 0.1); });
    rejects<std::overflow_error>([&] { SimplePendulum(huge, tiny, 0.1); });
    rejects<std::overflow_error>([&] { (void)SimplePendulum(1, 9.81, 0.1).sample(huge); });
    rejects<std::overflow_error>([&] { (void)SimplePendulum(1, 1, 1e-8).sample(tiny); });
    rejects<std::overflow_error>([&] { (void)SimplePendulum(1, 1, 1e-8).sample(1e-301); });
}

void raw_kernel() {
    // Inverse energy integral at tau = 1 with L = g = 1. No reflections or cycle reduction.
    double previous = 0;
    for (int n : {8, 16, 32, 64}) {
        openfizika::detail::Phase state{pi / 3, 0};
        for (int i = 0; i < n; ++i) state = pendulum_step(state, 1.0 / n);
        const double error = std::hypot(state[0] - 0.6343615067275027, state[1] + 0.7816012694421436);
        require(std::isfinite(error) && error > 0, "unresolved kernel error");
        std::cout << "N=" << n << " E=" << error;
        if (previous > 0) {
            const double order = std::log2(previous / error);
            std::cout << " order=" << order;
            require(error < previous, "kernel error did not decrease");
            if (n >= 32) require(order >= 3.8 && order <= 4.2, "unexpected RK4 order");
        }
        std::cout << '\n';
        previous = error;
    }

    // Also check accumulated drift without the production symmetry reconstruction.
    constexpr double end = 100 * 6.743001419250383;  // 100 reference periods, L = g = 1.
    constexpr double step = 1.0 / 256;
    openfizika::detail::Phase state{pi / 3, 0};
    double maximum = 0;
    for (int i = 0; i * step < end; ++i) {
        state = pendulum_step(state, std::min(step, end - i * step));
        maximum = std::max(maximum, std::abs(energy(1, 1, state[0], state[1]) - 0.5));
    }
    const double final_drift = std::abs(energy(1, 1, state[0], state[1]) - 0.5);
    std::cout << "Raw 100 cycles, energy drift max/final " << maximum << " / " << final_drift
              << " J/kg, final velocity " << state[1] << " rad/s\n";
    close(maximum, 0, 1e-9, "raw energy drift");
    close(state[0], pi / 3, 1e-8, "raw final angle");
    close(state[1], 0, 1e-7, "raw final velocity");
}
}  // namespace

int main() {
    std::cout << std::setprecision(12);
    try {
        trajectories();
        limits();
        raw_kernel();
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n';
        return 1;
    }
}
