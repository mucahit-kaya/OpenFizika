# Core engineering

- Keep C++20 models usable without a window, webview, Python or Rust runtime. Expose domain values and explicit units. Translate pixels and localized strings outside the core.
- State the coordinate system, valid inputs, initial state, forces and stop events. Distinguish signed velocity from speed. Document invalid input and zero-gravity behaviour.
- Use double precision by default, value semantics and RAII. Make ownership and failure paths explicit. Avoid unmeasured optimization, relaxed floating-point flags and unnecessary abstractions.
- Separate simulation time, integration steps, output sampling and display refresh. Handle a terminal event exactly once. Test a step that crosses the event.
- Test ordinary, limiting and invalid inputs. Use independent expected values. Check solver order on smooth solutions using openfizika-numerical-methods as appropriate. Explain error budgets and units.
- Use existing CMake targets and CTest when present. Record the compiler and build type for performance claims. Leave independent Python oracles and reference results to validation.
