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

**OP-01**

## All projects

| ID | Question | What it improves |
| --- | --- | --- |
| OP-01 | Which of these are still in use, finished or retired? Kayak Trailer, Indoor Positioning, LED Panel, ESP32 Remote, Wall Switch Cover, Under-desk Shelf, Dongle Programmer, Voronoi Shapes, Solar FireBeetle, Motor Test Bench, Handbag Hanger, Cable Clips, Wire Spools, Charging Cable Holder, Icon Buttons | The state filter and the line below each title |
| OP-02 | In which year did these start? Kayak Trailer, House Model, Wall Switch Cover, Under-desk Shelf, Dongle Programmer, Handbag Hanger, Cable Clips, Wire Spools, Charging Cable Holder, Icon Buttons | The line below each title |
| OP-03 | Are these start years right? They come from repository dates: LED Panel 2018, Simple Mesh SensorTag 2018, Motor Test Bench 2019, ESP32 Remote 2020, Voronoi Shapes 2020 | Correct facts |
| OP-04 | Which projects should be large on the start page, and in which order? | The first impression |
| OP-05 | Which project is missing completely? | The collection |

## By project

| ID | Project | Question |
| --- | --- | --- |
| OP-10 | NFC Whale | Who plays with it, and what surprised you when they did? |
| OP-11 | House Model | Why did you build this house, and how long did it take? |
| OP-12 | Rovi | What should it do in the end? What is the tower that turns and tilts for? |
| OP-13 | Home Automation | Which rule do you notice most in daily life? |
| OP-14 | Retro Light | Where did the beam come from? |
| OP-15 | Kayak Trailer | How far has it rolled, and does the second version hold? Can the models be shared? |
| OP-16 | Icon Buttons | What do they control? |
| OP-17 | Motor Test Bench | Which motor is it, and what did you want to find out? |
| OP-18 | Indoor Positioning | What was the plan for it, and how precise was it in your rooms? |
| OP-19 | LED Panel | How many LEDs does it have, and what does it show? |
| OP-20 | Solar FireBeetle | Did the sun give enough power to run it all the time? |
| OP-21 | Under-desk Shelf | What stands on it? |
| OP-22 | Cable Clips, Wire Spools, Charging Cable Holder | Can the models be shared for printing? |
| OP-23 | Failed Prints | Which failure taught you the most? |

## Ideas

None yet. The maintainer's ideas are collected here.

## Answered

| ID | Point | Answer | Date |
| --- | --- | --- | --- |
| OP-00 | House Model: can the photo of the real house be shown? | Yes, as it is | 2026-12-26 |
