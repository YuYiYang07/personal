# Academic page: visual direction

Fewer elements, more space. The page keeps the author's section order (hero → education → experience → work → recognition → next stop) and lets whitespace, not boxes or rules, separate the chapters. The reference is Chinese 留白 as much as editorial web design: an asymmetric hero with a large name at the lower left and a vertical inscription with a seal at the upper right, a left column of chapter titles, and content set well to the right.

Inter (500–650, tight tracking) carries names, project titles and interface; Lora carries chapter titles, years, reading text and the personal voice. Chinese falls back to the system serif and sans.

## Themes

Both themes are token sets in `site.css`; `academic.html` picks one before the first paint (saved choice, otherwise the system setting).

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | `#f3f1ea` | `#121311` | page background |
| `--card` | `#faf9f4` | `#1c1d1a` | chart cards, figure frames |
| `--ink` | `#1b1d1a` | `#ebe7dc` | text |
| `--muted` | `#6a6f64` | `#94978d` | secondary text (4.5:1 or better) |
| `--accent` | `#a64b25` | `#e0906a` | section numbers, progress, focus |
| `--band` | `#1a1a17` | `#0a0a09` | Next stop band (warm sumi ink) |

The Next stop band uses its own warm ink palette in both themes: paper-white root, warm grey branches and leaves, hairline connections, and a soft clay (`#e39a72`) for the active path. A faint grain and a very low warm glow sit behind the map; the torn-paper edge from the SPCO site marks the transition.

## Motion

Motion is used once per element and never hijacks scrolling. The hero name and motto rise out of a mask on load; the inscription appears one character at a time. Chapter titles rise as they enter; award hairlines draw from left to right; the Next stop map draws outward from the centre. In the work index, other rows fade back on hover and the project drawing follows the pointer. The theme switch opens the new theme as a circle from the button (View Transitions, where supported). Reduced motion shows everything in its final state.

## Charts

Series colours were checked with the dataviz palette validator. Light, on `#faf9f4`: clay `#c8653b`, blue `#356fa8`, olive `#6b8f3a`. Dark, on `#1c1d1a`: clay `#d9774c`, blue `#4f95d6`, olive `#86a84e`. All checks pass in both. Charts read these as CSS variables, so they follow the theme without redrawing. Text never takes a series colour. Lines are 2px with ringed end markers and direct labels; bars are at most 24px thick with a 4px rounded data end; gridlines are solid hairlines; every chart has hover values and a data table. The calendar heatmap uses one clay ramp per theme, running from near the surface (few loans) to strongest (many).

## Sketch globe

The globe is drawn on a canvas each frame as a pencil sketch, not a render: graphite strokes take their colour from a speckled grain tile, land is hatched with a fine diagonal pattern, the shaded limb gets denser cross-hatching, the rim is two slightly wobbly passes, and the graticule is barely there. Lines stay thin (about 1px) so it reads as pencil rather than ink. A handful of cities are joined by dashed great-circle arcs, after the author's sketch. The only colour is the red head of each pin (the earlier watercolor bloom was removed as too muddy). In the dark theme the same drawing turns into light graphite on dark paper.

Motion: a sliver of the globe sits over the bottom of the hero and turns slowly; scrolling lifts it, turns it towards South-East Asia and moves it into the left column of Education. The pin drops on Singapore and the coordinates are written on. Scrolling a little further, the globe holds at mid-screen and turns clockwise about its polar axis (as seen from above the North Pole) until a pin lands on Hangzhou, for the high-school entry, and the Singapore pin fades out; then it scrolls away with the page. Land that crosses the horizon is clipped along the rim, so hatching never spills over the ocean. Reduced motion shows the finished globe with both pins.

## Covers

Seven covers in one hand, drawn by `scripts/draw-covers.mjs` with Rough.js: ink outlines with a slight double stroke, hatching (排线) on shadow sides and cross-hatching for texture, then colour in one of two media.

| Cover | Subject | Colour |
| --- | --- | --- |
| library | three stacked books and a database drum | sage and blue watercolor laid over the ink |
| edge | two-wheeled robot with a camera mast | dusty-blue oil pastel, sand wash |
| spco | erhu and bow, on a diagonal | ochre and clay watercolor |
| health | seedling in a clay pot, three drops | clay and green oil pastel |
| flower | two tulips and a daisy | rose, plum, ochre and sage watercolor |
| statistics | hand-drawn histogram under a magnifying glass | blue and ochre watercolor |
| notes | open spiral notebook and a pencil | sand wash, ochre and blue oil pastel |

Watercolor is an SVG filter: displaced organic edge, low-frequency mottling, faint granulation and a darker drying rim. Oil pastel is thick hachure strokes broken up by a paper-tooth mask. Saturation stays low; backgrounds are transparent. Each drawing is fitted to the 1200 × 800 frame by measuring its painted pixels. In the dark theme the page inverts the covers' lightness (keeping hue), so they read as light ink on dark paper.

## Type accents and doodles

Handwritten notes ("pick one", "to be continued...", "Yu with you") are set in Segoe Print, with Patrick Hand (SIL OFL) bundled for systems without it, and are written on from left to right. The hero's small lines and the report figure captions use OpenDyslexic (SIL OFL) as a semi-decorative face. The doodles (boat, laurel, arrow) share the covers' Rough.js hand, are stroked thin in the current text colour, and are drawn once when they scroll into view.

## Experience mosaic and footer drawer

The experience photos sit in one large panel, black on the light page and paper-coloured on the dark one, that slides in from the right edge; its cells pop in one after another, like the calendar heatmap. The footer is a drawer after the SP Chinese Orchestra site: a tab under the torn-paper edge slides it up. Inside, the desktop layout follows the GoodFarm footer: name, two lines (with 懿想天开，洋帆启航) and the address on the left, pages in the middle, a 4 × 2 grid of social icons (Simple Icons, CC0) on the right, and the school on the bottom line. On phones the eight icons form a single row.

## Drawings

`personal-mark.svg` is a manual vector tracing of the supplied logo, used as the wordmark, the seal and the Next stop root (as a CSS mask so it takes the theme colour).

## Personal: the reel and the room

The Personal page is a stack of beige sheets, each a pencil drawing of the same figure seen from behind, always going on toward a small pencil sun: crawling, walking out of a door, riding, driving, sailing, flying. Scrolling swaps the top sheet for the next with no page-turn, like a mutoscope. The drawings are made in code with the globe's pencil (grainy graphite, diagonal hatching, a long shadow thrown toward the viewer) and almost no colour: a little oil pastel on the hair, two dry brush strokes in the sky. Doors and an iris serve as masks between shots. Dragging the stack from right to left swings it into one-point perspective so the sheets' edges show; the current age's sheets are outlined, a pencil brace closes them and points to the age (Inter numerals, or Chinese calligraphy) and its story (OpenDyslexic). After the last sheet the view speeds through paper frames into a dark room with a water floor and one soft top light, where the gifts lie in a pile and can be moved by hand.

## References

- Awwwards-recognised portfolios: large confident type, generous margins, a typographic project index with a hover preview, one-time entrance motion, a dark/light switch, hand-drawn line doodles and handwritten margin notes.
- [Anthropic Newsroom](https://www.anthropic.com/news): report layout (numbered contents, reading column, facts column, current-section bar), chart cards and captions.

The site uses its own artwork and implementation, not reference-site assets or source code.
