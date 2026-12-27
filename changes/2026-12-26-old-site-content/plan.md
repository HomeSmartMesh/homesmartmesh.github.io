# Content of the old website

Status: Done

Covers: DAT-01, DAT-03, DAT-08, PAG-08, PAG-10, CHB-01, EXP-01

The maintainer asked to go through all pages of the old website and add what the new one does not have yet, in the new
structure, without a copy of each page and without what does not make sense.

## Tasks

- [x] Read every page of the old website and compare it with the new one
- [x] Six projects that were missing: Home in 3D, Rover Balance, Robot Vacuum, Sound Experiments, Time-lapse Camera and
      Trick Tracker
- [x] Field notes for topics: Simple Mesh, Thread, Ultra-wideband, Zigbee, and new ESP-NOW and Zephyr
- [x] More depth in nine existing projects
- [x] Pins of six more boards or projects

## Where each old page went

| Old page | On the new site |
| --- | --- |
| Home Automation, its app and Real Issues | Project, now with the battery story, valve numbers, rules for beginners and older helpers. Topic Zigbee |
| Raspi IoT (archive) | Home Automation: history, older helpers and a link to the programs |
| Home 3D, Web Three Interface | New project Home in 3D |
| Retro Light | Project, now with two lessons |
| NFC Whale, its case and reader | Project, now with how its shape was found |
| Voronoi, two pages | Project, now with what the editor can do and why cells follow the outline |
| House, Kayak Trailer, Shelf, Switch Covers, Handbag Hanger, ESP32 Remote | Projects, were complete |
| Rovi, control board, power board | Project, now with the ideas for a power board and the depth camera |
| Rover Balance, Roborock, Sound (archive) | New projects |
| Simple Mesh (archive) | Topic with field notes. Commands of the gateway are with the nRF52832 UART dongle |
| Thread, Zigbee, Ultra Wide Band | Topics with field notes. The distance measurements are with Indoor Positioning |
| ESP-NOW, ESP-MESH | New topic with field notes |
| Zephyr | New topic with field notes |
| Timer Camera | Board, and new project Time-lapse Camera |
| Trick Tracker | New project, [taken off again](../2026-12-27-sensor-tags/plan.md) on 2026-12-27 |
| Both sensor tags, DWM1001, DWM3001, USB dongle | Projects and boards, now with power and battery life |
| Round display, wall display, UART dongle, ESP32-S2-Saola, ESP32-C3-DevKitM | Boards, now with pins |
| All other ESP32, nRF5x, STM32 and RISC-V pages, datasheets | Chips and boards |
| Thermostat Control | Project ESP32 Remote |

## Left out on purpose

- Installation guides, build commands and logs of 2018 to 2021. They are out of date, and the makers keep current ones.
- Block diagrams and memory maps from datasheets. The chip pages have the values that help to choose.
- Links to shops, lists of standards, and the survey of ultra-wideband software of 2021.
- Firmware files to download. The repositories have the source.
- Lists of supported lamps, and how to register at a Hue bridge.

## Choices made on the way

- Know-how that belongs to no single project is stored with its topic, not in a new kind of page. This is the entity "Note"
  of the data model.
- The trouble with Zigbee is told once per place: what happened at home is with Home Automation, what helps anybody is
  with the topic.
- The six new projects show 14 pictures of the old website, approved by the maintainer. The two videos of Rover Balance are public on
  YouTube, and their still pictures come from there, as with Rovi.
- Pins were compared with a second source: the display boards with HomeDing, the UART dongle with its firmware, the
  Espressif boards with Espressif, Trick Tracker with its schematic.
- The old demo of Home in 3D is offline (404), so its page links to one of the twelve smaller demos.
- The chat program of the robot vacuum is described as on the old page. The published code only shows the menu.

## Evidence

| Requirement | Result |
| --- | --- |
| DAT-01 | `npm run check` builds 129 pages, with links and basics checked |
| DES-03 | No sideways scrolling at 1280 and 390 px on 16 changed kinds of pages |

## Gaps

In [open points](../../OPEN-POINTS.md): the state of the new projects today, and the length of the two videos,
which YouTube did not give.
