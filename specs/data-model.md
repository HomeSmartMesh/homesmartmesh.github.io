# Data model

Status: Draft

Files in git are the database. The build checks them and produces the pages and a small index
for the browser. Nothing else holds facts.

## Entities

| Entity | What it is | Examples |
| --- | --- | --- |
| Project | Something that was built | NFC Whale, Rovi, Retro Light |
| Chip | A microcontroller, one file in `data/chips` | ESP32-C3, nRF52840 |
| Board | A controller board with a chip, one file in `data/boards` | M5 Atom Lite, Blue Pill |
| Part | Other hardware used by projects | RPLidar A1, NTAG215 |
| Topic | A technology or protocol | Zigbee, Thread, ROS 2, NFC |
| Photo | A picture with its meaning | see [photos](photos.md) |
| Note | Know-how that is not one project, stored with its topic | Thread field notes |

## A project, as an example

```yaml
id: nfc-whale
title: NFC Whale
line: Put a figurine on the whale and the phone plays its song.
domain: [toys, electronics]
status: finished        # idea | building | in-use | finished | sleeping | deprecated
level: lead             # lead | standard | small
parts: [m5-atom-lite]
topics: [nfc, bluetooth, 3d-printing]
cover: nfc-whale/owl-on-the-whale
links:
  - { kind: code, url: "https://github.com/ESP32Home/nfc-reader" }
related: [home-automation]
```

The values illustrate the format and are not checked project data.

## Requirements

- **DAT-01** Each entity has a schema. The build fails on an unknown field, value or reference.
- **DAT-02** Links between entities are stored once. The reverse is derived, so a part lists the
  projects that use it. A project names its board, and the board names its chip.
- **DAT-03** Filter values come from controlled lists. A new value is added on purpose.
- **DAT-04** Only id, title, line, domain, status and cover are required. The site hides missing
  fields instead of showing empty ones.
- **DAT-05** Facts are data. Long explanations belong to the project page, not to YAML strings.
- **DAT-06** The database is public as the YAML files in the GitHub repository, which the footer links to. The site has no
  second copy of it.
- **DAT-07** An id is permanent, because it is the address of the page.
- **DAT-08** Field notes belong to a topic, as short texts and tables that open on demand, with links. A topic with field
  notes has a page even if no project uses it. Notes about one project stay with that project.
