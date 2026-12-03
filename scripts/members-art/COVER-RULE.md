# Deep dive cover and commentary rule (v1, signed off 3 Dec 2026)

**Status: advisory.** Signed off in principle. It is first tested on the next deep dive and refined after that. Until then nothing here blocks a publish: the check in section 5 only warns, and the author can override any line and note why. Refinements are recorded at the bottom.

Written once, together, as the last step of every deep dive. The cover and the card copy are made in one pass so neither is revised after upload.

## 1. What is produced

| Item | Spec |
|---|---|
| Wide cover | 1600 x 900 WebP, used on desktop and the phone lead card |
| Square cover | 1080 x 1080 WebP, designed separately (not a crop), used in phone list rows |
| OG image | 1200 x 630 PNG, unchanged |
| Cover alt text | One sentence that spells out the headline and the figures |
| Card commentary | The set in section 4, in `members-articles.json` |
| Theme | `theme: { bg, accent }` in `members-articles.json` |

## 2. Theme (company relevance, kept on a leash)

Each piece carries a company theme so it feels like that company. The theme is bounded so the page stays one family.

- Background: a deep, dark tint of the company hue (navy stays the default). Lightness at most 14%. Colour stays calm, never bright.
- One accent colour, taken from the same hue family. It is used for the figures, the dots and one highlight word only. It never fills an area.
- Text is always `#F3F1EA` (headline) and `#AEB9D1` (secondary). Accent on background must reach 4.5:1 contrast.
- Theme values are stored per article, so the Hub can reuse them (tags, the lead outline) without re-sampling the image.
- Never put the company logo or a stock photo in the cover.

## 3. Cover layout

### Wide 1600 x 900
- Kicker top-left ("The Everyday Investor"), kind and ticker top-right.
- One headline, at most 6 words, left aligned, at least 120px.
- One subtitle line under it, at least 36px.
- At most 4 figures. Value at least 64px, label at most 3 words and at least 36px. If a label cannot meet this, drop it (the card copy explains the figure).
- Keep all content inside the middle 90% of the width and the middle 80% of the height.
- Do not repeat the card commentary in the cover, and do not put sentences on it.

### Square 1080 x 1080 (phone rows): quieter by design
The thumbnail has about a fifth of the room of the wide cover, so it carries less, not the same thing smaller.
- One headline and nothing else. No kicker, no ticker row, no subtitle, no figures, no dots, no rules or timeline.
- Headline at least 130px, at most 4 lines, one highlight word in the accent colour at most.
- Plain theme background: a flat dark tint with one soft glow at most. No grids, textures or second gradient.
- Content left aligned, inside the inner 80%, vertically centred. Phone rows crop the right and top and bottom edges slightly.
- Passes the thumbnail test: shrink to 160px wide, the headline must still read and the image must look calm beside the other rows.

### Phone sizes this has to survive
- Lead card: wide cover shown about 340px wide (x0.21).
- List row: square cover shown about 160 to 180px wide (x0.15 to 0.17).

## 4. Card commentary (written with the cover)

House style, formal voice: short sentences, no contractions, no em dashes, straight quotes, UK spelling, no "you should", no price targets, bear and bull cases given equal weight. The card asks the question. It never gives the verdict.

| Field | Used for | Rule |
|---|---|---|
| `hook` | Bold question line on phone rows | A question, at most 9 words, must not reuse the cover headline words |
| `lsum` | Phone lead card summary | At most 18 words, two sentences at most, ends on the reason to read |
| `sum` | Desktop card summary | 25 to 40 words, two or three sentences, no figure that is already on the cover |
| `readIf` | "Read this if" line (desktop, open Earlier panel) | Starts "you want to ...", at most 14 words after that |
| `follows` | Thread link | Slug of the piece this follows, or empty |
| `theme` | Colours | See section 2 |

## 5. Check before upload

A check script runs on the cover files and the JSON (to build in the refresh PR). It warns only and never fails a build:
- Sizes are exactly 1600x900 and 1080x1080.
- Background lightness at most 14%, accent contrast at least 4.5:1.
- Bottom 8% of the wide cover is empty of text.
- Square cover has no figures, kicker, subtitle or second gradient (headline only).
- Word counts and banned characters (em dash, curly quote, contractions) pass.
- Hook is a question and shares no 4+ letter word with the headline.

## 6. Where it lives

Becomes the "Thumbnails and commentary" step in the deep dive skill, with the check script in the repo. This draft changes neither yet.

## 7. Refinement log

- 3 Dec 2026: v1 agreed. To be refined after the first piece is made with it (thumbnail sizes, theme limits, copy lengths).
