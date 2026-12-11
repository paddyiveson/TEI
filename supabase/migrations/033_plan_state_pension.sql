-- 033: Forecast plan, State Pension (amount a year in today's money, and the age it starts).
-- NOT YET APPLIED: needs Paddy's go-ahead. Must be applied before the app that sends these columns goes live.
-- Safe to rerun.

alter table wealth_os.cashflow_settings
  add column if not exists plan_state_pension     numeric,   -- pounds a year, today's money
  add column if not exists plan_state_pension_age integer;   -- age it starts

comment on column wealth_os.cashflow_settings.plan_state_pension is 'Forecast plan: State Pension in pounds a year (today''s money); 0 or null means not included.';
comment on column wealth_os.cashflow_settings.plan_state_pension_age is 'Forecast plan: age the State Pension starts.';
