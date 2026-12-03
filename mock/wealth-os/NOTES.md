# Wealth OS notes

Working notes for Wealth OS builds. The Quiet redesign reads these.

## Next steps targets

Every next step on Home (and in the Library's Agreed next steps) can carry a
target that takes the client straight to the feature it is about. Built in
`hub/js/wealth-os/21-step-links.js` (master list item 9, Nov 2026).

### Target shape

```js
target: { page, section, open }   // open is optional; the whole field is nullable
```

- `page`: a Wealth OS page id (`TEI.app.PAGES`), or `book` / `lesson` for the two outside links.
- `section`: the block to scroll to (table below).
- `open`: a panel to open on arrival (table below).

A step with no target, or one that no longer resolves (unknown page or
section, a goal that has been deleted), shows no link: just the step and
Mark as done. Never a dead link.

### Sections

| `section` | `page` | Element id | What it is |
|---|---|---|---|
| `safety-net` | `cashflow` | `#safety-net` | Safety net tile |
| `what-if` | `cashflow` | `#what-if` | Scenario corner ("What if you moved more into wealth?") |
| `month-update` | `cashflow` | `#month-update` | Wealth conversion rate tile, which holds Update this month |
| `check-in` | `home` | none | The monthly check-in (opens the full-screen flow). Written as `{page:'home', open:'check-in'}`; the section is filled in for you |
| `accounts` | `progress` (Wealth) | `#accounts` | Accounts and debts ("Where it is") |
| `forecast-inputs` | `planning` (Forecast) | `#forecast-inputs` | Forecast hero, which holds Adjust |
| `goals` | `goals` | `#glCards` | Goal cards; each card is `#goal-<goal id>` |
| `settings` | `mydetails` | none | Settings; needs an `open` value |

### Open values

| `open` | Use with `section` | What it opens |
|---|---|---|
| `month-update` | `month-update` | The monthly check-in at step 2, The month (the Update this month drop-down on Cashflow stays, reached from its own button) |
| `check-in` | `check-in` | The monthly check-in at step 1, Balances |
| `what-if` | `what-if` | Unfolds Scenario corner on phones (always open on desktop) |
| `update-balances` | `accounts` | The monthly check-in at step 1, Balances (the old Update balances panel now holds Debts and Dividends only) |
| `accounts` | `accounts` | Opens the Accounts and debts list |
| `forecast-inputs` | `forecast-inputs` | Adjust forecast |
| `goal:<goal id>` | `goals` | Scrolls to that goal's card and glows it |
| `settings-accounts` | `settings` | Settings > Accounts |
| `settings-plan` | `settings` | Settings > Plan (where the safety net account is chosen) |

Outside links (new tab, nothing to scroll to):

| Target | Goes to |
|---|---|
| `{page:'book'}` | The Cal.com Plan & Review booking page |
| `{page:'lesson', open:'<url>'}` | That lesson (a site path starting `/` or an `https://` URL) |

### Link labels

Generated from the target, never typed. Gold `.hm-link.hm-step-go`, 44px tall, ending in ` ›`.

| Target | Label |
|---|---|
| `safety-net` | Open safety net › |
| `what-if` | Try it in What if › |
| `goal:<id>` | See your goal › |
| `forecast-inputs` | Update your forecast › |
| `update-balances` | Update your balances › |
| `accounts` (open) | See your accounts › |
| `month-update` with open | Log this month › (opens the check-in at The month) |
| `check-in` | Start this month's check-in › (Continue check-in › while one is part done) |
| `month-update` without open | See this month › |
| `settings-accounts` | Add an account › |
| `settings-plan` | Choose the account › |
| `book` | Book a session › |
| `lesson` | Read the lesson › |

### Behaviour

- The link is `?focus=<section>[&open=<value>]`, pushed onto history. Back
  returns to Home with whatever the link opened closed; a reload or shared
  link on `?focus=` lands in the same place.
- On arrival: show the page, open the panel if set, and scroll the section
  to 24px below anything pinned at the top. A soft gold glow fades over
  1.2s (`.wos-focus-glow`); with reduced motion there is no glow, just the jump.
- Same on phone and desktop.
- Tapping the link never marks the step done. Mark as done is unchanged.

### Automatic steps today

| Step | Target |
|---|---|
| Add your first account | `{page:'mydetails', section:'settings', open:'settings-accounts'}` |
| Do this month's check-in (replaces Update this month's balances and Log this month's cashflow; gone once every account and the month have this month's figures) | `{page:'home', open:'check-in'}` |
| Choose where your safety net is kept | `{page:'mydetails', section:'settings', open:'settings-plan'}` |
| Build your safety net | `{page:'cashflow', section:'safety-net'}` |
| Look at your [goal] goal | `{page:'goals', section:'goals', open:'goal:<id>'}` |
| Review your spending | `{page:'cashflow', section:'month-update'}` |

