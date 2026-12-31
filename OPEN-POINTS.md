# Open points

What is still missing on the site, and how the maintainer and the agent fill it together. The maintainer
brings facts, ideas and descriptions. The agent turns them into pages.

## How we work

1. The agent asks one question at a time, in the chat, starting with the one that improves the site most.
2. The maintainer answers in any form: a few words, a story, a photo, a link. New ideas are welcome at any
   time and in any order.
3. The agent writes the answer into the project's data file, runs `npm run check`, publishes, and shows the
   changed page.
4. The point moves to [Answered](#answered), and the next question follows.

Rules for the agent:

- Take the maintainer's facts as they are. Write them in the style of the site, and add nothing to them.
- "I don't know" and "skip" are answers. The point is closed and the page stays without that fact.
- A new idea becomes a point here at once, so it is not lost, even if it is built later.
- An idea that changes how the site works, and not only its content, goes through [WORKFLOW.md](WORKFLOW.md)
  as a change.
- A general decision goes to [decisions](specs/decisions.md), not here.
- This file is public. Private details from an answer stay out of it.

## Next question

**OP-04**

## All projects

| ID | Question | What it improves |
| --- | --- | --- |
| OP-02 | In which year did these start? Kayak Trailer, House Model, Wall Switch Cover, Under-desk Shelf, Dongle Programmer, Handbag Hanger, Cable Clips, Wire Spools, Charging Cable Holder, Icon Buttons | The line below each title |
| OP-03 | Are these start years right? They come from repository dates: LED Panel 2018, Simple Mesh SensorTag 2018, Motor Test Bench 2019, ESP32 Remote 2020, Voronoi Shapes 2020 | Correct facts |
| OP-04 | Which projects should be large on the start page, and in which order? | The first impression |
| OP-07 | Should some ideas stay private? | What goes on the pages |
| OP-32 | Are there STL files of the NFC Whale, the Kayak Trailer, the Icon Buttons, the Cable Clips, the Wire Spools and the battery box of Indoor Positioning? The models repository has none, or only a Fusion 360 file | More things to turn in 3D |
| OP-05 | Which project is missing completely? The old website is covered since 2026-12-26 | The collection |
| OP-34 | Are there photos of more Voronoi pieces, printed or cut? The gallery has only two | The [gallery](docs/gallery.md) of the Voronoi page |

## By project

| ID | Project | Question |
| --- | --- | --- |
| OP-10 | NFC Whale | Who plays with it, and what surprised you when they did? |
| OP-11 | House Model | Why did you build this house, and how long did it take? |
| OP-12 | Rovi | What should it do in the end? What is the tower that turns and tilts for? |
| OP-13 | Home Automation | Which rule do you notice most in daily life? |
| OP-14 | Retro Light | Where did the beam come from? |
| OP-15 | Kayak Trailer | How far has it rolled, and does the second version hold? Can the models be shared? |
| OP-17 | Motor Test Bench | Which motor is it? |
| OP-18 | Indoor Positioning | What could wake it up again? |
| OP-19 | LED Panel | How many LEDs does it have, and what does it show? |
| OP-21 | Under-desk Shelf | What stands on it? |
| OP-22 | Cable Clips, Wire Spools, Charging Cable Holder | Can the models be shared for printing? |
| OP-23 | Failed Prints | Which failure taught you the most? |
| OP-29 | Time-lapse Camera | What did it watch, and is it still in use? |
| OP-30 | Robot Vacuum | Why did it stop: the robot, or the software? |

## Chips and boards

| ID | Question | What it improves |
| --- | --- | --- |
| OP-26 | What do these boards have? Buttons and power of the TTGO T5, the wall display and the round display, power of the ESP32 D1 Mini, buttons of the nRF52832 UART dongle and the FireBeetle | "Not confirmed" on the boards page |

Facts that no maker's document gave: most details of the ESP32-H4, the sleep memory of the ESP32-C61, the sleep current
of the K210, and the CoreMark of the STM32 chips, nRF54L15, ESP32-H4 and K210.

## Ideas

Ideas for one project are in its data file, as `next`, and show on its page. Ideas across projects:

- **Control the home without a phone.** An e-ink remote, a dashboard of buttons, or tags and figurines as with
  the NFC Whale. Which use fits which?
- **A site for thinking.** See the state of all projects, and get to schematics and pinouts in one click. See the
  [proposal](docs/site-and-repositories.md).

## Answered

| ID | Point | Answer | Date |
| --- | --- | --- | --- |
| OP-33 | Thread SensorTag: where does the breadboard photo with the BME280 modules belong? | It stays off the site | 2026-12-27 |
| OP-28 | Trick Tracker: was the board made? | No proof of it, it was an idea and the project of somebody else. It is off the site | 2026-12-27 |
| OP-31 | Which pictures of the old website may the six new projects show? | All 14 that were prepared, with the floor map of the robot vacuum | 2026-12-26 |
| OP-25 | Which of the 26 boards do you still have? | Not important now. The maintainer adds it over time | 2026-12-26 |
| OP-27 | Rovi: which of the two chips in the schematic is on the control board? | The STM32 | 2026-12-26 |
| OP-06 | Does the page with schematics and pins of Rovi help at the desk? | More or less. Go on with the next projects, small changes follow. Schematics have to be visible, with pan, zoom and full screen | 2026-12-26 |
| OP-01 | Which projects are still in use? | A new state, sleeping, for projects that are not in use but not given up. Deprecated means replaced, or a reason against it. States and reasons are on the pages | 2026-12-26 |
| OP-20 | Solar FireBeetle: is sleeping right? | No, deprecated. The solar panel is too big for a use at home. A plant sensor on the balcony could bring it back | 2026-12-26 |
| OP-24 | Thread SensorTag: what could bring it back? | Light sensors, longer battery life with the new firmware by Informaticore, and interest in Thread. See the [plan in electro-context](https://github.com/VectorMind/electro-context/blob/main/plans/2026-12/26/thread-sensortag-revival/plan.md) | 2026-12-26 |
| OP-16 | Icon Buttons: what do they control? | Not in use. Aqara buttons do the job, ideas are on the page | 2026-12-26 |
| OP-00 | House Model: can the photo of the real house be shown? | Yes, as it is | 2026-12-26 |
