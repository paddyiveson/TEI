# Wealth OS redesign: notes for the real build

Mockup: `mock/wealth-os/index.html` on branch `mock/wealth-os-quiet` (never merged).
Preview: https://tei-website-git-mock-wealth-os-quiet-tei26.vercel.app/mock/wealth-os/
Review bar: Cards (Refined · Quiet · Rows · Grid, phone Wealth), Phone / Desktop. (The check-in shows in its Due state; Overdue, In progress and Done are described in section 3.) Pages are reached through the mockup's own navigation.
On a real phone the mockup runs full screen; the review controls sit behind a Review button.
Example data only (John Doe, made-up figures). "Live" is a snapshot of the current Wealth OS (main, 8 Dec 2026)
under `mock/wealth-os/live/`, running on the test demo client and a fake database, never real data.

Status (updated 2026-12-08): **one design, "the new design"** (formerly "Mix + ideas": Mix plus the eToro-inspired adaptations). The style switch is gone. Build still on hold. Light mode still to discuss.

The mockup is the visual and layout spec. The real build applies this look to the live Wealth OS
(`hub/wealth-os.html`, `hub/js/wealth-os/*.js`, `hub/css/wealth-os.css`, `hub/css/wos2-*.css`).
Live behaviour and data stay; nothing live is removed.

---

## 1. The direction (formerly Mix, now with the adaptations below)

One style does not fit every page. Each page and section is styled on its own merits, and the phone has
its own mix so it reads well. The principle:

- **Quiet** (on the ground, hierarchy by space and size) for heroes and for content people read.
- **Tiles** (bento) for things you tap into, interactive tools, and where a grid organises a busy screen.
- Tiles are tone, not borders: one step lighter than the ground, a faint inner line, one radius (22px),
  tight equal gaps. One raised "feature" tile per page at most.

### Page by page (what Mix is)
| Page | Desktop | Phone |
|---|---|---|
| Home | Hero chart quiet; Your plan a card beside it; check-in band (when active); November quiet; Next steps a card | Quiet; check-in card under the hero (when active) |
| Wealth | Hero (figure, stats, range tabs, chart) in a raised tile; tall donut with type rows beside it; treemap with 1% move quiet; dividends quiet; checks as tiles; accounts open in a card | Quiet; no section headings; accounts open in a card |
| Goals | Headline goal a raised card (cols 1-8) with Next milestone tile beside it; What if + chart one card (What if left, chart right); Into goals + Coach's corner tiles; goal rings full width in a tile; timeline | Same order stacked; What if + chart one card; rings in a tile; timeline as a vertical list |
| Forecast | Bento: hero tile, inputs card, How it could go tile (toggle inside), What would move it tile (compact rows), coach | Quiet with soft dividers between blocks, quieter headings |
| Cashflow | Quiet hero beside the Safety net card (cols 7-12), Debts row under it; What if left, flow right; coach; coming soon | Quiet; Safety net card between hero and flow; What if folds extra detail; Debts row; coach; coming soon |
| More | Full bento: grouped list on the left, the opened item in a panel on the right | Full bento: each group a tile |

---

## 2. Rules (final)

### Layout
- Desktop: invisible 12-column grid, 32px gutters, 56px side padding, ~64px between quiet sections, 20-24px between tiles.
- Phone: 390 design, checked at 360. About 56px between quiet sections, 20px inside blocks, 28px around the hero, 16px between tiles.
- Headings only where a block does not explain itself.
- Desktop bottom sheets become a 440px right-hand panel with a close button.

### Navigation
- Phone bottom bar: Home, Wealth, Cashflow, Plan, More (Plan = Goals / Forecast text tabs).
- Desktop top bar: "The Everyday Investor · Wealth OS", Home, Wealth, Cashflow, Goals, Forecast, More ▾, initials. No Goals / Forecast toggle on desktop pages.
- More mirrors live Settings at the top level: Your money (Accounts, Holdings, Property and debts, Income and spending, Goals), Plan (Monthly check-in, Plan settings, Documents), About you (Profile, You and investing), Help and learning, Account (Membership, Appearance, Notifications, Security and data, Sign out).
- Adviser only: "All clients" and "Manage this client" in More's Account group and the desktop More menu.

