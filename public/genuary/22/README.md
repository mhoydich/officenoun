# thermostat · Genuary 22

An 18-second disagreement between two hands and one room. The hands contribute competing setpoints u(t). The room obeys dT/dt = (u(t − 2.5) − T)/0.85. Control input is sampled at 60 Hz and held between samples; each interval uses the exact exponential solution. The initial temperature is the fixed point of a whole period's affine update, so there is no reset or warm-up seam. Arbitrary requested times use the analytic exponential within their sample interval.

At four seconds the hands ask for cooling while the room continues heating. Colored rings retain recent temperatures. Both hands finally rest while the last answer reaches the room. The complete Day 22 Noun has its own clear space below the dial.

Plain static HTML/CSS/modules, local Jost and Office Noun assets, no runtime network calls. Original art and code: CC0 1.0. See `../17/README.md` for shared controls, deterministic capture API and validation limits.
