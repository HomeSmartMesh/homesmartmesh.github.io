# Indoor positioning page explains ultra-wideband

Status: Done

Covers: PAG-02, PAG-04, PAG-05, PAG-06, PAG-14, PAG-15, DES-02, DES-03, DES-05

The site has no page about the protocol itself any more. The maintainer asked for its content on the project page, with animations
of the concept, for the same curious hobbyists as on the Home Automation page.

## Tasks

- [x] Animation of two-way ranging: three messages, two clocks, and the result from two or three messages
- [x] Simulation of a pulse in a room with walls, for a narrow and a wide radio, with an obstacle
- [x] The same effect really measured, redrawn from the notebook
- [x] Simulation from distances to a position, with four ways to place the anchors
- [x] Lessons with the real test, the repeated distances, the timing and the common start signal
- [x] Design decisions, and other ways to measure among the closed extras
- [x] Deployed and looked at on the live site

## Sources

- Formula, waits of 1000 UWB microseconds, antenna delay 16436, planned sending time, start signal and turns:
  `subsys/meshposition` and `samples/06_uwb_node_sm` in `nRFMesh/sdk-uwb-zephyr`.
- Received pulse: `py_serial/uwb_cir.ipynb` in `HomeSmartMesh/mesh_position`. The numbers were read from its plot. Three of them
  agree within 2% with the values fpAmp1 to fpAmp3 that the chip reported for the same message.
- Spread, medians and 11 missing of 800 distances: `ranging_square.ipynb` in the same repository. Least and most were read from
  the histograms, the medians are printed there.
- Tape and radio distances, 6.195 ms, 3.644 ms, 132 µs and 11.296 ms: page "Ultra Wide Band" of the old site and its picture of the
  logic analyser. Hint about slow tags: page "UWB DWM1001 dev".
- Channel 5 at 6489.6 MHz, 499.2 MHz wide, clock tolerance ± 20 millionths: DW1000 data sheet. One memory cell is
  1 / (2 x 499.2 MHz): Qorvo forum.
- Calculated here: the two positions of the real test and their 10 cm, the error from two messages, both simulations.

## Open

- The antenna delay as the reason for the constant errors is a likely explanation, not a measured one. The page says so.
- The side lengths of the square with 100 measurements were not noted.

## Evidence

| Requirement | Result |
| --- | --- |
| PAG-05, DES-02, DES-03 | Looked at in light and dark at 1280 px and in light at 390 px, no sideways scrolling, no script errors |
| PAG-06, DES-05 | All three show a finished example without JavaScript at 360 px. With reduced motion none starts by itself |
| PAG-15 | Each simulation is labelled with its assumptions |
| DES-04 | Receiver and tag can be moved with the arrow keys |
| Live site | At 390 px all three animations start in view, the photo loads, no script errors |
