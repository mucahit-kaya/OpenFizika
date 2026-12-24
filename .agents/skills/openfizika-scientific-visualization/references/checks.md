# Scientific visualization acceptance criteria

## Plot checks

For x in [a,b] and viewport [left,right], use left + (x−a)(right−left)/(b−a). Invert the vertical coordinate once for a downward screen axis. Handle constant domains without division by zero. Show missing samples as gaps. Preserve visible extrema during decimation. Export original samples in SI units with unambiguous headers.

Use blue for height and green for speed. Label seconds on each time axis. Show elapsed model states with solid lines, forecasts with dashed lines and observations with distinct markers. A forecast may be hidden for a prediction exercise. Draw trail points at equal simulation time intervals. Use a documented arrow scale and disclose clipping.

## Verification

A deterministic cursor must select the same state and timestamp as both plots. Allow 0.5 CSS px rounding for a direct mapping test. Document different budgets for interpolated or raster comparisons. Verify axes at high pixel density and after resizing. For screen readers expose the active numerical values without announcing every frame.
