-- 036: the client's own safety net stages (months of spending).
-- Applied to live 2026-12-19 (Paddy asked for it). Additive and rerun-safe; null means the TEI default.
--
-- A safety net has three stages: a working buffer, a second stage, and the full net (the existing
-- safety_net_months target). The months differ by client, so each client and their coach set the
-- first two. Defaults when null: buffer 1 month, stage 2 three months. The app keeps
-- buffer < stage 2 < full target.
alter table wealth_os.cashflow_settings
  add column if not exists safety_net_buffer_months smallint check (safety_net_buffer_months between 1 and 12),
  add column if not exists safety_net_stage2_months smallint check (safety_net_stage2_months between 1 and 24);
comment on column wealth_os.cashflow_settings.safety_net_buffer_months is 'Months of spending that make a working buffer (stage 1). Null = 1.';
comment on column wealth_os.cashflow_settings.safety_net_stage2_months is 'Months of spending for stage 2. Null = 3.';
