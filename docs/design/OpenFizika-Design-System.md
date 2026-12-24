# OpenFizika design system

## Experiment layout

Use one laboratory layout across experiments. Place the scene in the centre, group its inputs on the left and align its measurements on the right. Keep all three visible together whenever space permits so learners can see how changing an input affects the motion and the measurements.

### Responsive layout

| Available width in CSS pixels | Arrangement |
| --- | --- |
| 1101 and wider | 95% width capped at 1640 px. Left 22% with a 274 px minimum, centre takes remaining space, right 30% with a 330 px minimum. Use 14 px gaps. |
| 801–1100 | Scene and measurements side by side, with 42% for measurements. Place controls below in three groups. |
| 800 and narrower | Stack the scene, controls and measurements. Repeat time, height and speed above the scene. Keep one shared simulation state. |

Board mode raises the side minima to 292 and 358 px. If the scene would have less than 360 px in a multi-column layout, switch to the next narrower layout early. At low heights move secondary controls below the scene. Keep play and pause reachable while observing motion. Allow vertical scrolling and text wrapping. Never crop labels to force a desktop layout.

Use a compact header with the application identity, experiment navigation, board mode and theme. Place one prominent action in the playback strip. Give pause the same location and target size as play. Use rounded grouped panels with quiet separators. Reserve saturated colour for interactions, the object under study and labelled measurements.

## Visual foundations

Load the [shared design tokens](openfizika-tokens.css) once at the application root. Set `data-theme` to `light` or `dark` and `data-board` to `true` or `false` independently on the document element.

| Element | Standard | Board |
| --- | --- | --- |
| Body, at default root size | 16 px | 19 px, 17 px on narrow screens |
| Minimum control target | 46 × 46 CSS px | 60 × 60 CSS px |
| Group radius / inner padding | 16 px / 14 × 16 px | Same, let content grow |
| Measurement figures | Tabular numerals, visible units | Larger where space allows, wrap groups first |

Use system UI type and Lucide icons with text labels for primary actions. Use visible focus outlines and a second cue for selected states. Divider colours are decorative. Use a stronger edge or text when colour carries meaning. Respect reduced motion for interface transitions. Start experiments only on user action.

## Shared components and behaviour

| Component | Contract |
| --- | --- |
| LabShell | Own responsive placement and preferences. Moving a panel must preserve the experiment clock. |
| ParameterGroup | Group related physical inputs. Keep visual overlays separate from physics inputs. |
| QuantityControl | Show label, current value, unit, bounds, slider and step buttons. For free fall use 1–50 m in 1 m increments. Provide keyboard and tap alternatives to dragging. |
| ExperimentScene | Map physical coordinates to display coordinates. Capture the active pointer during a drag and release on cancellation. Allow page scrolling outside the drag target. |
| PlaybackBar | Play, pause, reset, advance 0.1 s and choose 0.25×, 0.5×, 1× or 2×. Clamp at the endpoint. Replay starts at zero. |
| Timeline | Seeking pauses playback. Update the object, numbers and every graph from one time value. Provide a keyboard-accessible range with a time label. |
| MeasurementStrip | Display time and relevant quantities in SI units. Localise decimal punctuation for EN, TR and DE. Keep internal values unrounded. |
| ScientificPlot | Label quantity and unit, use seconds on the horizontal axis, provide numerical readouts and align time cursors across graphs. |

Changing the planet or starting height pauses and resets elapsed time. Changing the zoom, theme, board mode, overlays or playback rate preserves elapsed time. Pause when the document becomes hidden. A paused scene must have no continuous animation loop.

## Free fall reference

Start at 40 m on Earth, at rest, without drag. Use positive height upwards. Gravity magnitudes in m/s² are 9.81 for Earth, 1.62 for the Moon and 3.71 for Mars.

- Height h = max(0, h₀ − gt²/2). Plot in blue.
- Speed v = gt. Plot in green. The velocity arrow points downwards. Signed vertical velocity is −gt.
- Stop at t = √(2h₀/g). Display the speed immediately before contact. Do not extrapolate below ground.
- Use equal simulation-time intervals for trail dots across playback rates. Scale arrow length consistently within the scene and keep its direction visible near contact.
- Use the same time domain in both charts. Solid lines show elapsed model states. Dashed lines show the future model trajectory. Both come from the same model. Experimental samples, if added, require separate markers and a legend.

## Implementation boundary

Use Svelte 5, TypeScript, Bits UI, custom CSS and Lucide for the planned application. Prefer a native control or existing shared component before adding a dependency. Start with SVG for scenes and charts. Consider Canvas for denser scenes only after profiling. Keep the mathematical model independent of Svelte and screen coordinates. The [desktop architecture](../decisions/ADR-002-desktop-architecture.md) assigns physics to C++20 and session control to Rust and Tauri 2. Use Python for [independent validation](../decisions/ADR-004-scientific-validation.md).

## Acceptance checklist for implementation

- [ ] At 390 × 844, 800 × 600, 1024 × 768, 1366 × 768 and 1920 × 1080 inspect both themes and board mode. Check for scroll traps, hidden controls and horizontal overflow.
- [ ] With touch, mouse and keyboard, adjust height, switch planets, seek, step, reset and replay. Verify pointer cancellation and visible focus.
- [ ] At 40 m on Earth, seek to 1 s. Expect 35.095 m and 9.81 m/s before display rounding. At impact expect 2.86 s and 28.01 m/s to two decimals.
- [ ] At half the flight time, height is 75% of launch height and speed is 50% of impact speed. Verify both cursors after a theme change.
- [ ] Verify EN, TR and DE labels at enlarged text sizes. Keep graph meaning legible without colour.
- [ ] Record real board model, resolution, scaling, frame timings and input behaviour before claiming classroom hardware support.

These checks are release criteria. The design decision establishes the target and does not certify device compatibility.
