#include "openfizika/motion.hpp"

#include <iomanip>
#include <iostream>

int main() {
    std::cout << std::setprecision(17);
    char kind;
    double a, b, c, time;
    while (std::cin >> kind >> a >> b >> c >> time) {
        const auto s = kind == 'p' ? openfizika::projectile(a, b, c, time)
                                   : openfizika::horizontal_spring(a, b, c, time);
        std::cout << s.time_s << ' ' << s.duration_s << ' ' << s.x_m << ' ' << s.y_m
                  << ' ' << s.vx_m_s << ' ' << s.vy_m_s << '\n';
    }
    return std::cin.eof() ? 0 : 1;
}
