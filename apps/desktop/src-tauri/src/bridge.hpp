#pragma once

namespace openfizika::desktop {
struct Model;
struct Sample;
struct Step;

double impact_time_s(Model model);
Sample sample(Model model, double time_s);
Step advance(Model model, double time_s, double dt_s);
}  // namespace openfizika::desktop
