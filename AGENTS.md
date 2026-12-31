# Agent guidance

- Read [WORKFLOW.md](WORKFLOW.md), then the specs your task touches, before changing anything.
- Specs are the source of truth. If code and spec disagree, stop and resolve the spec first.
- Only the maintainer accepts a spec or settles a decision. Agents propose.
- This site is new. Do not copy layout, components, navigation, URL structure or tooling from
  the classic website or `astro-huge-doc`. The old site is a source of facts and photos only.
- Website content is never Markdown. Markdown is only for specs, changes and agent files.
- A new project is one file in `data/projects/`. That alone gives it a tile, a page and its filters. A project
  with a story gets `sections` with photos and `details` in the same file.
- A new chip or controller board is one file in `data/chips/` or `data/boards/`. Its facts come from the maker's current
  document, with a link and the date. See [chips and boards](specs/chips.md).
- Something to try on a page goes into `src/moments/<id>.astro`. It must also make sense without JavaScript.
  `src/moments/<id>.after.astro` comes after the photos. Measured curves use `Chart`, results in the open use `Numbers`.
- A 3D model is an entry in `data/models/<project>.yaml`. Then run `npm run models`, which makes its file and picture. See
  [3D viewer](docs/3d-viewer.md).
- An example for a gallery is an entry in `data/galleries/<project>.yaml`. See [gallery](docs/gallery.md).
- Use a photo by its id through `Picture` or `Shot`. The build refuses photos that are not published.
- Make links with `href()` from `src/site.ts`, so that the base in `astro.config.mjs` stays the only place that knows the path.
- Run `npm run check` before a push to `main`. A push to `main` deploys the site.
- Never invent a fact about a project. Leave the field out and list the gap in the change.
- Missing facts and new ideas are collected in [OPEN-POINTS.md](OPEN-POINTS.md). Follow its steps when the maintainer
  answers one.
- Never publish a photo that has not passed the checks in [photos](specs/photos.md).
- For anything about project photos, use the photo tool described below.
- Run `node scripts/check-specs.mjs` after editing specs or changes.
- Commit and push finished, checked work. Nothing useful may exist on one computer only.

## Any computer, any agent

The maintainer changes computers and agents. The next one must be able to continue from a fresh clone.

- Knowledge, decisions, plans and instructions are Markdown files in this repository. Larger or private files are in
  the maintainer's Google Drive. An agent's own memory is never the only place for something worth keeping.
- Merge what an agent learns into this repository's own documentation and knowledge, in the same change. Do not keep it in separate memory files of an agent. They are hard to maintain, and other computers and agents do not see them.
- Write no path, tool or setting that only one computer has into a shared file, unless the text names that computer.
- Generated tests, pictures for checking and other throwaway files go into `.cache/`, which git ignores. Anyone may
  delete that folder at any time, so nothing in it may be needed.
- Keys and passwords stay in ignored `.env` files. The matching `.env.example` lists what to fill in.
- [Working notes](docs/working-notes.md) hold what earlier agents learned here. Add to them in the same change.

## Photo tool

[tools/photos](tools/photos/README.md) turns the original photos in the maintainer's Drive folder into
clean, resized pictures with a description. Since 2026-12-26 it runs on the home server silent, the only place
for approving photos. See [The page on silent](tools/photos/README.md#the-page-on-silent). It has two forms:

- The page, for the maintainer, opened through an SSH tunnel at <http://localhost:4011>.
- The command line, for agents: `node cli.mjs --help` in `tools/photos`. It lists, describes, turns, leaves
  out and uploads photos.

Read "For an agent" in its README before using it. Before writing a photo's texts, research which parts it
shows and name their models in the caption, as far as a source confirms them. Agents prepare drafts; only the maintainer approves a
photo, on the page. Upload only when the maintainer asks.
