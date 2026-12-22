# Public article spec (the quiet template)

For whoever writes a new Insights article, including the scheduled task. Every article is one file,
`articles/<slug>.html`, plus its entry in `articles.json`. Styles are `/assets/article.css` then
`/assets/article-quiet.css` (the template). Copy the skeleton from `articles/your-first-10k.html`;
this page says what goes in each part and what must not be added.

Compliance first. This is coaching and education, never regulated advice. Keep the site header, the
compliance block, and the footer exactly as in the skeleton. Never show the £15 arrangement or the
0.75% fee. House style: no em dashes, no contractions, straight quotes, UK spelling.

## The parts, in order

| # | Part | Markup | Rules |
|---|------|--------|-------|
| 1 | Hero | `section.ar-hero` with `.ar-fx`, back link, `h1` | Title only. No standfirst, no tags, no ring, no image. |
| 2 | Introduction | `section.ar-intro`: `h2.ar-h` "Introduction" (hidden by the template), `p.ar-lede`, `p.ar-meta` | The lede is the standfirst: 1 to 3 sentences, up to about 45 words. `.ar-meta` holds category, date, read time and series; `article.js` refreshes it from `articles.json`. |
| 3 | Sections | `section.ar-split`, 2 to 6 per article | `h2.ar-h` first (a plain statement, up to 8 words, no eyebrow), then `.ar-t` (1 to 3 paragraphs, up to about 90 words each, plus an optional `.ar-notes`), then `.ar-v` with one `figure.visual-block`. Every section ends so that the figure carries the point, not the paragraph. |
| 4 | Summary | `section.ar-takeaways` inside `.ar-end` | 3 or 4 `.principle` rows: number, one-line heading (a full sentence ending in a full stop), one sentence of support. |
| 5 | In short (new articles) | `div.ar-short` after the summary, inside `.ar-end` | Three parts, plain text: `p.m-line` starting `<strong>In short:</strong>` with the single takeaway in one sentence; one short paragraph recapping the mechanism in plain words; one short paragraph giving one or two questions to ask next time, then what the question will and will not do. Specific to this article. |
| 6 | What this does not say | `.ar-not` after the summary, with the warning triangle and `h3` | One paragraph. Always present. Says what the article does not claim. Never a recommendation. |
| 7 | Keep reading | `section.ar-more`: `.ar-more-head h2`, `.ar-related` (3 cards), `a.ar-all` | Three related articles from `articles.json` `related`. Each card has an `.ar-art` span, category, `h3` title, read time. `article.js` rebuilds the cards from the JSON. |
| 8 | Call to action | `.ar-cta` in the same section | One line and one "Book a call" link. No card, no extra text. |

Markup for part 5 (the live articles written before this part existed do not have it):

```html
<div class="ar-short"><p class="m-line"><strong>In short:</strong> one sentence.</p><p>Recap.</p><p>Question, and what it will and will not do.</p></div>
```

## Figures (inside `.ar-v`)

One figure per section. Allowed:

- **Bar rows**: `.m-bars` with `.m-row` / `.m-bar` and series `m-s1` (money put in) and `m-s2` (growth or top-up). Optional `.tc-key` above.
- **Line or area chart**: `.m-chart` with the standard SVG, `.m-yaxis`, `.m-xaxis`, one end marker.
- **Optional ends**: `.m-ends` (two figures side by side), or one `.m-callout` (a number and one sentence) in `.ar-notes`, or one `.m-line` (one bold sentence).
- A `.visual-sub` line above and a `.visual-caption` under the figure that states the assumptions (rate, amount, period, "before fees, taxes and charges", "An illustration, not a forecast.").

Every figure needs an `aria-label` that states the numbers, and a motion pattern from `/assets/motion.css`
(`line-draw`, `bar-fill`, `count-up`). No other figure types without a design decision from Paddy.

## What the writer must not add

