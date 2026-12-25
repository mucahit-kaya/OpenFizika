#include "openfizika/free_fall.hpp"

#include <iomanip>
#include <iostream>
#include <limits>

// Validation only. Read H, g and a list of requested times from stdin.
int main() {
    double h, g;
    if (!(std::cin >> h >> g)) return 2;
    const openfizika::FreeFall drop(h, g);
    std::cout << std::setprecision(std::numeric_limits<double>::max_digits10)
              << "time_s,height_m,velocity_m_s\n";
    for (double t; std::cin >> t;) {
        const auto state = drop.sample(t);
        std::cout << state.time_s << ',' << state.height_m << ',' << state.velocity_m_s << '\n';
    }
    return std::cin.eof() ? 0 : 2;
}
