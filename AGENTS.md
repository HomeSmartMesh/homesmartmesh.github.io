# Agent guidance

- Read [WORKFLOW.md](WORKFLOW.md), then the specs your task touches, before changing anything.
- Specs are the source of truth. If code and spec disagree, stop and resolve the spec first.
- Only the maintainer accepts a spec or settles a decision. Agents propose.
- This site is new. Do not copy layout, components, navigation, URL structure or tooling from
  `homesmartmesh.github.io` or `astro-huge-doc`. The old site is a source of facts and photos only.
- Website content is never Markdown. Markdown is only for specs, changes and agent files.
- Never invent a fact about a project. Leave the field out and list the gap in the change.
- Never publish a photo that has not passed the checks in [photos](specs/photos.md).
- Put scratch files in the ignored `.tmp/` folder.
- Run `node scripts/check-specs.mjs` after editing specs or changes.
- Leave commits, pushes and deployment to the maintainer unless asked.
