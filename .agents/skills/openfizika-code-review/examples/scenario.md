# Worked scenario

## Invoke

`$openfizika-code-review Review a patch replacing signed vertical velocity with absolute speed in a snapshot.`

## Expected work

Inspect consumers first. With upward-positive coordinates at t=1 s on Earth, a signed velocity field must contain −9.81 m/s. If the vector reverses because the field now holds +9.81, report P1 and add a signed assertion to the proposed test.

## Negative control

An absolute value used only in a clearly labelled speed readout is physically correct. Do not report a sign bug there.
