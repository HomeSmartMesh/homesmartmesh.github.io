# Two sensor tags, and no Trick Tracker

Status: Done

Covers: DAT-01, DAT-07, CHB-01

The maintainer corrected three things on 2026-12-27.

## Tasks

- [x] Simple Mesh SensorTag: the maintainer's own board, built with ready-made modules. The Thread SensorTag came after it
- [x] Thread SensorTag: one complete board. Hardware by [Informaticore](https://github.com/Informaticore), first firmware and
      the rest by the maintainer. The new firmware and the Home Assistant integration are mentioned, but not used here
- [x] Boards page: the Thread board has Informaticore as its maker, and the BME280 module leads to the tag that carries it
- [x] Trick Tracker removed: it was the project of somebody else, an idea without proof that it was built. An id is permanent
      (DAT-07), so this is an exception that the maintainer decided. The id is not used again
- [x] Two public pictures of Trick Tracker deleted from the photo storage. The originals are kept in Drive and in the photo tool

## Sources

The name Informaticore comes from the old page of the tag and from the history of the hardware repository. The first
firmware is under the tag `v1-legacy` there, and in `sdk-hsm-sensortag`.

## Evidence

| Requirement | Result |
| --- | --- |
| DAT-01 | `npm run check` builds 127 pages, two less than before, with links and basics checked |
| CHB-01 | Boards page and the four changed pages have no sideways scrolling at 1280 and 390 px |
