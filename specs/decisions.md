# Decisions

## Settled by the maintainer

| ID | Decision | Date |
| --- | --- | --- |
| D-01 | New repository `smart-home-projects`, independent of the old website and its template | 2026-12-24 |
| D-02 | No Markdown as website content | 2026-12-24 |
| D-03 | Projects behave like a filterable database with several ways to see them | 2026-12-24 |
| D-04 | Table of contents only when needed | 2026-12-24 |
| D-05 | Photo management is a first-class part of the site | 2026-12-24 |
| D-06 | The site is first deployed under a path on GitHub Pages, so every link and file must work from a sub-path. Name and final address come later. The address is replaced by D-14 | 2026-12-25 |
| D-07 | The Cloudflare R2 bucket for media is `projects-media` | 2026-12-25 |
| D-08 | Build and deploy the real site now, while the specs are drafts, and refine both together | 2026-12-25 |
| D-09 | States are idea, being built, in use, finished, sleeping and deprecated. Sleeping is not in use but not given up. Deprecated has a replacement or a reason | 2026-12-26 |
| D-10 | Pages with schematics and pins go on for more projects, after Rovi. Drawings are shown on the page, with pan, zoom and full screen, also those of bought boards. The site keeps copies in `public/schematics`, because the public server for repository files refuses large repositories | 2026-12-26 |
| D-11 | Videos are part of the page flow and play there on click. Every link that leaves the site opens in a new window with an arrow, and GitHub links have an icon | 2026-12-26 |
| D-12 | The site does not publish the database as JSON. A link to the GitHub repository is enough | 2026-12-26 |
| D-13 | Chips, controller boards and projects are three linked levels, with extension boards as a simple list beside them. They are part of this site, under "Chips and boards" in the top bar, and named "Chips I use", because it is not a finder for everybody | 2026-12-26 |
| D-14 | The site has the main address <https://homesmartmesh.github.io/>. The old site stays for some time at `/classic-website/`, and both link to each other | 2026-12-27 |

## Open

| ID | Question | Proposal |
| --- | --- | --- |
| Q-01 | Is the main character "database that feels like a gallery"? | Yes, see [vision](vision.md) |
| Q-02 | Where do photos live? | Originals in a private Google Drive folder per project. Website sizes in a private Cloudflare R2 bucket, served through a small Worker. See [photos](photos.md) |
| Q-03 | Is an own domain needed? | Not now, see D-06. Media can use a `workers.dev` address |
| Q-04 | Which framework? | Plain Astro 7 with own components. It makes static pages and checks data. Only the framework is shared with the old site. The first version is built this way |
| Q-05 | Which projects come first? | NFC Whale, Rovi, Retro Light and Home Automation: four very different stories |
| Q-06 | One language or several? | English first |
| Q-07 | Which visual direction? | Compare the [UI mocks](../docs/ui-mocks.md), then accept [design](design.md). The first version uses explorer A and project page A |
| Q-08 | Are 3D models part of the database, with their own viewer? | Yes, see [3D models](models.md) and [3D viewer](../docs/3d-viewer.md). The maintainer asked for it on 2026-12-27, and the first version is built |
| Q-09 | Where do videos live? | Longer ones on YouTube, uploaded by hand. Short silent clips follow the photo flow |
| Q-10 | What is the site called, and does it get an own domain later? | The address for now is in D-14. The maintainer considers leaving the "mesh" name behind and going beyond the home network |
| Q-11 | What belongs on the site, in electro-context and in the project repositories? | See [site and repositories](../docs/site-and-repositories.md) |
