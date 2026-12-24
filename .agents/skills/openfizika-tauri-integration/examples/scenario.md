# Worked scenario

## Invoke

`$openfizika-tauri-integration Diagnose a ball jumping back to its old position immediately after reset.`

## Expected work

Log run, generation and sequence around reset. Inject a late frame from the prior generation. Assert that the reset state remains at zero, then accept the first valid frame from the new generation.

## Negative control

A sequence-only filter can accept the delayed frame numbered 300 after reset at sequence 0. Keep this reproducer as a regression test.
