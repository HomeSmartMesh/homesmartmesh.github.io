# Agent guidance

- Read [WORKFLOW.md](WORKFLOW.md), then the specs your task touches, before changing anything.
- Specs are the source of truth. If code and spec disagree, stop and resolve the spec first.
- Only the maintainer accepts a spec or settles a decision. Agents propose.
- This site is new. Do not copy layout, components, navigation, URL structure or tooling from
  `homesmartmesh.github.io` or `astro-huge-doc`. The old site is a source of facts and photos only.
- Website content is never Markdown. Markdown is only for specs, changes and agent files.
- A new project is one file in `data/projects/`. That alone gives it a tile, a page and its filters. A project
  with a story gets `sections` with photos and `details` in the same file.
- Something to try on a page goes into `src/moments/<id>.astro`. It must also make sense without JavaScript.
- Use a photo by its id through `Picture` or `Shot`. The build refuses photos that are not published.
- Make links with `href()` from `src/site.ts`, because the site lives under a sub-path.
- Run `npm run check` before a push to `main`. A push to `main` deploys the site.
- Never invent a fact about a project. Leave the field out and list the gap in the change.
- Missing facts and new ideas are collected in [OPEN-POINTS.md](OPEN-POINTS.md). Follow its steps when the maintainer
  answers one.
- Never publish a photo that has not passed the checks in [photos](specs/photos.md).
- For anything about project photos, use the photo tool described below.
- Put scratch files in the ignored `.tmp/` folder.
- Run `node scripts/check-specs.mjs` after editing specs or changes.
- Leave commits, pushes and deployment to the maintainer unless asked.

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
