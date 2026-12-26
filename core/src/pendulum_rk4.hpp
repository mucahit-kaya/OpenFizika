#pragma once

#include <array>

namespace openfizika::detail {

// Internal kernel shared with the unfurled convergence test. Time is tau = sqrt(g/L) t.
using Phase = std::array<double, 2>;
Phase pendulum_step(Phase state, double step);

}  // namespace openfizika::detail
