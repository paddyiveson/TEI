-- 032: Forecast plan, spending change a year (until retirement, and in retirement).
-- NOT YET APPLIED: needs Paddy's go-ahead. Must be applied before the app that sends these columns goes live.
-- Percent a year, negative allowed, in today's money. Safe to rerun.

alter table wealth_os.cashflow_settings
  add column if not exists plan_spend_now numeric,   -- % a year, from today until the retirement age
  add column if not exists plan_spend_ret numeric;   -- % a year, after the retirement age

comment on column wealth_os.cashflow_settings.plan_spend_now is 'Forecast plan: yearly spending changes by this % a year until retirement (negative allowed).';
comment on column wealth_os.cashflow_settings.plan_spend_ret is 'Forecast plan: yearly spending changes by this % a year in retirement (negative allowed).';
