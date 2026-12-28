#include "openfizika/motion.hpp"

#include <iomanip>
#include <iostream>

int main() {
    std::cout << std::setprecision(17);
    char kind;
    double a, b, c, time;
    while (std::cin >> kind >> a >> b >> c >> time) {
        openfizika::MotionState s{};
        switch (kind) {
            case 'p': s = openfizika::projectile(a, b, c, time); break;
            case 's': s = openfizika::horizontal_spring(a, b, c, time); break;
            case 'r': s = openfizika::ramp(a, b, c, time); break;
            case 'c': s = openfizika::circle(a, b, c != 0, time); break;
            default: return 1;
        }
        std::cout << s.time_s << ' ' << s.duration_s << ' ' << s.x_m << ' ' << s.y_m
                  << ' ' << s.vx_m_s << ' ' << s.vy_m_s << ' ' << s.acceleration_m_s2 << '\n';
    }
    return std::cin.eof() ? 0 : 1;
}