- No toggles, sliders, tabs, verdict tiles, calculators or members teasers. Those are hand-built; link to a tool with a `.tc-inline-link` instead.
- No cards inside cards, no coloured panels, no boxes round text, no shadows, no gradients, no icons other than the warning triangle.
- No new colours. Series are `m-s1` and `m-s2` only. Nothing is coloured by hand.
- No eyebrows, labels above headings, "Scene n" numbering, or mono-caps pills.
- No images, no decorative SVG, no extra buttons or links to products.
- No styles in the page and no `style=` other than the `--v`, `--x`, `--y`, `--t` values the figure patterns write.
- No more than one pull quote per article (`.ar-epigraph`), and only a sourced quote.

## Fitting the screen

The page fits itself to the screen (`screenFit` in `assets/article.js`); the copy has to leave it room.

- Title: two lines at most, about 50 characters. Lede: up to about 45 words and 260 characters. Title plus lede under about 330 characters, so title, lede and meta line sit on the first screen of a 1280 by 720 laptop and a 390 phone.
- A section's prose is about 220 words at most. Text and its big-number callout (`.ar-notes`) then fit one screen; the figure may take the next one. A tall figure (over about 45% of the screen) starts its own screen.
- The big-number callout lives in a `.ar-notes` card beside the text: navy in light mode, hairline in dark. Do not add a divider or accent line to it.
- A table of more than three columns shows as a collapsible list on phones (`.ar-tbl-d` table and `.ar-tbl-m` list of `details`, first one open).
- Chart axis and key labels are never smaller than 11px on a phone.
- Figures use two data colours (navy and blue in light mode, cream and blue in dark), and the rose warning colour only for risk or loss.
- Every figure has a separate phone drawing, with text at least 11px.
- A long title or lede widens the hero automatically on screens wider than 860px.

## Checks before it ships

All widths 1440, 1100, 861, 860, 390 and 360, and the heights 900, 800 and 720 on a laptop, in light and dark: no horizontal scroll, no console errors, tap targets at least 44px, focus visible, `prefers-reduced-motion` shows end states, every link resolves. Every disclaimer and compliance line present and unchanged. Add the article to `articles.json` (title, category, date, read time, teaser, art, related) and to the Articles page happens from the JSON.

## Adding an article to the Articles page

The page (`/articles.html`, script `/assets/articles-list.js`, styles `/assets/articles-list.css`) is drawn from `articles.json`. A new article needs no change to the page, only its entry:

| Field | Rule |
|---|---|
| `category` | One primary category. Use an existing one (Getting started, How investing works, Behaviour, Markets, Investment accounts) unless a new topic is truly needed. A new name appears in the "Browse by topic" menu with its count and gets the next free tint on its own. |
| `art` | One picture per article, never shared. Shapes live in `assets/tei-art.js` (`TeiArt.ART`); add a new one there, drawn with the existing classes (`s-main`, `s-pale`, `s-acc`, `f-main`, `f-acc`, `f-tile`, `f-soft`, `f-pale`, `w2`, `w3`, `dash`, `o5`, `o85`, `t-*`), viewBox `0 0 300 100`, no text. `bars` is only the first-10k stack. |
| `keywords` | One string of plain words and phrases people might type that the title does not hold (names, spellings, related ideas). Search also reads the title, teaser and "Read this if", forgives small typos, and joins common names for the same thing (ISA and individual savings account, and so on, in `SYN` in the script). |
| `featured`, `startHere` (1 to 3), `lead` | Hand-picked, one article each. The rest fill the grid in a mixed order. |
| `stage`, `readIf` | Used by the "Want it tuned a bit further?" step after a question chip. Nothing is stored. |

Layout is by count, so any number works: about 16 cards show, the rest sit in a closed "More articles" list grouped by category. In a topic view the featured and Start here parts step aside and a lead card, cards of different depth, a tall card with a short list, and three small cards fill the grid.

The four question chips at the top are written in `articles.html` (`data-c` is the topic each opens). Change them there; the phone shows the first three.

Saved articles (signed-in members only): table `wealth_os.saved_articles` (`supabase/migrations/037_saved_articles.sql`), one row per login and `slug`, own rows only. A visitor with no sign-in cookie loads none of the sign-in code. Retiring an article leaves its slug in members' lists harmlessly (it simply no longer shows).
