# Photos

![A photo is saved, resized, described and confirmed before it is published](diagrams/photo-pipeline.svg)

You do two things: pick photos, and confirm the preview. A small page on your computer opens Google's photo
picker and does the rest. Files dropped into the project's Drive folder by hand work the same way. Rules and
storage options: [photo spec](../specs/photos.md).

The originals stay in Google Drive. If R2 is ever replaced, every published size can be made again from them.

The spec is still a draft. Built so far, as [the photo tool](../tools/photos/README.md): the local page with
the preview, a command line for agents, the three sizes and the upload. Photos come
from Google's photo picker, or are dropped into the Drive folder by hand. Short clips are not built yet.

## Sizes

| Width | Used for |
| --- | --- |
| 480 px | Cards and phones |
| 1280 px | Project pages |
| 2560 px | Full screen and zoom |

## Video

Longer videos keep today's way: you upload them to YouTube, and the site stores the link, a caption and a
cover picture. The player loads only when a visitor clicks. Short silent clips follow the photo flow.

## The focus point

A photo appears in many shapes: a wide cover, a square card, a tall phone screen. Each record stores the
point that must stay visible, and every crop is placed around it. The mock "Light table" lets you move
that point and see three crops follow.

## The gallery

The same records feed three places:

- **Cards** in the explorer use the cover photo.
- **Project pages** use the photos of one project, in the order of the story.
- **All photos** shows them across projects, filtered by project or role.

Opening a photo gives it an address of its own, so one picture can be shared.

## What a photo weighs

In the mocks, 32 pictures of up to 1280 pixels weigh 3.9 MB together. The old site needed about 245 MB
for 523 pictures, and 70 of them were over 1 MB each.
