-- Wealth OS -- Phase 27: goal start date and starting amount
--
-- The pace marker on Goals ("where you should be by now") needs the day a
-- goal began and the amount it began from. Until now the app only read these
-- columns, which did not exist, so every goal said the pace needed a start
-- date. Clients can now set and edit both in the goal form.
--
-- start_date backfills to the day the goal was last edited (the nearest
-- record of when it was set up), else today. start_value stays null for
-- goals that already exist: the app treats null as starting from nothing,
-- and the client can put the real figure in.
--
-- No RLS changes needed: row-level policies on goals cover new columns.
-- Safe to re-run.

alter table wealth_os.goals
  add column if not exists start_date date,
  add column if not exists start_value numeric;

update wealth_os.goals
   set start_date = coalesce(last_edited_at::date, current_date)
 where start_date is null;

-- A coach note for the Goals page, alongside portfolio_coach, forecast_coach
-- and cashflow_coach. Same shape; earlier notes live inside it as `history`.
alter table wealth_os.clients
  add column if not exists goals_coach jsonb
  default '{"mode": "auto", "message": "", "updatedAt": null, "actionPage": "", "actionLabel": ""}'::jsonb;
