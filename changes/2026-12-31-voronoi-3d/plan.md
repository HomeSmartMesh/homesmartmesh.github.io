# Voronoi page: 3D and a gallery

Status: Done

Covers: PAG-04, PAG-05, PAG-06, PAG-11, DES-02, DES-03, DES-05, DES-10

The editor has 3D now. On 2026-12-31 the maintainer asked for a page that sells it: cool things to look at, no user guide, a few sketches
of the concept, and at the end a gallery that can take many examples, real or drawn, 2D and 3D.

## Tasks

- [x] A slider that pulls a flat design up into 3D, with three designs
- [x] A table with one drawing in 16 combinations of relief and form
- [x] Sketches of Height, Skin and Foam. Only Height exists in the editor, and the page says so
- [x] Gallery with filters and a slideshow, for any project, see [the guide](../../docs/gallery.md)
- [x] Private preview for the maintainer
- [x] Tall pictures are shown whole in the slideshow, after the maintainer's first look
- [x] The maintainer agreed on 2026-12-31, and the branch went into `main`

Photos of more real pieces are an open point.

## Choices

- Links to 3D lead to `websvg.github.io/voronoi`, because voronoi-editor.web.app has no 3D on this day. Change `galleries.ts`,
  `VoronoiRaise.astro`, `VoronoiWays.astro` and the link in the project file when it has.
- Nothing from the new editor was printed yet. Photos carry a mark, and every other picture says that the editor drew it.
- The 3D designs open flat, because the 3D page can't open a link itself yet. One click on 3D shows them.

## Evidence

On 2026-12-31, with Chrome at 1280, 390 and 360 px, light and dark:

- `npm run check` passes. No errors in the browser and no sideways scroll.
- Slider, change of design, filters, next, Play, back button and Close work.
- The links of Lotus, Whirl bowl, Giant's Causeway and Vortex open the right design on the live editor, the first three also in 3D.
- Not tested: a real phone, Safari and Firefox.