### Coach steps (next PR)

The coach's own step (`client.insights.nextBestAction`) already honours a
`target` field, but nothing saves a coach step yet. The follow-up adds where
it is stored and the adviser editor, with a "Links to" dropdown: Safety net,
What if, A goal… (then that client's goals), Forecast inputs, Update balances,
Log this month, Monthly check-in, A lesson… (then the lessons list), Book a session, None.
Each option maps to one target above. No free text.

## Monthly check-in (master list item 15, 2 Dec 2026)

Built in `hub/js/wealth-os/22-check-in.js`, styles in `hub/css/wos2-checkin.css` (shared `--w-*` tokens only).

- A full-screen flow in three steps: Balances, The month, Summary. Same flow for client and coach; the coach also gets the Notes box and the next step on the Summary.
- Everything saves as it is typed, through the same saves as the old panels. `TEI.checkIn.open({step})`, `.status()`, `.close()`.
- Entry points: Home step, Wealth hero button (reads Continue check-in while part done), Cashflow's Update this month foot link, the coach bar's Start check-in, and the old `update-balances` and `month-update` step links.
- Pause and resume: step and active row in sessionStorage; notes draft, share-count and debt "done" marks in localStorage, keyed by client id and month.
- Test data: `?demo=checkin` (add `coach` for the coach's view and `persist` to keep saves across a reload) in `scripts/wos-demo`.
- The coach's next step is set on the Summary (coach view) and saved to `clients.wealth_next_steps` as an entry with `source:'coach'`; the client loader reads the latest one as `insights.nextBestAction`, which Home already shows first. Link options: Monthly check-in, Safety net, What if, Forecast inputs, Book a session, or one of the client's goals.
- Step headings can be shown in a serif italic to compare: `?serif=on` or `?serif=off` (remembered on the device).
- Phone row control: text actions (default) or one round tick (empty = Same, gold tick = confirmed, tap again to undo), to compare: `?ctl=round|text` (remembered on the device).
- Phone Balances and The month as flat sections on the sheet (default) or one card per account, to compare: `?cards=flat|cards` (remembered on the device). The round row control is now the default (`?ctl=text` for the text actions).
- Phone design reset (one family, five sizes, three surfaces, one accent): `?look=spec` (default) or `?look=current` for the previous look (remembered on the device). Cards per account are the default again (`?cards=flat` for flat sections).
- Phone navigation: the step tabs leave the header (a title, Notes for the coach, and the X). The three steps are tappable segments at the bottom, above the Next button, hidden while the keyboard is open. Desktop and tablet keep the rail in the header.

## Preview builds
Vercel only builds `main`, `mock/*` and `page/*` (the ignored-build-step rule). To preview this work, push it to a `mock/...` branch, for example `mock/wealth-os-check-in`.

## Quiz flow (sections, not steps)
The check-in is five sections: Your month, Cash, Investments, Debts, Summary (a section with no rows is skipped).
Old links that open `balances` now open Your month (pay first).
- **Your month:** the four cashflow figures, then "Where it went": what was paid into each account this month. Optional. It writes the deposits log (`saveAccountDeposit`, relief at 25% for LISA and pension), so "Paid in" on the side card and Summary reads from it. A "Not yet placed" pill shows the Wealth building figure less what has been placed.
- **Cash, Investments, Debts:** one line of context under the question, the rows, "Same for all", then a result card (cash: change, paid in, cash total, safety net; investments: change, paid in, market movement once every row is in; debts: change and owed now).
- **Expected balance:** an account with money paid in opens on last month plus paid in plus relief ("expect £X"); "Same" confirms that figure. Funds and share-priced holdings have no per-fund deposit, so they open on last month.
- Typing `+500` into a balance still adds to it and logs the deposit (the "+ Add £" button is gone; the split replaces it).
- Wording is descriptive only, never advice.

## Intro screen and goals on the Summary
- **Intro:** a calm first screen, once a month. It shows when the check-in is opened fresh (no progress this month, nothing confirmed yet, and the link names no section). Opening a named section, such as the Cashflow shortcut, resuming, or reopening in the same month skips it. It lists the sections, what to have to hand, and the coach's last next step ("Last time" for the coach, "Your next step" for the client). "Start" marks it seen for the month. `?intro=1` forces it for testing.
- **Goals:** the Summary has a "Your goals" card (up to three goals measured in linked accounts). It shows progress now, the amount held against the target, and the amount moved since the check-in opened (the goal's figure is snapshotted in the month's baseline). Income and tick-box goals are left out. No goals, no card.

## Pay-cycle months (migration 029, not applied)
- `clients.month_start_day` (1 to 28, default 1) is the day a month starts. A month is named for the month its cycle ends in: with 28, 28 Oct to 27 Nov is "November" and from 28 Nov the client is in "December". `TEI.data.currentMonthKey()` follows it everywhere in Wealth OS; 1 is a calendar month and changes nothing.
- Until the column exists the day is kept on the device (`tei-month-start:<clientId>`); the loader reads the column first, then the device. `TEI.wealthOS.saveMonthStartDay` writes both and reports whether the database took it.
- **Check-in month:** with a cycle set, the check-in is for the cycle that has just closed until it has figures (or 20 days have passed), so a client paid on the 28th who starts on the 30th does November's. The intro shows the cycle dates, a "Check in for X instead" link when the other month is open, and "Month starts on the Nth" to change the day. A late check-in saves under the earlier month, treats share counts, debts and cash balances as today's, and brings any unconfirmed copy in the new cycle up to date. Manual-priced fund valuations count as current.
- **Where it is set:** the check-in intro, Settings > Plan settings ("Your month starts on"), and onboarding step 2 ("Your month", before Income). All three call `TEI.wealthOS.saveMonthStartDay`, so the day is read back everywhere the same way. Changing it re-renders the current page.

## From the first personal check-in
- **Essentials and lifestyle:** one line of definitions under the pay rows, and the same words in each row's "i" (essentials: bills and costs you cannot skip; lifestyle: what you choose to spend on).
- **Salary sacrifice:** pension rows in "Where it went" have a second row, "Employer and salary sacrifice" (prefilled from last month). It counts in paid in and in the expected pension balance. It is never counted against Wealth building, because it comes off before take-home pay. Tax relief stays at 25% of the personal amount.
- **Cash spent from savings:** the entry sits on the first page, under "Spent from savings" after "Where it went" (one row per cash account). If spending plus Wealth building is above take-home, a hint offers the overspend in one tap. The Cash page then works out the expected balance (last month plus paid in, less spent) and the balance opens on it, editable; if the entered balance is still lower, it offers to count the difference as spent. Earlier wording, kept for the rule: each cash account has a "Spent or taken out" row. When a confirmed balance is lower than last month plus paid in less taken out, a hint offers the shortfall in one tap ("Use £408"); a higher balance reads as probably interest. The figure feeds the expected balance, the Cash result card, and the Summary (Market movement is change less paid in, plus money taken out; a "Taken out of cash" tile shows when there is one). Stored in `account_deposits.withdrawn_amount` (migration 030, not applied); until then it is kept on the device (`tei-ci-out:<client>:<month>`).
- **Add a holding:** "Add a holding" under each account in Investments opens a short sheet (name, how it is priced, then value or US ticker and shares). It uses the existing holding save, fills this month's value, and shows the new row at once. Accounts are still added in Settings.