### Type
- Words: Schibsted Grotesk. Figures: Inter. Small labels: Inter small caps.
- **Hero figures white** (#F2F5FA), Inter 300, proportional numerals, small £ and % at 0.44em in a muted tone.
- Hero layout everywhere: **figure → three labelled stats → chart**. Wealth's range tabs sit on the stats row, right side, above the chart; "Updated" sits on the top line beside Update.
- "Wealth conversion" is the one name for the share of take-home going into wealth.

### Colour (one meaning per colour)
- Ground: navy, a step lighter than v42 (`--bg #101D33`).
- **Gold** (#E8D3A2) = you and your plan: Into wealth, sliders, primary actions, links, the current period, Free-at marker, "your number", the check-in action.
- **Sage** (#9CBDA6) = growth only: chart lines and fills, returns, On track, reinvesting.
- **Wealth types**: Property slate #8E98AC, Investments powder #8FA5C6, Pensions light powder #AFBDD4, Cash sand #C8B78F.
- **Spending**: slate tones #7E899E, #66718A, #535D74, so Into wealth is the only bright part.
- **Status**: On track sage, Behind soft coral #DDA594, Not yet slate outline.
- **Treemap**: solid ramp deep green #1E5A3E to pale mint #CFE8D7; 1% move dots use the same ramp.
- Dividend details mostly white and grey; gold for the received bar and this year; payer split stays in the year chart.

### Charts and motion
- One hero chart style on every page: 2px line with a soft glow, gradient fill, end dot, mono axis labels.
- Desktop: each chart grows once as it comes into view (lines reveal, bars rise, donut sweeps). Under a second.
- Phone: figures count up and rings and bars fill on page open.
- Reduced motion: nothing moves; end states show.

---

## 3. Check-in (meeting mode): how people reach it
- **Only shown while active** (due, overdue or in progress):
  - Desktop Home: a full-width card band between the hero row (chart and Your plan) and November.
  - Phone Home: a card under the hero.
  - States: "Your October check-in is ready · Start"; overdue adds a coral dot and "Your numbers are from 30 September"; in progress shows "2 of 5 steps done" with a step bar and Continue.
- **Once done**: the card goes; a calm line in the November section: "✓ Checked in 3 Nov · View or redo".
- **Always reachable**: "Monthly check-in" in More (Plan group).
- **Adviser view**: the same card reads "Start meeting" / "Continue meeting"; the flow carries the meeting notes and next step (as live).
- The flow itself is the live check-in (`22-check-in.js`), unchanged.

---

## 4. Page details

### Home
- Hero: net worth; stats Since last month, Over 3 years, Mortgage (desktop); 12-month chart with glow and end dot; mix bar 12px with legend.
- Your plan (desktop card, shares the hero's top and bottom edges): headline goal ring, Wealth Plan, safety net months, next session with questions saved.
- November: 24px take-home bar with Into wealth, Essentials, Lifestyle, Surplus labelled under it; under Into wealth: 25% of pay, +2 pts on Oct, small trend line.
- Next steps (card): three steps with action and Mark as done / Undo.

### Wealth
- Hero (desktop raised tile): figure; stats Growth, Return, A year; range tabs; chart with paid-in line.
- Wealth by type (desktop): **tall donut**, no heading; type rows below with totals; the donut centre shows the hovered or opened type's share; a row or segment opens that type's accounts in a card below.
- Accounts card: per account name, type, value, this month, return; account opens its holdings.
- Holdings (fully open): units, average price, current price, invested, value, return £ and %, share of account bar.
- Treemap (bigger: 360px desktop, 260px phone) with 1% move beside it (desktop). Tiles too short for two lines show name and % on one line; very small tiles hide the %; hover or tap shows name, value, share, account.
- Dividends strip: p/a, received, p/m, months paid, next payment, small year bars; Show details opens below: reinvest projection, yield vs easy-access, dividend growth, year chart by payer with reinvested toggle, payers.
- Checks as tiles: Priority (feature tile), Talking point, On track (4 ticks); each opens its detail.

### Goals
- Headline goal card: ring; title; "£12,400 of £20,000 · On track · plan Dec 2028"; figures To go, Each month, Projected (Saved dropped: the ring line already says it).
- What if + chart (one card): goal picker, Monthly / One-off, slider, result date and "x months ahead / behind plan". **The chart follows the chosen goal**: title (goal, target, plan), target line, plan-date line, year axis; current path faint dashed, What if path bright, the date the target is reached marked. The headline card stays on the headline goal.
- Next milestone (countdown and status), Into goals each month (total and split by goal), Coach's corner with "Discuss next session".
- Goal rings with status and "£x a month"; goal panel with close button.
- Timeline: year order with dots sized by goal amount (desktop row; phone vertical list).

### Forecast
- Hero: value at retirement age; stats Above your number, Free at, Your number; chart with Free-at dot and your-number line.
- Inputs card: growth 2/5/8%, monthly saving, retire at, spending; Save as my plan / Reset once changed; More settings.
- How it could go: Range / Order toggle inside the card.
- What would move it: three compact rows.
- Coach at the bottom; "What this forecast assumes" is a link by the disclaimer that opens the panel.

### Cashflow
- Hero: This month / 12 months; month: 25%, 24px bar with target; 12 months: average %, 12 bars (sage on target, slate below, gold this month), "£6,470 into wealth over 12 months · 10 of 12 on target".
- Warning chip under the hero bar: "Lifestyle up three months running · +£206 on October".
- **Safety net card**: Building tag; "2.0 of 6 months covered"; Cash, Monthly spend, Target; stage bar with Buffer / Stage 2 / Full amounts; "Next: Stage 2 · £1,516 to go · about 7 months at your £240 surplus"; "Held in Monzo and Chase saver".
- **Last 12 months card removed** (its figures live in the 12 months view and the warning).
- Flow: take-home into four groups with £ and %; "Decide where the £240 goes".
- What if: lifestyle to wealth slider redraws the flow live; conversion change, Extra by 55 (in today's money), Free at; See it on Forecast. Phone folds Extra by 55 and the link behind "More detail".
- Debts row; Coach with "Add to next session"; Coming soon: Debts (repayments, payoff dates), Spending categories.

### More
- Phone: each group a tile of rows.
- Desktop: grouped list on the left (cols 1-4), the opened item in a panel on the right (e.g. Accounts: summary, Update balances, Add account, type rows), as live.

---

## 4b. Adaptations now part of the design
- Wealth and Home phone heroes: figure, one change line with an arrow, a tall chart without an axis, range buttons under it (1M 3M YTD 1Y 3Y 5Y All); the change line follows the range.
- Arrows with colour on change figures; no + or − next to an arrow.
- Wealth phone: wealth by type as Rows (or Grid) that replace the Accounts dropdown; a type opens its accounts in place; an account opens a sheet of its holdings; a holding opens its detail (value, chart, shares @ average, price, invested, return, share of account, 1% move) with a way back to the account.
- Ticker icons in company colours (real logos in the build if available).
- Home safety net: Building tag, months covered, three-stage bar in sand, next stage and time; opens Cashflow.

## 5. Live features to keep (not designed in the mockup)
Apply the rules above; keep behaviour as live.
- Portfolio Lab, Update balances flow and price refresh, onboarding and wealth setup.
- Every Settings sub-page (accounts, holdings, property and debts, income and spending, goals, profile, you and investing, plan settings incl. pay-cycle month, documents, membership, appearance, notifications, security and data).
- Check-in flow and meeting notes; adviser tools; feedback; document and forecast viewers; coach notes; wealth board.
- Households and joint accounts / joint expenses; discrepancy dismiss; last viewed; cash interest; emergency fund account link; auto monthly snapshots; salary sacrifice; spent from savings.
- Live warnings and states (e.g. "Spending is more than you took home", "No safety net account linked").
- Light theme (see open questions).

## 6. Data to check before building (the mockup shows, live may not store)
- Holdings: units, average price, current price, invested.
- Home: 6-month wealth conversion series; growth over 3 years.
- Goals: monthly amount per goal; projection per goal; next milestone date.
- Cashflow: months on target and total into wealth over 12 months; lifestyle trend; time to next safety-net stage.
- Dividends: reinvest projection, yield vs easy-access, dividend growth, received vs estimate by year and payer.
- Portfolio checks values; next session date, time, label, questions saved.
Where data is missing: flag it, do not invent figures.

## 7. Open questions
1. **Light mode**: keep and remap to the new scale and meanings, or drop.
2. Build order (one session per stage, signed off each time): colours, type and shell; Home with check-in; Wealth (largest); Goals; Cashflow; Forecast; More.
3. **Portfolio screen** (to do, Paddy 8 Dec): bring back a Portfolio screen. Scope to discuss first: holdings across accounts, treemap and 1% move, sectors and concentration, Portfolio Lab link, where it sits in the navigation, and what moves off Wealth.
4. Safety net line on Home: proposal made (status tag, months covered with the three-stage bar in sand, next stage and time, opens Cashflow); waiting on Paddy.
5. Clean-up before the build: the mockup still carries the A and C stylesheets (C is Mix's base, so only A's rules can go) and the Full bento rules if Mix is final.

## 8. How to check each stage
- Demo client only (`scripts/wos-demo`), never real client data.
- Playwright at 390x844, 360x780, 1440x900, 1280x800; no console errors; no sideways scroll on phone; reduced motion shows end states; every control exercised.
- Send phone and desktop screenshots side by side with the preview link; wait for sign-off before the next stage.
