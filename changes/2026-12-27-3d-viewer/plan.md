# 3D models to turn and download

Status: Done

Covers: MOD-01, MOD-02, MOD-03, MOD-04, MOD-05, MOD-06, MOD-07, MOD-08, DES-02, DES-05

The old website had a viewer where people could look at a printed thing and then download it. The maintainer asked for it on
2026-12-27, for the things that a page describes.

## Tasks

- [x] Spec for 3D models
- [x] Script that makes a small file from the files to print, and one that takes the still pictures
- [x] Viewer with views, zoom, full screen, taking apart and colours
- [x] 13 models on nine pages: House Model, ESP32 Remote, both sensor tags, Dongle Programmer, Wall Switch Cover, Under-desk
      Shelf, Handbag Hanger and Voronoi Shapes
- [x] Their download links moved from the list of links to the model

- [x] After the maintainer's first look: a click on the picture starts 3D, with its own cursor, and the download is a button
      with an icon beside the controls

## Choices

- `three` instead of the ready-made `model-viewer` of the old site, because that one can't take a model apart.
- The house is put together from the STL files. The old 3D file had five parts, without the railings and the fence. Two frames in
  the archive, `borders_house` and `borders_surroundings`, are left out, because their purpose is not known.
- Colours follow the photos. No photo shows the pen holder, the giraffe and the turtle, so their colours are free choices.

## Evidence

Tested in Chrome with a script, at 1280 and at 390 px.

| Requirement | Result |
| --- | --- |
| MOD-01 | House page: no request for the viewer or the model before the click, one for each after it. The viewer is 167 KB compressed |
| MOD-02 | Full screen closes with the back button and with Escape, and the address is clean afterwards |
| MOD-03 | Dragging and arrow keys change the picture. No button is lower than 44 px. The canvas has `touch-action: pan-y` on the phone. Not tried on a real phone |
| MOD-04 | House, remote and clip come apart. The switch covers change between four colours |
| MOD-05 | All 13 download addresses answer 200 with a file type that browsers save |
| MOD-06 | Files of 4 to 94 KB |
| MOD-07 | Voronoi without JavaScript: four pictures, four download links, no dead button |
| MOD-08 | Opening a second model leaves one canvas on the page |
| DES-02, DES-05 | Looked at in light and dark. With reduced motion, views change at once |
