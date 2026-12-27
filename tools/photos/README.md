# Photo page

Turns a folder of original photos into clean, resized pictures with a description, and lets you approve
each one before it can become public. It is private to you, and today it runs on [silent](#the-page-on-silent).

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

Keep the terminal open while you use the page. If the tool stops or is restarted, the page says so.

New photos appear when you reload the page. JPG, PNG, WebP, AVIF and TIFF work. HEIC photos from an
iPhone can't be read from the folder yet and are listed at the bottom of the page.

## The page on silent

Since 2026-12-26 the maintainer uses the page on the home server silent. **It is the only place for approving photos.** A second copy would change the same records, so don't start the page on a PC again.

1. Run `ssh -N -L 4011:127.0.0.1:4010 silent` and leave the window open. It shows nothing while it works.
2. Open <http://localhost:4011>.

| What | Where on silent |
| --- | --- |
| Checkout, on `main` | `~/dev/HomeSmartMesh/homesmartmesh.github.io` |
| The page | user service `photo-page`, with Node 22 from `~/.local/opt/media-library-node` |
| Original photos | user service `photo-page-drive`, which mounts the Drive folder `website-photos` with rclone at `~/mnt/website-photos` |
| Only on the machine, not in git | `.env`, `photos.local.json`, `work/` with the drafts and the Google sign-in |

- The page has no login and can approve and upload. It therefore listens on 127.0.0.1 only. Add a login before giving it an address of its own.
- An approval, or removing an approved photo, changes `data/photos/*.yaml` in that checkout. Commit and push it from there when the maintainer has finished a batch.
- After a code change, pull there and run `systemctl --user restart photo-page`.
- Run the tests in a copy without `.env`, all together, because the command line test fails when run alone.

Open on 2026-12-27: the lamp shade photo of the Voronoi stories is missing because its site blocks downloads, and the branch `photo-blur` with a command that blurs a number plate or face is not merged.

## Google Photos

**Pick from Google Photos** opens Google's own picker. Choose photos there and press Done: the originals land
in the folder of the project that is open on the page, and the page shows them as new drafts. The tool sees
only what you pick, and nothing else in your library. Google leaves the location out of the files. HEIC photos arrive as JPG.
Videos and animations are left out for now. A photo that is already in the folder isn't added twice, if the file is the same.

Set it up once, with the Google account that holds the photos:

1. Open <https://console.cloud.google.com/auth/overview/personal>, select or create a Personal mode project, choose
   **Desktop app**, accept the terms and click **Continue**. In this mode only your own account can sign in, and
   Google asks for no review.
2. Copy the client ID and the client secret into `.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The secret
   is shown only once.
3. Open <https://console.cloud.google.com/apis/library/photospicker.googleapis.com>, check that the same project is
   selected, and click **Enable** for the *Google Photos Picker API*.
4. Restart the tool. The button appears, and the first pick asks you to sign in to Google.

The sign-in is kept in `work/.google.json`, which git ignores. Delete that file to sign out here. To withdraw the
permission itself, use <https://myaccount.google.com/connections>.

## What happens to a photo

- The original is only read, never changed. Only **Remove** moves it.
- The copies are 480, 1280 and 2560 px wide, never larger than the original. Location, camera data and
  embedded thumbnails are removed, and a copy that still has any is refused.
- **Leave out** puts a photo aside. It stays in the list, faded, and can come back with its texts.
- **Remove** takes a photo off the list, for example one picked by mistake. Its texts are deleted. The original moves to
  the folder `removed` inside the project's folder in Drive. Move it back, or pick it again, and it is a new draft.
- **Remove** also works for a public photo: its public copies are deleted. It is refused while the website still shows the
  photo, on the newest `main` or on the project's live page, so no page ends up with a missing picture.
- **Turn right** turns the copies a quarter, for a photo that lies on its side. The texts are kept.
- Drafts stay in `work/`, which git ignores. Approving moves the record to `data/photos/<project>.yaml`.
- Records and pictures can be made again from the originals. A photo is recognised by its content, so
  renaming or moving the original changes nothing.

```yaml
- id: nfc-whale/owl-on-the-whale   # pages use this; fixed once public
  hash: 0123456789abcdef           # recognises the photo and names its pictures
  status: approved                 # approved | published | changed (turned since its upload)
  alt: A printed blue owl standing on a blue whale
  caption: The owl starts its own song
  role: hero                       # hero | result | detail | process | parts | diagram | screenshot
  focus: [0.51, 0.33]              # stays visible in every crop
  rotate: 90                       # clockwise turn; only there when turned
  width: 1600                      # from here on measured, not typed
  height: 901
  widths: [480, 1280, 1600]
  color: "#986848"
  preview: data:image/webp;base64,...
  taken: 2026-12
```

A page builds a picture's address as `<publicUrl>/public/<project>/<picture name>`. The picture name is
`<hash>-<width>.webp`, or `<hash>-r90-<width>.webp` for a photo turned by 90 degrees. Use `pictureName` in
`page/picture-name.js` for it.
`page/focus.js` turns the focus point into a CSS `object-position`.

## Uploading

Copy `.env.example` to `.env` and fill in an R2 key with *Object Read & Write* on the `projects-media`
bucket only. The page then shows **Upload approved photos**. Without a key, nothing can leave the computer.

## Command line

`cli.mjs` does what the page does, except approving and removing. Run it in this folder, with or without the page open;
reload the page to see the changes.

```text
node cli.mjs projects                            list the project folders
node cli.mjs list <project>                      import new photos and list all, with what is missing
node cli.mjs show <project>/<name>               one photo in full, with the paths of its pictures
node cli.mjs set <project>/<name> --caption "..." --alt "..." --role detail --focus 0.5,0.4
node cli.mjs rotate <project>/<name> 90          turn a draft clockwise by 90, 180 or 270 degrees
node cli.mjs leave-out <project>/<name>          put a draft aside
node cli.mjs restore <project>/<name>            bring it back
node cli.mjs upload <project>                    upload what the author approved
```

`set` also takes `--note` and `--name`. `--json` prints data for a program, and `--help` lists everything.

## For an agent

1. Run `list` for the project. It imports new photos and shows what each one still needs.
2. Run `show` for a photo and look at one of the pictures it lists. Take a larger one to read small text.
3. If the photo lies on its side, run `rotate`.
4. Find out what the parts in the photo are, before writing about them:
   - Look for the exact models of boards, sensors, modules, batteries and materials. Start with the project's
     own pages, wiring notes, parts lists and firmware, here and in the project's other repositories.
   - Name a model only when such a source confirms it for this version of the project. The look of a part in
     the photo is a hint of what to search for, not a proof.
   - If nothing confirms it, use the general word, such as "NFC reader", and tell the author what is open.
5. Fill in the rest with `set`:
   - `--caption`: one short, informative sentence that adds something the photo doesn't say by itself. Name
     the models of the parts that can be seen: "an ESP32-C3 board with a 0.42-inch OLED display and a PN532
     NFC reader", not "a board and a reader".
   - `--alt`: what can be seen, for someone who can't see it. Keep it about the picture; models belong in the caption.
   - `--role`, `--focus` (from the left and from the top, 0 to 1) and a telling `--name`.
   - `--note`: a warning for the author about faces, addresses, network names, screens or documents. It is
     shown on the page and removed on approval.
6. Ask the author to review the photos on the page. Tell them where each model name comes from, and what you
   couldn't confirm.

Limits:

- Only the author approves and removes, on the page. Don't call the page's server to do it, and don't edit `status`.
- Don't edit `work/` or `data/photos/` by hand. The commands also keep the author's own edits safe.
- Texts that are already filled in may be the author's. Change them only when asked.
- Run `upload` only when the author asks for it.
- Picking from Google Photos needs the author's own sign-in, so it exists only on the page.
- Never print, copy or commit the keys in `.env` or the sign-in in `work/.google.json`.

## Tests

`npm test`
