#include "openfizika/simple_pendulum.hpp"

#include <charconv>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <string_view>

namespace {
double number(std::string_view token) {
    if (token.starts_with('+')) {
        token.remove_prefix(1);
        if (token.starts_with('-')) throw std::invalid_argument("Invalid sign");
    }
    double value;
    const auto end = token.data() + token.size();
    const auto result = std::from_chars(token.data(), end, value);
    if (result.ec != std::errc{} || result.ptr != end || !std::isfinite(value)) {
        throw std::invalid_argument("Expected a finite decimal number");
    }
    return value;
}
}  // namespace

int main(int argc, char** argv) {
    try {
        const bool period_only = argc == 2 && std::string_view(argv[1]) == "--period";
        if (argc != 1 && !period_only) throw std::invalid_argument("Usage: pendulum_probe [--period]");
        std::string length, gravity, angle, token;
        if (!(std::cin >> length >> gravity >> angle)) {
            throw std::invalid_argument("Expected length_m gravity_m_s2 initial_angle_rad");
        }
        const openfizika::SimplePendulum model(number(length), number(gravity), number(angle));
        std::cout << std::setprecision(std::numeric_limits<double>::max_digits10);
        if (period_only) {
            if (std::cin >> token) throw std::invalid_argument("Unexpected input after parameters");
            if (const auto period = model.period_s()) std::cout << *period << '\n';
            else std::cout << "none\n";
        } else {
            if (!(std::cin >> token)) throw std::invalid_argument("Expected at least one time");
            std::cout << "time_s,angle_rad,angular_velocity_rad_s\n";
            do {
                const auto state = model.sample(number(token));
                std::cout << state.time_s << ',' << state.angle_rad << ','
                          << state.angular_velocity_rad_s << '\n';
            } while (std::cin >> token);
        }
        return std::cin.eof() && std::cout ? 0 : 2;
    } catch (const std::exception& error) {
        std::cerr << "pendulum_probe: " << error.what() << '\n';
        return 2;
    }
}
