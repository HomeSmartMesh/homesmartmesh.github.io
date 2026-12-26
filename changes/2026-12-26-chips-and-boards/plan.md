# Chips and boards

Status: Done

Covers: CHB-01, CHB-02, CHB-03, CHB-04, CHB-05, CHB-06, CHB-07, CHB-08, CHB-09, CHB-10, CHB-11, EXP-09, DAT-01, DAT-02, DES-03, DES-08

The maintainer asked for an overview of the microcontrollers used in the projects, tried two mock-ups, and approved the second
one with its three levels: chips, boards and extensions.

## Tasks

- [x] Data for 22 chips and 26 controller boards, checked by the build, and 8 extension boards
- [x] `/chips/` and `/boards/` with filters, comparison and links in both directions
- [x] A page for each chip and controller board, at `/parts/<id>/`
- [x] Projects name their boards. The chips of those boards, and the STM32 family, follow from the data
- [x] Rovi's control board: the maintainer confirmed the STM32

## Evidence

Checked with headless Chrome on the built site.

| Requirement | Result |
| --- | --- |
| Old addresses | All 73 pages of the site before this change still exist, compared by file name |
| CHB-01, CHB-05, CHB-06 | Every starting point gives the expected chips and boards, unknown values are named |
| CHB-02 | Two lines at 1280 px, also with filters chosen in two drop-downs |
| CHB-03 | Slider and bars have the same left edge and width |
| CHB-11 | A copied address restores filters and comparison, the back button undoes a step, and the tables show without JavaScript |
| DES-03 | No sideways scrolling at 1280, 1000, 720, 390 and 360 px on eight kinds of pages |
| DES-08 | About 6 KB of compressed JavaScript |

## Choices made on the way

- NFC Whale is no longer listed on the page of the ESP32, because its boards have the ESP32-C3.
- The boards that the maintainer designed end in `-board`, because their project already has the plain name.
- `/parts/dwm1001/` stays the address of the DWM1001-DEV board, and `/parts/stm32/` the list of all STM32 chips.

## Gaps

Unknown facts are in [open points](../../OPEN-POINTS.md).
