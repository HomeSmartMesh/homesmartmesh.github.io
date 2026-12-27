# Smart Home Projects

Showcase website for projects in smart home, robotics and electronics.

Live at <https://homesmartmesh.github.io/>. The website before this one is at <https://homesmartmesh.github.io/classic-website/>, from the
repository [classic-website](https://github.com/HomeSmartMesh/classic-website). Every push to `main` is checked and
deployed there. The site is a first version: its [specs](specs/README.md) are still drafts and change with it.

## Work on it

Needs Node.js 24.

```text
npm install      once
npm run dev      the site on this computer, updated while you edit
npm run check    specs, build, links and size budgets, as before each deployment
```

| Folder | What it holds |
| --- | --- |
| `data/projects/` | One file per project: facts, status, topics, parts and links |
| `data/topics.yaml`, `data/parts.yaml` | What the filters and the topic and part pages offer |
| `data/chips/`, `data/boards/` | One file per microcontroller and per controller board. `data/families.yaml` and `data/extensions.yaml` go with them |
| `data/photos/` | Photo records, written only by the photo tool |
| `data/old-addresses.json` | Where the addresses of the classic website lead now |
| `src/moments/` | Something to try on a project page, one file per project |
| `src/components/`, `src/styles/` | The building blocks and the design values |

## More

- [Specs](specs/README.md): what the website must be
- [How it works](docs/README.md): diagrams of the functions, and links to the UI mocks
- [Decisions](specs/decisions.md): what is settled and what is still open
- [Open points](OPEN-POINTS.md): what is missing on the site, one question at a time
- [Workflow](WORKFLOW.md): how a change goes from idea to published page
- [Photo tool](tools/photos/README.md): a local page and a command line that prepare project photos
- [Agent guidance](AGENTS.md)

Check the specs with `node scripts/check-specs.mjs`.
