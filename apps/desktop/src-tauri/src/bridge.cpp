#include "openfizika/src/bridge.rs.h"
#include "openfizika/free_fall.hpp"

#include <stdexcept>

namespace openfizika::desktop {
namespace {
const FreeFall& earth() {
    static const FreeFall model(40.0, 9.81);
    return model;
}

Sample copy_state(DropState state) {
    return {state.time_s, state.height_m, state.velocity_m_s};
}
}  // namespace

double impact_time_s() {
    const auto end = earth().impact_time_s();
    if (!end) throw std::runtime_error("This drop has no finite contact time");
    return *end;
}

Sample sample(double time_s) {
    return copy_state(earth().sample(time_s));
}

Step advance(double time_s, double dt_s) {
    const auto step = earth().advance(time_s, dt_s);
    return {copy_state(step.state), step.contact};
}
}  // namespace openfizika::desktop
