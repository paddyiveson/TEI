# Quiet article template: how it is filled (Gate 2 mock-up)

Open `your-first-10k.html` in a browser (it uses relative paths, so it works straight from the folder).
`quiet.css` is the whole new look. It loads last, uses only the live tokens, and at build moves into
`assets/article.css`. The article's words, figures and compliance lines are exactly as on the live page.
Screens: `screens/<width>-<light|dark>.png` at 1900, 1440, 390 and 360.

## What changed (and what it replaces)
| Part | Now | Was |
|---|---|---|
| Hero | navy band, plain gold category label, headline fades up (kept) | spinning dashed ring, category pill |
| Page width | follows the window up to 1760px, 32px gutter | 1280px column, empty strips either side on a wide screen |
| Section | prose (max 64 characters a line) beside the figure, hairline between sections | same layout, but figure in a white bordered card |
| Figure | title, subtitle, legend, graphic, caption on the page | white card, border, radius, padding |
| Key number (`m-callout`) | large light gold number + one line, hairline above | deep-blue slab with shadow |
| Two end values (`m-ends`) | two plain columns, hairline between | two blue tiles with shadow |
| Result sentence (`m-line`) | plain medium-weight text | navy bar |
| Tool link | hairline row | card with shadow on hover |
| What this does not say | KEPT as the one box, flat champagne tile | box with gradient and shadow |
| Summary | label + 3 points in a row between hairlines (stacked on phone) | powder-blue card holding 3 cream sub-cards |
| Keep reading | 3 plain items under hairlines, hover underlines | 3 white cards, hover lift and shadow |
| Book a call | one line and one primary button under a hairline | navy strip (phone: dark fourth tile) |

## Filling it (what the daily task supplies)
1. Meta: category, date, read time, optional series (from `articles.json`).
2. `h1` and one standfirst (`.ar-dek`).
3. 3 to 5 sections. Each is `section.ar-split`: `.ar-t` (2 to 4 paragraphs, optional one `.tc-inline-link`) and `.ar-v` holding one `figure.visual-block`.
4. A figure is title, subtitle, legend, ONE graphic (bars, or line chart), optional `.m-ends` (2 values), optional ONE `.m-callout` or `.m-line`, and a caption stating assumptions.
5. `.ar-end`: `.ar-not` ("What this does not say") then `.ar-takeaways` with exactly 3 `.principle` points.
6. Keep reading cards (from `related`), the Book a call line, then footer and compliance lines unchanged.

It never decides: colours, boxes, card styles, inline styles (bar `--v` and chart positions excepted), extra callouts, or the order of the closing parts.

## Not in this mock (comes at build)
Toggles, sliders and verdict tiles (pension vs LISA, missing the best days) get the same flat treatment in the build. The task will not be allowed to generate them.

## Points that need your decision
- Header and footer are 1280px and the article is now wider, so on screens wider than 1280 the logo and the content edges do not line up. Leave as is, or widen the site header and footer on article pages?
- Phone hero: the live phone hero is a 19px headline and 12px standfirst (set 28 Oct). The mock uses 26px and 15px (the design system sizes) because 12px is hard to read.
- Phone Keep reading: the rules say a 2x2 grid with a dark Book a call tile. The mock uses a plain list and a line, so there are no boxes.
