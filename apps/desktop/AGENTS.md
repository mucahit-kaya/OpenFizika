# Desktop application

## OpenFizika design system

Follow the [design system](../../docs/design/OpenFizika-Design-System.md) and [shared tokens](../../docs/design/openfizika-tokens.css). Use `openfizika-ui-system` for interface changes and `openfizika-scientific-visualization` for plots.

Keep the experiment visually dominant. Group related controls, use one primary playback action and align plots to the same clock. Remove decorative dashboards, fake scores, repeated headings, unnecessary nested cards and idle motion. Reuse shared components, native HTML or Bits UI before adding a dependency. Discuss the cost of new dependencies.

Check actual hit areas of at least 46 by 46 CSS pixels in normal mode and 60 by 60 in board mode. Provide keyboard and tap alternatives to dragging. Check pointer cancellation, focus, reduced motion and long translations. Preserve the experiment when switching theme, board mode or layout.

## Native boundary

Use openfizika-tauri-integration when changing Rust commands, CXX ownership or IPC. Document units, lifetime, cancellation, errors and stale-frame handling. Keep authoritative physics in the native core. Label browser fixtures and mock data clearly. Do not implement a second production solver in TypeScript.

Check the available frontend build, component tests and native targets separately. Browser automation cannot certify a native webview or physical board. Record which devices and input methods were actually exercised.
