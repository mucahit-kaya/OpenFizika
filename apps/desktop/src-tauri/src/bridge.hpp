#pragma once

namespace openfizika::desktop {
struct Sample;
struct Step;

double impact_time_s();
Sample sample(double time_s);
Step advance(double time_s, double dt_s);
}  // namespace openfizika::desktop
