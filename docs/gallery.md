# Gallery

A wall of examples near the end of a project page, with filters and a slideshow. The first one is on the Voronoi page. A project gets one
from the file `data/galleries/<project>.yaml`, in the order of that file.

## Add an example

| What | Entry | Then |
| --- | --- | --- |
| A photo of a real piece | `photo:` with the name of a published photo of the project | Nothing. The photo itself comes through [the photo tool](../tools/photos/README.md) |
| A ready design of the Voronoi editor | `design: "2d:A04"` or `design: "3d:lotus"` | Make the picture |
| Any design made in the Voronoi editor | `design:` with the address from its button Copy link | Make the picture |

Every entry also has `id`, `title` and a short `text`. `back` is the colour behind a drawn picture, `big: true` makes a tile twice as wide
and high.

To make the pictures, with Chrome and a clone of [WebSVG/voronoi](https://github.com/WebSVG/voronoi):

```text
node scripts/make-gallery.mjs <folder of the clone>
```

It makes what is missing, in 2D or 3D as the design says, and writes the link that opens the design. Give the id to make one again.
`raise` and `mix` make the slider and the table of the Voronoi page again.

## Rules

- A drawn picture is never shown as a photo. The gallery marks photos and says below each picture what it is.
- Photos of other people need their permission and their name in the caption.
