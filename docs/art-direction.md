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

## Drawings

The four `project-*.svg` thumbnails are original editorial line drawings on their own tints; the work preview and report headers reuse them. `personal-mark.svg` is a manual vector tracing of the supplied logo, used as the wordmark, the seal and the Next stop root (as a CSS mask so it takes the theme colour).

## References

- Awwwards-recognised portfolios: large confident type, generous margins, a typographic project index with a hover preview, one-time entrance motion, a dark/light switch.
- [Anthropic Newsroom](https://www.anthropic.com/news): report layout (numbered contents, reading column, facts column, current-section bar), chart cards and captions.

The site uses its own artwork and implementation, not reference-site assets or source code.
