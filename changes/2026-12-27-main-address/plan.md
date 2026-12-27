# Main address

Status: Done

Covers: EXP-03, EXP-08, VIS-06

The maintainer asked to give this site the main address, to keep the old one on a path for some time, and to link both to
each other. See D-14 in [decisions](../../specs/decisions.md).

## Tasks

- [x] Build for the root of the domain, with a link to the classic website at the bottom of each page
- [x] Forwarding pages for `/smart-home-projects/` with filters kept, and for the pages of the classic website
- [x] Links and pictures that this site takes from the classic website point to `/classic-website/`
- [x] The photo tool looks at the live pages at the new address
- [x] Rename the two repositories, and publish both
- [x] Check the live pages

The clones on the maintainer's computers, and the update of the photo tool on silent, are a separate piece of work.

## Choices

- Each site keeps its own repository and deployment. The names decide the addresses: `homesmartmesh.github.io` for the root
  and `classic-website` for `/classic-website/`. The other way was one deployment that builds both sites, which needs a key that one
  repository uses to start the other.
- An address that both sites have, such as `/projects/home-automation/`, opens the new page. All others of the old site open the
  same page under `/classic-website/`, because that is what the link was about.
- Undo: rename both repositories back, and revert this change and the one in `classic-website`.

## Evidence

Checked online on 2026-12-27, after both deployments.

| Requirement | Result |
| --- | --- |
| VIS-06 | 994 addresses of both sites answer 200: every file of this site, and the pages, models and public files of the classic one |
| EXP-03 | `/smart-home-projects/?topic=zigbee` opens `/?topic=zigbee` in Chromium |
| EXP-08 | The forwarding pages also carry a refresh that needs no JavaScript. All 145 old page addresses lead to their page |
