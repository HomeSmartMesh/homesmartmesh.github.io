# The site, electro-context and the project repositories

A proposal, not decided yet. It answers how the site can serve visitors and also help its maintainer to see
the state of everything, think about the next step, and get to a schematic quickly.

![Project repositories hold the detail, electro-context connects them, the site gives the overview and the short way to the detail](diagrams/site-and-repositories.svg)

## Three uses, one page

| Use | Who | What it needs | Where on the page |
| --- | --- | --- | --- |
| Look | Anyone, also without technical knowledge | Photos, a short story, something to try | From the top, as today |
| Think | The maintainer, and curious makers | State, the reason for it, next ideas, what replaced it | Directly below the facts |
| Work | The maintainer at the desk, and technical visitors | Schematic, pinout, wiring, datasheet, commands | A page of its own, behind one button in the first screen: **Schematics and pins** |

A visitor who only wants to look never has to read a pin number. Someone with a soldering iron gets there
with one click, and from there to the exact file in the repository with one more.

## What lives where

The question that decides: **how often does it change, and who needs it?**

| Content | Lives in | The site shows |
| --- | --- | --- |
| State, reason, next ideas | This site, in the project's data file | All of it |
| Photos | This site | All of them. Repositories keep to diagrams, with rare photos |
| Schematic, pinout, wiring | Own design: with the design files. Bought board: at its maker | The drawing itself, large and zoomable, with a link to its source |
| Commands, build and flash steps, code | The project's repository | A link to the exact section |
| Measurements, protocols, troubleshooting | The project's repository | The result in one sentence, and a link |
| Decisions across repositories, plans | electro-context | Nothing, or a link |
| Addresses, host names, keys | Private | Never |

So nothing is written twice. The one exception is a drawing, because a drawing one click away is worth a
copy. It changes rarely, and it names its source and version.

## Example: Rovi at the desk

Built on 2026-12-26 as the first example, see [Schematics and pins of Rovi](https://homesmartmesh.github.io/smart-home-projects/projects/rovi/schematics-and-pins/).
The facts come from drawings and notes that were spread over the old site and the repositories:

| Sheet | Exists today |
| --- | --- |
| Motor control board, full schematic V3.0 | Made by Yahboom, copy on the old site. Pins are tables, and the drawing is on the page |
| Power: 12 V battery, power bank, USB hub | Diagram on the old site |
| ROS 2 packages and topics | Diagram on the old site, more in `rovi_ros_ws` |
| Start commands | `rovi_ros_ws`, README |
| Depth camera: USB ids and driver notes | `rovi_ros_ws`, `docs/` |
| Display firmware | `robot_serial_display` |

## Which other projects have sheets already

| Project | Schematic or pinout that exists |
| --- | --- |
| Thread SensorTag | Schematic, board drawing, sensor addresses and pins |
| Simple Mesh SensorTag | Schematic, both sides of the board |
| NFC Whale | Wiring of both versions |
| Indoor Positioning | Schematic of the DWM1001 board |
| Retro Light | Signal chain, cut of the mains wave, control wires |
| Solar FireBeetle, ESP32 Remote | Pins of their boards, on the part pages |
| Dongle Programmer | Debug contacts and LED pins of the dongle |

A board that several projects use, such as the ESP32-C3, gets its sheet on its part page. Every project with
that part links to it, so the pinout exists once.

## The overview for thinking

A second view of the start page, next to the photo wall: all projects in columns by state, without photos.

| Being built | In use | Sleeping | Deprecated |
| --- | --- | --- | --- |
| Rovi | Home Automation, Retro Light, … | Thread SensorTag, ESP32 Remote, … | LED Panel, Motor Test Bench, … |

Each entry has its next idea in one line. The view can also show which ideas belong together. For example
"e-ink remote", "a dashboard of buttons" and "tags instead of buttons" are three answers to one question:
how to control the home without a phone.

## How the agents keep it true

1. electro-context keeps a map file for some projects already (`project.yaml`). Each one gets the address of
   its page here, instead of the old article. The project's data file here names its repositories.
2. When a plan in electro-context ends, one more check: did the state, the reason, the next idea or the wiring
   change? If yes, the agent updates the data file here.
3. An idea from a talk about the site goes into the data file. When it becomes real work, it becomes a plan in
   electro-context.
4. A script compares both sides: links that no longer work, and repositories that changed long after their page
   was checked. It only reports.

## Steps

1. States, reasons and next ideas for all projects. **Done on 2026-12-26.**
2. Rovi gets **Schematics and pins**, as the first page to try the idea on. **Done on 2026-12-26.** Small changes follow little by little.
3. The overview by state.
4. The sensor tags and the NFC Whale. **Done on 2026-12-26.** Indoor Positioning, Retro Light and
   Dongle Programmer. **Done on 2026-12-26.** The shared boards ESP32-C3, M5 Atom Lite,
   TTGO T-Display and FireBeetle. **Done on 2026-12-26.**
5. The connection to electro-context, in both directions.

Each step goes online alone, so it can be changed after seeing it.

## Points to decide

They are asked one at a time, see [open points](../OPEN-POINTS.md).

- Does the split in "What lives where" fit?
- Should every idea be public? The site has no private area. An idea that should stay private would live in a
  private place, because electro-context is public too.
- Drawings of bought boards: **decided**, they are shown on the page, with a link to the maker.
