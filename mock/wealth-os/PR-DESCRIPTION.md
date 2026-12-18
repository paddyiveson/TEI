# Wealth OS: saved data, savings rates, Wealth over time, check-in reflection and coach view

Branch `wos/data-and-checkins`. Not pushed, no PR opened. Preview link: added once pushed.

## Apply these migrations first, in this order (NOT applied to live)

1. `029`, `030`, `031` (in the repo, missing on live; `025` is not needed)
2. `034_wealth_snapshots.sql` (table, functions, nightly job at 21:30 UTC, backfill from the monthly figures)
3. `035_checkins.sql` (one row per finished check-in)

Both new migrations are rerun-safe. They were tested on a throwaway local Postgres with stubbed schemas: priority upsert, one point per scope per day, `record_snapshot` permission checks, and RLS read as a client, another client and the adviser. They have not been run against live Supabase. The app fails soft without them (Wealth over time falls back to the monthly figures; check-ins finish without a record).

## What changed

- Saved data (034): points for total, each account, each holding (units, average cost) and each debt. A check-in beats a nightly or sync point for the same day. A catch-up check-in is dated at the end of that month.
- Savings rates (`TEI.calc.savingsRates`): Wealth Conversion is investment accounts only. Total savings rate adds cash and is never below it. No take-home shows "Not enough information". The existing 20% target and nudges still read the narrower number.
- Home: the This month row shows Wealth Conversion, Total savings rate and Surplus, with a link to Wealth over time.
- Wealth over time (new page): period chips (Last month, 3 months, 6 months, Since the plan started, Custom dates), start, end and change, paid in against market movement (market movement is the remainder, so they always add up), highlights, the period in words (one column), the two rates and the safety net, By account, and meeting notes and check-ins. A month with no figures is a gap. Reached from a Wealth dropdown in the top bar (desktop) and a link at the top of Wealth (phone).
- Check-in Summary: now shows the two rates, and in self mode the client's reflection.
- Self check-in: the client login runs the check-in alone, with a Reflection step (three optional questions) before the Summary. A coach login runs the coach-led check-in. The record's mode comes from the login, and RLS stops a client writing an adviser row. A self check-in publishes nothing to the Library or pages.
- Coach view: a Check-ins page (More menu, adviser only) with "Before your next session" and "Earlier check-ins", with skipped months as gaps.
- Demo data: `?demo=history` (six months, one skipped month, units on two holdings, debts, three check-ins, a note), `onesnap` and `notakehome`.

## Decisions as approved

Snapshot scopes account, holding, total; nightly job; check-in wins; Wealth Conversion investment-only; no pay-timing option; one-column written summary; Wealth menu with one entry; mode decided by login role; Reflection is step 5 of 6; "About 22 months to go" stays.

## Deviations to know about

- Added a `liability` snapshot scope (not in Gate 1) so Wealth over time can show debt change.
- The Summary was not rebuilt to the full approved layout. It has the rates and the reflection added to the existing cards. The folded bands in the mock (Where it went, Shares bought and sold, Against your plan) are not built.
- Home keeps the existing quiet-home styling for the new row, not the mock's card styling.
- Wealth over time: the written summary has no goals or spending lines. Most bought, Most sold and Biggest gain only appear once holding points carry units (after 034). The safety net shows now only, not the start.
- Nothing yet calls `record_snapshot` with source `sync` from the Trading 212 sync. The nightly job covers the day; wiring the sync is a follow-up.
- Holding history only starts when 034 is applied.

## Checks run (local, demo client, Playwright)

- 80 page and width cases (390, 360, 860, 861, 1440; light and dark; Home, Wealth over time, Wealth, Check-ins, one-point and no-take-home states): no horizontal overflow, no console errors, new tap targets at least 44px.
- Paid in plus market movement equals the change for every period; Total savings rate never below Wealth Conversion across twelve months; zero take-home gives null.
- Self check-in end to end (reflection saved on the record, point written, mode self); coach check-in writes mode adviser with no reflection step; Same and Undo still work.
- `node --check` on every changed script.
- Not done: visual review of every dark and 360 image, a real-phone check, and the project skills were not loaded in this session.

## What to check on the preview

Wealth over time on your phone; the Home row; a self check-in from a client login and the coach's Check-ins page; apply the migrations on a copy first.

Screenshots: `mock/wealth-os/build-shots/`.

This is education, not personal financial advice.
