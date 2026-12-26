# Put a first version online

Status: Done

Covers: VIS-01, DAT-01, EXP-01, PAG-01, PHO-01, DES-01

The maintainer asked for a real, deployed site to work on together (D-08). The specs stay drafts, so this
version shows how they feel in use.

## Tasks

- [x] Project data in YAML, checked when the site is built
- [x] Start page with the sentence filter and the photo wall (explorer A)
- [x] NFC Whale page as an own composition, with its five published photos (project page A)
- [x] Pages made from data alone for Retro Light, Home Automation and Rovi
- [x] Topic and part pages, and all public data in `database.json`
- [x] Checks for links, headings, picture texts and size budgets
- [x] Deployment to GitHub Pages on every push to `main`

## Choices made on the way

All of them are easy to change.

- A project without published photos appears as a coloured tile with its facts.
- The whale page plays a sample tune in the browser. The real songs are only on the phone.
- Light or dark follows the device. There is no switch on the page.
- The site name is one line in `src/site.ts`, because Q-10 is open.

## Gaps

- The year Rovi was started is not confirmed, so it is left out.
- Search, other views and the 3D viewer are not built yet.

## Evidence

- `npm run check` passes, and `node scripts/check-site.mjs --pictures` finds every picture public.
- Checked in the browser at 1280 × 800 and 375 × 812, light and dark: no sideways scrolling, no console errors.
- Filters, their address, the back button, the photo viewer and the sample tune were tried in the browser.
- Live since 2026-12-26 at <https://homesmartmesh.github.io/smart-home-projects/>, where the pages were opened again.
