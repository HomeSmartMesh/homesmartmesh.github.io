# Photos and media

Status: Draft

Photos are records with meaning, not files next to a text. An author picks photos and confirms them.
Everything else is generated.

```text
pick -> save original -> clean and resize -> describe -> confirm -> upload -> show
        (private Drive)                      (agent)     (author)
```

## What a photo record knows

```yaml
id: nfc-whale/owl-on-the-whale
alt: A printed blue owl standing on the back of a blue whale
caption: The first figurine that got its own song
role: hero              # hero | result | detail | process | parts | diagram | screenshot
focus: [0.52, 0.40]     # what must stay visible when cropped
taken: 2026-12
rotate: 90              # optional: 90 | 180 | 270, clockwise
status: published       # draft | left-out | approved | changed | published
```

Width, height, main colour and a tiny preview are generated, never typed. `rotate` is the author's own turn,
on top of the direction the camera stored. `changed` means a public photo was turned and the new version is
not uploaded yet.

## Requirements

- **PHO-01** One import handles the photos of a project: it removes private metadata, corrects rotation,
  makes all sizes and writes draft records. Picked photos and files dropped into the project folder by
  hand are treated the same.
- **PHO-02** Location, camera data and embedded thumbnails never reach git or the public site. The
  build fails if they do.
- **PHO-03** Before publishing, the author confirms that no faces, addresses, screens or documents are
  visible by accident.
- **PHO-04** Every meaningful photo has alternative text. Decorative ones are marked as such.
- **PHO-05** The browser gets a modern format at the size it needs. Space is reserved, so nothing jumps.
- **PHO-06** Crops respect the focus point, so one photo works as wide hero, card and square.
- **PHO-07** A photo opens full screen with swipe, keyboard, zoom, caption and an address of its own.
- **PHO-08** Photos can be found across projects by role, project, part and year.
- **PHO-09** Animated GIFs and short silent clips follow the photo flow. Longer videos are uploaded to
  YouTube by hand and stored as link, caption and cover. The player loads only on click.
- **PHO-10** Pages use photo ids only. Where files are stored is one setting, so storage can move without
  touching any page. The file name comes from one shared function, `pictureName` in
  `tools/photos/page/picture-name.js`, because a turned photo has its own files.
- **PHO-11** Published files are named by their content, so they can be cached forever and never go stale.
- **PHO-12** Originals stay outside the public repository, in a private Google Drive folder per project.
- **PHO-13** Each photo is made in three widths: 480, 1280 and 2560 pixels. A smaller original is never
  enlarged.
- **PHO-14** All published files can be made again from the originals and the records, so the storage
  can be replaced.
- **PHO-15** Nothing is uploaded to public storage before the author confirms the preview.
- **PHO-16** The author can remove a photo from a project, public or not. It leaves the list and the public storage and
  doesn't come back by itself, and the original is kept. While the website shows a photo, it can't be removed.

## Picking photos

A small page on the author's computer opens Google's own photo picker. The chosen originals are saved to
the project's Drive folder, then resized and shown with a proposed caption, role and focus point. After
the author's OK they are uploaded.

## Storage options

| Option | Good | Limits |
| --- | --- | --- |
| A. With the site on GitHub Pages | Free, nothing to set up | Site limited to 1 GB, history grows with each photo |
| B. Cloudflare R2 behind a small Worker | 10 GB free, git stays small, no own domain needed | Free plan allows 100,000 requests a day, edge cache may not work on `workers.dev` |
| C. Image service that resizes on request | Any size at any time | Monthly quotas, stronger lock-in |

Proposal: B. The bucket is private and named `projects-media`. A Worker serves its files at
`https://cdn.projects-media.workers.dev/public/...`, deployed from
[projects-media-worker](https://github.com/VectorMind/projects-media-worker).
PHO-10 and PHO-14 keep a later move simple. The [photo tool](../tools/photos/README.md) does the import, review and upload.

For scale, the old site holds 523 raster pictures (JPG, PNG, WebP) of about 245 MB, plus 36 GIFs
of about 39 MB.

Sources, checked 2026-12-24:
[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits),
[R2 pricing](https://developers.cloudflare.com/r2/pricing/),
[R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/).
Checked 2026-12-25:
[workers.dev addresses](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/),
[Workers limits](https://developers.cloudflare.com/workers/platform/limits/),
[Google photo picker](https://developers.google.com/photos/picker/guides/media-items).
