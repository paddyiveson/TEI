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

## Checks before it ships

All widths 1440, 1100, 861, 860, 390 and 360, in light and dark: no horizontal scroll, no console errors, tap targets at least 44px, focus visible, `prefers-reduced-motion` shows end states, every link resolves. Every disclaimer and compliance line present and unchanged. Add the article to `articles.json` (title, category, date, read time, teaser, art, related) and to the Articles page happens from the JSON.
