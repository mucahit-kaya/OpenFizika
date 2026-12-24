# Worked scenario

## Invoke

`$openfizika-numerical-methods Assess fixed-step RK4 on the unit oscillator at T=1.`

## Expected work

Run python3 scripts/order.py 0.0016 0.0001 0.00000625 --expected 4 from this directory. The illustrative errors give two orders of 4. Replace them with measured values for the actual solver.

## Negative control

Use 0.16 0.04 0.01 with expected order 4. The tool should report order 2 and fail. Zero error makes the ratio undefined.
