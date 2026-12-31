# Working notes

What agents learned while building this site, so that the next one can continue on any computer. Rules are in
[AGENTS.md](../AGENTS.md), decisions in [decisions](../specs/decisions.md).

## Start on a new computer

1. Install Git and Node.js 24, and set up an SSH key for GitHub.
2. Clone the repository, then run `npm install` and `npm run check`.
3. `npm run dev` shows the site while editing, `npm run preview` shows the last build.

The site needs no keys. Only the photo tool does, and it runs on the home server, see
[its README](../tools/photos/README.md).

## From a change to the live site

- Work happens on the branch `site`, which is then fast-forwarded into `main`. A push to `main` deploys to
  <https://homesmartmesh.github.io/> in about a minute.
- Pull `main` first. The photo page on the home server pushes there too, with new records in `data/photos`.
- Never force a push. If both sides have new commits, merge `main` into `site`.
- After the push, look at the live page. The public GitHub API also shows the state of the deployment.

## How the maintainer likes to work

- Little by little: one project or one question at a time, with a result to look at.
- Answers, facts and ideas come in any order. Each one goes into the pages and is deployed. Gaps are in
  [OPEN-POINTS.md](../OPEN-POINTS.md).
- The first time something new is set up, such as a cloud service, the maintainer does it with guidance and hands it
  over later.
- Suggestions about the design may be criticised. Say why, and propose something better.
- The site is also a tool for the maintainer: the state of all projects, ideas for the next step, and schematics
  and pins in one click. Readers without technical knowledge count just as much.

## Where facts come from

- The repositories linked on each project page, and `VectorMind/electro-context` for plans and design notes.
- The old site, repository `HomeSmartMesh/classic-website`: boards in `content/microcontrollers`, Rovi in
  `content/robotics/rovi`, pictures in `public/images`. Its pin lists have mistakes, so compare them with the
  firmware, the schematic or the maker.
- All pages of the old site were compared on 2026-12-26. What was taken over, and what was left out and why, is in the
  [change](../changes/2026-12-26-old-site-content/plan.md).
- Start years of LED Panel, Motor Test Bench, ESP32 Remote, Voronoi and Simple Mesh SensorTag come from the dates of
  their repositories and are not confirmed.

## Addresses

- The site moved on 2026-12-27 from `/smart-home-projects/` to the root of the domain. GitHub Pages takes the address from the
  repository name, so this repository was renamed from `smart-home-projects` to `homesmartmesh.github.io`, and the
  repository of the old site from that name to `classic-website`. Git still accepts the name `smart-home-projects`. Never create
  a repository with that name again, or it takes over these forwards.
- `scripts/write-forwards.mjs` runs at the end of `npm run check`. It writes small pages that lead from `/smart-home-projects/`
  to the same page here, and from the addresses in `data/old-addresses.json` to the classic site. A real page always wins.
- `404.astro` does the same for files, such as pictures.
- No page may start with `classic-website/`, `web_three_interface/`, `home_webapps/`, `website_html/` or `website_containers/`. Other repositories
  of the organization publish there.

## Technical notes

- Schematics are copied to `public/schematics`. The public server for repository files refuses the old site's
  repository, because it is larger than 50 MB.
- `Zoom.astro` moves a cached picture of the drawing and redraws the lines only at rest. Moving a large SVG directly
  took about 300 ms per frame on a computer with a weak graphics chip, now it is about 33 ms.
- Pinouts of bought boards are made by `scripts/draw-pinouts.mjs`, checked against the maker's documents. A sheet file in
  `data/sheets` is named after a project or a part. If a project has no sheet of its own, its button leads to its boards.
- Before adding an SVG, remove invisible texts. They made one drawing slow.
- `Video.astro` shows a still from `public/videos/<id>.webp`. Cut black bars off the still, and give its size in the
  project file, so that the player has the right shape.
- Topics in `data/topics.yaml` can carry field notes as `details` and `links`, shown by `Term.astro`.
- A project works without a cover: it gets a tile in its colour and a page that opens with text.
- `Out.astro` is for every link that leaves the site. The site check stops the build if one is missing.
- The tables of chips and boards are finished HTML. `src/lib/compare.ts` decides what fits, for the build and the browser.
  The RAM slider and the bars share its scale, so change both or none.
- Board facts partly come from shops and the old site, chip facts from datasheets read as whole PDFs. Summaries of long
  datasheets left out values.
- 3D files and their pictures in `public/models` are made by `npm run models` and kept in git, because the deployment has no
  browser to take the pictures. A change of the light or the first view in `src/lib/viewer.ts` needs new pictures.
- `three` is only loaded after a click. The build warns that this file is large, which is expected.
- The diagrams in `docs/` are made by `scripts/draw-diagrams.mjs`.
- `src/lib/heat.ts` is the model of a heated room behind the two simulations on the Home Automation page. Its room is invented,
  its rules are those of `heat.py` and `radiator_health.py` in `HomeSmartMesh/home-automation`. If those change, change it too.
- `public/home-3d-demo` holds an unchanged copy of the 3D app and a stand-in for the server, see its README. The app's own
  address works only at home, and the address in its old README answers 404.
- A page's own block can show any photo that is named in `more` of the project file. Then the full-screen view has it too.
- `src/lib/uwb.ts` holds the arithmetic of the Indoor Positioning page. Its ranging formula and waits are those of `mesh_twr.cpp` in
  `nRFMesh/sdk-uwb-zephyr`, and its test values come from the old site. The two rooms in it are invented.
- The butterfly on the Voronoi page is a design of the Voronoi editor. `scripts/make-butterfly.mjs` makes `data/voronoi-butterfly.json`: the link
  of the editor's Copy link, and the drawing, both with the editor's own code. Run it again if the editor draws cells differently. A link
  over 8000 characters is refused, so fewer cells or outline points are the way to change it. Its upper wings are orange and the lower ones yellow,
  a colour for each part of the outline. voronoi-editor.web.app of 31 December 2026 does not know that yet, so the script orders
  the cells such that it shows the same colours there. Once that site has the colours for parts, `likeBefore` can go.
- The blocks `VoronoiRaise`, `VoronoiMix` and the gallery show pictures from `scripts/make-gallery.mjs`, drawn by the editor's own code of commit
  `61ca289`. `public/voronoi/height.svg`, `skin.svg`, `foam.svg` and the four `trial-` pictures come from WebSVG/voronoi-context,
  `plans/2026-12/31/going-3d`.
- A page can have several `Lightbox` dialogs. Each has a name, and links choose one with `data-in`.
- `src/lib/play.ts` plays a short scene with Stop, Continue and Start again. The scene starts by itself once when it comes into
  view, unless the visitor asked for less motion.
