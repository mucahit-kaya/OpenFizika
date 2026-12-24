# Scientific validation

Use the repository virtual environment when present. Use standard-library checks where sufficient. Document any NumPy or SciPy dependency before using it. Keep Python outside the shipped simulation runtime.

1. Derive the reference from the physical contract. Record assumptions, signs, units and an independent formula or numerical method. Identify any shared inputs or code.
2. Define tolerances before comparison. Use absolute units near zero, specify relative scales and reject nonfinite values. Separate event-time error from state error.
3. Compare equivalent timestamps and states. Include an interior point, an endpoint, a limiting case and a negative control. Keep fixtures reproducible and preserve original observations.
4. Use openfizika-physics-validation for independent checks and openfizika-numerical-methods for solver studies. Report the worst discrepancy, variable, time and tolerance.
5. Explain any fixture update with a derivation and a regression test. Never regenerate expected values from the failing implementation. Report missing native data as unverified.
