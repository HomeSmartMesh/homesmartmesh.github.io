# How the website works

These pages explain the proposed functions with diagrams. They are a basis for discussion. The
[specs](../specs/README.md) hold the rules, and a choice made here moves into them.

| Page | Question it answers |
| --- | --- |
| This page | Where does everything live, and how do visitors move around? |
| [Data](data.md) | How are projects stored? |
| [Content](content.md) | Which projects and photos do we show first? |
| [Photos](photos.md) | How does a photo get from the camera to the gallery? |
| [3D viewer](3d-viewer.md) | How are printable models shown? |
| [Gallery](gallery.md) | How does an example get into a gallery? |
| [Site and repositories](site-and-repositories.md) | What belongs here, and what in electro-context and the project repositories? |
| [UI mocks](ui-mocks.md) | What could all of this look like? |
| [Working notes](working-notes.md) | How does work go on, on any computer and with any agent? |

## Where things live

![Originals stay private, data and pages live in GitHub, the website serves finished files](diagrams/where-things-live.svg)

- **Google Drive** keeps the originals in private folders, one per project. They are large and can contain locations or faces, so they
  never enter the public repository.
- **The repository** is the database. Every fact is a small text file that you or an agent can change,
  compare and undo.
- **The website** is made of finished files. There is no server and no database to maintain. Filters
  run in the browser on a small index.

The website sizes of photos live in Cloudflare R2 and are served through a small Worker, so the site can
stay on `github.io` without an own domain. Longer videos stay on YouTube. All of this is a proposal, see
the [decisions](../specs/decisions.md).

## How visitors move

![Visitors go from the explorer to a project, then to photos, 3D models and related parts](diagrams/visitor-paths.svg)

The explorer is the home page. Many visitors will arrive on a project from a search engine or a shared
link, so each project page also leads to related parts and topics. No page is a dead end.

## Changing a diagram

The diagrams are drawn by `node scripts/draw-diagrams.mjs`. Change the script, not the SVG files.
