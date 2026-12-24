# Worked scenario

## Invoke

`$openfizika-physics-validation Check the Earth drop from 40 m and report any velocity sign error.`

## Expected work

At 1 s expect 35.095 m and −9.81 m/s. At half the flight time expect 30 m. Doubling mass leaves both trajectories unchanged. Compare full precision before rounding for display.

## Negative control

Flip the sign of one velocity sample. The energy identity still holds. The signed velocity assertion must fail.
