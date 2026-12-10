# Academic page: visual direction

The page reads like an editorial site rather than a template: warm paper background, one ink colour, hairline rules, generous space, and type doing most of the work. Inter (600–650, tight tracking) carries headings, navigation and interface; Lora carries reading text and the personal voice. Chinese falls back to the system serif and sans.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#f3f1ea` | page background |
| `--card` | `#faf9f4` | chart cards, figure frames |
| `--ink` / `--ink-2` | `#1d211e` / `#3a4038` | text |
| `--muted` | `#6a6f64` | secondary text (4.56:1 on paper) |
| `--accent` | `#a64b25` | section numbers, progress, focus (5.08:1 on paper) |

## Charts

Series colours were checked with the dataviz palette validator against `#faf9f4`: clay `#c8653b`, blue `#356fa8`, olive `#6b8f3a` (all checks pass, worst colour-blind ΔE 17.6). Text never takes a series colour. Lines are 2px with ringed end markers and direct labels; bars are at most 24px thick with a 4px rounded data end; gridlines are solid hairlines; every chart has hover values and a data table. The calendar heatmap uses one clay ramp from light to dark with labelled bins.

Motion follows the data: lines are revealed left to right with a dot riding the front, the donut turns one full circle as it sweeps, bars grow from the baseline, the query-time points slide along the logarithmic axis, and heatmap cells appear column by column. Reduced motion shows the final state.

## Drawings

The four `project-*.svg` thumbnails are original editorial line drawings on their own tints; the page and report headers reuse them. `personal-mark.svg` is a manual vector tracing of the supplied logo.

## References

- [Anthropic Newsroom](https://www.anthropic.com/news): article layout (numbered contents, reading column, facts column, current-section bar), chart cards and captions, index rhythm.
- [Anthropic Engineering](https://www.anthropic.com/engineering): restrained illustration.

The site uses its own artwork and implementation, not reference-site assets or source code.
