#include "openfizika/free_fall.hpp"

#include <algorithm>
#include <cmath>
#include <stdexcept>

namespace openfizika {
namespace {

void require_time(double seconds) {
    if (!std::isfinite(seconds) || seconds < 0) {
        throw std::invalid_argument("Time and step must be finite and nonnegative");
    }
}

}  // namespace

FreeFall::FreeFall(double height_m, double gravity_m_s2)
    : height_m_(height_m), gravity_m_s2_(gravity_m_s2) {
    if (!std::isfinite(height_m) || height_m <= 0 ||
        !std::isfinite(gravity_m_s2) || gravity_m_s2 < 0) {
        throw std::invalid_argument("Expected finite height > 0 and gravity >= 0");
    }
    if (gravity_m_s2 > 0) {
        const double end = std::sqrt(2 * height_m / gravity_m_s2);
        if (!std::isfinite(end) || end <= 0 || !std::isfinite(gravity_m_s2 * end)) {
            throw std::overflow_error("Drop outside the supported numeric range");
        }
        end_s_ = end;
    }
}

DropState FreeFall::sample(double time_s) const {
    require_time(time_s);
    if (!end_s_ || time_s == 0) {
        return {time_s, height_m_, 0};
    }
    if (time_s >= *end_s_) {
        return {*end_s_, 0, -gravity_m_s2_ * *end_s_};
    }
    const double velocity = -gravity_m_s2_ * time_s;
    const double height = std::fma(0.5 * velocity, time_s, height_m_);
    return {time_s, std::max(0.0, height), velocity};
}

DropStep FreeFall::advance(double time_s, double dt_s) const {
    require_time(time_s);
    require_time(dt_s);
    const double next = time_s + dt_s;
    if (end_s_ && next >= *end_s_) {
        return {sample(*end_s_), time_s < *end_s_};
    }
    if (!std::isfinite(next)) {
        throw std::overflow_error("Playback time outside the supported numeric range");
    }
    return {sample(next), false};
}

}  // namespace openfizika
