# Data

![A project points to topics, parts, photos, 3D models and links](diagrams/data-model.svg)

A project is one small YAML file. Everything it refers to has its own record, so "ESP32" is written once
and every project that uses it can be listed. Rules: [data model](../specs/data-model.md).

## Proposed folders

```text
data/
  projects/nfc-whale.yaml     one file per project
  photos/nfc-whale.yaml       the photo records of that project
  models/house.yaml           one file per 3D model
  parts.yaml                  boards, sensors, motors
  topics.yaml                 technologies and protocols
src/
  stories/nfc-whale.astro     only for lead projects
```

## Why files and not a real database

| | YAML in git | Hosted database |
| --- | --- | --- |
| Cost and upkeep | None | An account, backups, updates |
| Work with an agent | Reads and edits it directly | Needs access and credentials |
| History and undo | Built in | Must be added |
| Limit | Fine for hundreds of projects | Needed for thousands or for visitor input |

The site has tens of projects and no visitor input, so files are enough. The build also publishes the
whole database as one JSON file, which keeps a later move possible.

## New compared with the specs

The **3D model** is not an entity in the specs yet. It is open question Q-08 in the
[decisions](../specs/decisions.md).
