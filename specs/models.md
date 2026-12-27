# 3D models

Status: Draft

A printed thing can be looked at from all sides on the page of its project, and then downloaded for printing.
How it is made is in [3D viewer](../docs/3d-viewer.md).

## Requirements

- **MOD-01** A model shows as a still picture first. The viewer and the model load only when the visitor asks for them.
- **MOD-02** The visitor can turn and zoom it, go to a front, side or top view, and open it in full screen, where Escape,
  Close and the back button lead back.
- **MOD-03** Everything works with mouse, touch and keyboard, and turning and zooming also with buttons. On a phone, a
  finger that moves up or down over the model still scrolls the page.
- **MOD-04** A model of several parts can be taken apart. A thing that was printed in several colours can change its colour.
- **MOD-05** Next to each model is a link to its original files for printing, and its real size in mm.
- **MOD-06** The shown model is made from the files to print, by a script. Its surface differs by at most 0.05 mm, and its file
  stays under 1 MB.
- **MOD-07** Without JavaScript or 3D support, the picture, the size and the files to print are still there.
- **MOD-08** One 3D view is open at a time, and it only draws when something changes.
