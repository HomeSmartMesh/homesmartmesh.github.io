# Photo page

Turns a folder of original photos into clean, resized pictures with a description, and lets you approve
each one before it can become public. It runs only on your computer.

```text
originals/<project>/  ->  clean + 3 sizes  ->  you approve  ->  data/photos/<project>.yaml + upload
(Drive, private)          (work/, private)                       (public)
```

## Start

Needs Node.js 22 or newer.

1. Copy `photos.example.json` to `photos.local.json` and set `originals` to your Drive folder. Write the
   path with `/`, also on Windows.
2. In that folder, make one folder per project, such as `nfc-whale`, and drop photos in it.
3. Run `npm install` once, then `npm start`, and open <http://localhost:4010>.

New photos appear when you reload the page. JPG, PNG, WebP, AVIF and TIFF work. HEIC photos from an
iPhone can't be read yet and are listed at the bottom of the page.

## What happens to a photo

- The original is only read, never changed.
- The copies are 480, 1280 and 2560 px wide, never larger than the original. Location, camera data and
  embedded thumbnails are removed, and a copy that still has any is refused.
- Drafts stay in `work/`, which git ignores. Approving moves the record to `data/photos/<project>.yaml`.
- Records and pictures can be made again from the originals. A photo is recognised by its content, so
  renaming or moving the original changes nothing.

```yaml
- id: nfc-whale/owl-on-the-whale   # pages use this; fixed once public
  hash: 0123456789abcdef           # pictures are <hash>-<width>.webp
  status: approved                 # approved | published
  alt: A printed blue owl standing on a blue whale
  caption: The owl starts its own song
  role: hero                       # hero | result | detail | process | parts | diagram | screenshot
  focus: [0.51, 0.33]              # stays visible in every crop
  width: 1600                      # from here on measured, not typed
  height: 901
  widths: [480, 1280, 1600]
  color: "#986848"
  preview: data:image/webp;base64,...
  taken: 2026-12
```

A page builds a picture's address as `<publicUrl>/public/<project>/<hash>-<width>.webp`.
`page/focus.js` turns the focus point into a CSS `object-position`.

## Uploading

Copy `.env.example` to `.env` and fill in an R2 key with *Object Read & Write* on the `projects-media`
bucket only. The page then shows **Upload approved photos**. Without a key, nothing can leave the computer.

## For an agent: proposing descriptions

Open the project once so that the pictures exist. Then look at `work/<project>/<hash>-480.webp` (or a
larger size to read small text) and fill in `work/<project>.yaml`:

- `caption`: one short sentence that adds something the photo doesn't say by itself.
- `alt`: what can be seen, for someone who can't see it.
- `role` and `focus`, and an `id` with a telling name.
- `note`: a warning for the author about faces, addresses, network names, screens or documents. It is
  shown on the page and removed on approval.

Never change `status`, and never write to `data/photos/`. Only the author approves.

## Tests

`npm test`
