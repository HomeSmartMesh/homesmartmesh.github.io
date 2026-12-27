# 3D viewer

![A model is exported, reduced and shown only when the visitor asks for it](diagrams/model-pipeline.svg)

A page with a model first shows a normal picture. The viewer and the model load only when the visitor
asks for them, so the page stays fast on a phone. The rules are in the spec [3D models](../specs/models.md).

## What it does

| Function | Useful for |
| --- | --- |
| Turn and zoom, fixed views, full screen | Every model |
| Take apart | Prints of several parts, such as the house and the remote |
| Colour | Prints that exist in several colours, such as the switch covers |
| Download | The original STL files, in the repository [HomeSmartMesh/models](https://github.com/HomeSmartMesh/models) |

An idea for later is to show a model next to a photo from the same angle, as in
[mock C](ui-mocks.md#3d-viewer).

## Add a model

1. Put the STL file, or a ZIP with several, into the models repository. The parts of one thing must fit together as they are.
2. Describe it in `data/models/<project>.yaml`. Each part has a file, a name, a colour and, if it can be taken apart, the way it
   moves in mm. `turn` makes it stand as it is used, and `view` is where the first look comes from.
3. Run `npm run models`, or for one project `node scripts/make-models.mjs voronoi`. It writes a small file and a picture to
   `public/models`. The pictures need Chrome. If it is not found, set `CHROME` to its path.
4. Look at the page, then commit the data and `public/models` together.

The script joins the corners, leaves out triangles that nobody can see, and compresses the rest. That turns 3.5 MB of the
Voronoi disc into 94 KB.

## Without a model

These things have a page, but no STL file in the models repository: NFC Whale, Kayak Trailer, Icon Buttons, Cable Clips,
Wire Spools, Charging Cable Holder and the parts of Retro Light. The battery box of Indoor Positioning exists as a Fusion 360 file only.
