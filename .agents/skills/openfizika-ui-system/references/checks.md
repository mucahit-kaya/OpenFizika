# OpenFizika design system acceptance criteria

## Reject generic UI patterns

- Remove an element temporarily. If the learner loses no information, action, orientation or accessibility, leave it out. A hero slogan, fake activity indicator or decorative progress score usually fails this test.
- Group related parameters. Reject nested panels around every label, repeated section headings and equal-weight KPI tiles competing with the experiment. Keep a compact measurement strip.
- Use one clearly dominant playback action. Keep pause in the same position. Avoid duplicated controls unless a responsive layout hides the original.
- Use the shared type scale and tokens. No arbitrary gradients, glow, frosted panels or attention loops. Scene shading is appropriate when it reveals depth or object boundaries. Keep decorative motion off during measurements.
- Confirm that a still image makes the variable, physical object and consequence easy to locate. Test this with a learner before claiming classroom usability.

## Acceptance matrix

Inspect 390×844, 800×600, 1024×768, 1366×768 and 1920×1080. Check wrap points at 800/801 and 1100/1101 px. Repeat with long German labels. Measure actual hit rectangles including the small step buttons. Require both dimensions ≥46 CSS px in standard mode and ≥60 in board mode. Test focus order, pointer cancellation, enlarged text, reduced motion and operation without hover. Keep the scene ≥360 px wide in multi-column layouts or reflow. Mark simulated touch and physical board checks separately.
