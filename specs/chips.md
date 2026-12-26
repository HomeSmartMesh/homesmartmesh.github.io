# Chips and boards

Status: Draft

A reference of the microcontrollers and boards the maintainer uses. It answers three questions: which chip fits an idea,
is there already a board with it, and what is lost with another one. It is not a finder for everybody, and its name says so.

## Three levels

| Level | Address | Filters | Links to |
| --- | --- | --- | --- |
| Chips | `/chips/` | Core, radio, peripherals, pins, sleep current, RAM | Boards |
| Controller boards | `/boards/` | Chip, radio, display, buttons and sensors, power, display size | Chip and projects |
| Projects | `/` | As in [explorer](explorer.md) | Boards |

Computers, devices and loose components are neither chips nor boards here. They stay parts of a project.

## Requirements

- **CHB-01** Only chips on a board that was used are listed at first. Others are added with a checkbox, and are named when they
  would fit.
- **CHB-02** On a wide screen the filters take two lines: one-click starting points, then drop-downs with several choices, one or
  two sliders and a visible button that resets all of them.
- **CHB-03** The RAM slider is in the head of the table, above the RAM bars, with the same scale.
- **CHB-04** The table is framed, with the supplier in the first column. A filter never changes the order.
- **CHB-05** A row says why it does not fit. With three or more wishes, a row that lacks only one stays bright.
- **CHB-06** An unknown value is shown as "Not confirmed" and never hides a row.
- **CHB-07** Two or three chips or boards can be compared. Only the rows that differ are shown.
- **CHB-08** Each chip and controller board has a page under `/parts/`, with a block diagram drawn from the data. Missing blocks
  stay in their place, dashed. No picture of a supplier is copied.
- **CHB-09** Facts come from the maker's current document, with a link and the date it was read. Unknown values are `null`.
- **CHB-10** Extension boards run no program. They are a simple list that links to projects, without filters.
- **CHB-11** Filters and comparison are in the address, as in EXP-03. Without JavaScript the tables and links work.

## Meaning of the values

- Flash has no slider. On most ESP32 chips it can be added outside, so a slider would hide chips that fit.
- Companion cores are not counted as main cores. They range from a very small helper to a complete Arm core.
- Sleep current is with a clock running, so that the chip wakes itself. For ST this is Standby at 3.3 V, and at 3.6 V for the
  STM32F411. The values of the F1 chips are with the internal slow clock.
- A USB port that only programs the chip and passes text is not a USB device.
- SPI counts leave out the ports that ESP32 chips need for their own flash.
- Prices are left out, because they would be wrong within weeks.
