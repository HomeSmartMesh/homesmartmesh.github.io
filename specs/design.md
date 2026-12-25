# Design and quality

Status: Draft

## Direction: the lit workbench

Real objects, well lit, on a quiet surface. The interface stays calm so that photos give the colour.

- **Photos lead.** Large, close, honest pictures of real hardware, not stock images or icons.
- **Each project brings its colour.** An accent taken from its cover tints its card and page.
- **Precise details.** Fine lines and small technical labels, like markings on a circuit board.
- **Strong type.** One expressive typeface for titles, one very readable for everything else.
- **Motion explains.** A card grows into its page, a filter rearranges the gallery. Nothing moves only
  to impress.

To avoid: identical rounded cards in a grid, gradient backgrounds, a large slogan above the content,
an icon in front of every heading.

## Requirements

- **DES-01** Colours, type, spacing and motion are named tokens. Components use no other values.
- **DES-02** Light and dark are both designed, and follow the device until the visitor chooses.
- **DES-03** Designed for the phone and the wide screen separately, from 360 px up.
- **DES-04** Meets WCAG 2.2 AA, including project accent colours and full keyboard use.
- **DES-05** Motion respects the reduced-motion setting. The site is complete without it.
- **DES-06** New browser features are extras. Where one is missing the page still looks intentional.
- **DES-07** On a mid-range phone the main picture shows within 2.5 s, layout shift stays under 0.1 and
  interaction delay under 200 ms.
- **DES-08** The explorer needs at most 100 KB of compressed JavaScript. Standard pages need almost none.
- **DES-09** No tracking and no cookie banner. Fonts are served from the site itself.
- **DES-10** Automatic checks cover data, links, photos, accessibility and size budgets before publishing.
