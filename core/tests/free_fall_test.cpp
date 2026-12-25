#include "openfizika/free_fall.hpp"

#include <cmath>
#include <iostream>
#include <limits>
#include <stdexcept>

using openfizika::FreeFall;

namespace {
// Independent reference for sqrt(80 / 9.81), rounded to double.
constexpr double earth_end_s = 2.855686245854129;

void require(bool passed, const char* message) {
    if (!passed) throw std::runtime_error(message);
}

void close(double actual, double expected, const char* label) {
    require(std::isfinite(actual) &&
                std::abs(actual - expected) <= 1e-8 + 1e-9 * std::abs(expected),
            label);
}

void close_time(double actual, double expected, const char* label) {
    require(std::isfinite(actual) &&
                std::abs(actual - expected) <= 1e-12 + 1e-12 * std::abs(expected),
            label);
}

void check_impact(const openfizika::DropState& state) {
    close_time(state.time_s, earth_end_s, "terminal time");
    require(state.height_m == 0, "terminal height");
    close(state.velocity_m_s, -std::sqrt(2 * 9.81 * 40), "incident velocity");
}

void rejects(auto operation) {
    try {
        operation();
    } catch (const std::invalid_argument&) {
        return;
    }
    throw std::runtime_error("Invalid input accepted");
}

void trajectory() {
    const FreeFall earth(40, 9.81);
    const auto release = earth.sample(0);
    close(release.height_m, 40, "release height");
    close(release.velocity_m_s, 0, "release velocity");
    const auto first = earth.advance(0.25, 0.75);
    require(!first.contact, "premature contact");
    close_time(first.state.time_s, 1, "interior time");
    close(first.state.height_m, 35.095, "interior height");
    close(first.state.velocity_m_s, -9.81, "signed velocity");
    const auto frame = earth.sample(1.85);
    close_time(frame.time_s, 1.85, "desktop time");
    close(frame.height_m, 23.2126375, "desktop height");
    close(frame.velocity_m_s, -18.1485, "desktop velocity");
    const double end = earth.impact_time_s().value();
    close_time(end, earth_end_s, "impact time");
    const auto halfway = earth.sample(earth_end_s / 2);
    close_time(halfway.time_s, earth_end_s / 2, "half flight time");
    close(halfway.height_m, 30, "half flight height");
    close(halfway.velocity_m_s, -14.007141035914502, "half flight velocity");
    for (const auto& step : {earth.advance(end / 2, end / 2), earth.advance(2.8, 0.1)}) {
        require(step.contact, "missing contact");
        check_impact(step.state);
        const auto repeated = earth.advance(step.state.time_s, 0.5);
        require(!repeated.contact, "duplicate contact");
        check_impact(repeated.state);
    }
    require(!earth.advance(1, 0).contact, "zero step");
    close_time(earth.advance(1, 0).state.time_s, 1, "zero step time");
    const FreeFall space(40, 0);
    require(!space.impact_time_s(), "zero gravity event");
    const auto still = space.advance(0, 1000);
    require(!still.contact, "zero gravity contact");
    close_time(still.state.time_s, 1000, "zero gravity time");
    close(still.state.height_m, 40, "zero gravity height");
    close(still.state.velocity_m_s, 0, "zero gravity velocity");
}

void contact_between_samples() {
    const FreeFall earth(40, 9.81);
    // At 2.854 s the closest desktop sample is already the contact row.
    const auto airborne = earth.advance(0, 2.854);
    require(!airborne.contact, "contact before the physical crossing");
    close_time(airborne.state.time_s, 2.854, "airborne time");
    close(airborne.state.height_m, 0.04722502, "airborne height");
    close(airborne.state.velocity_m_s, -27.99774, "airborne velocity");

    const double t = airborne.state.time_s;
    const auto arrival = earth.advance(t, earth_end_s - t);
    require(arrival.contact, "missing contact after remaining flight time");
    check_impact(arrival.state);
    const auto later = earth.advance(arrival.state.time_s, 0.1);
    require(!later.contact, "repeated contact after arrival");
    check_impact(later.state);
}

void consecutive_steps() {
    const FreeFall earth(40, 9.81);
    double t = 0;
    for (int i = 1; i <= 30; ++i) {
        const auto step = earth.advance(t, 0.1);
        require(step.contact == (i == 29), "only step 29 should emit contact");
        t = step.state.time_s;
        if (i < 29) {
            close_time(t, i / 10.0, "step time");
            require(step.state.height_m > 0, "ground reached early");
        } else {
            check_impact(step.state);
        }
    }
}

void invalid_inputs() {
    const FreeFall earth(40, 9.81);
    rejects([] { FreeFall(0, 9.81); });
    for (double bad : {-1.0, std::numeric_limits<double>::quiet_NaN(),
                       std::numeric_limits<double>::infinity()}) {
        rejects([&] { FreeFall(bad, 9.81); });
        rejects([&] { FreeFall(40, bad); });
        rejects([&] { (void)earth.sample(bad); });
        rejects([&] { (void)earth.advance(0, bad); });
        rejects([&] { (void)earth.advance(bad, 0); });
    }
}
}  // namespace

int main() {
    try {
        trajectory();
        contact_between_samples();
        consecutive_steps();
        invalid_inputs();
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n';
        return 1;
    }
}
