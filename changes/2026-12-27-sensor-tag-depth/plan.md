# More depth for the two sensor tags

Status: Done

Covers: PAG-02, PAG-04, PAG-05, PAG-06, DES-02, DES-03, DES-05

The maintainer found both pages too thin and asked for the network and its packets as an animation, a drawing of the parts, the
path of the values, and the power measurements in the open.

## Tasks

- [x] Simple Mesh: a small network to send messages through, one wake-up as a curve, the power fault, the trace of a message
- [x] Thread: the board with all its parts, the power capture, a battery slider, the path from tag to graph, both tags compared
- [x] No BME280 on the Thread page. The breadboard photo stays off the site, as the maintainer decided
- [x] Shared blocks `Chart` and `Numbers`, and a second place for own blocks after the photos

## Sources

- Curves: read pixel by pixel from the pictures of the old website into `src/lib/captures.ts`. The average of the wake-up
  read this way is 8.8 mA, the Power Profiler showed 8.96 mA.
- Model of the network: `mesh.c` in nRFMesh/nRF52_Mesh. A message starts with the counter at 2, and a repeater lowers it before
  it sends. The places and most numbers of the devices are made up, and the page calls it a model.
- Battery slider: calculated from the measured averages, and the page says so.
- Column 2026 and the 220 mAh: `docs/power-measurements.md` in nrf52_thread_sensortag.
- Range of the light sensor, 0 to 140,000 lux in steps down to 0.0042 lux: the data sheet of Vishay. The old page said 0.036 to
  120,000 lux.

## Evidence

| Requirement | Result |
| --- | --- |
| PAG-05, DES-02, DES-03 | Looked at in light and dark at 1280 px and in light at 390 and 360 px, no sideways scrolling, no script errors |
| PAG-06, DES-05 | Drawings and texts are in the page without JavaScript. With reduced motion the result shows without movement |
