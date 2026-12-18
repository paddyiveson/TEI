-- 034: saved valuations, one history store (Wealth OS data and check-ins, Dec 2026).
-- NOT APPLIED. Written for review; Paddy applies it. Rerun-safe (if not exists, create or replace).
--
-- APPLY ORDER (the PR note repeats this):
--   Live is missing 025, 029, 030 and 031 from the repo. Apply 029, 030 and 031 first
--   (025 only drops two unused tables and is not needed by this work), then 034, then 035.
--
-- What it does
--   1. wealth_os.wealth_snapshots: one row per client, per day, per scope (total, account,
--      holding or liability). A holding row also keeps units and average cost when they are
--      known (broker and US-priced holdings), so share counts can be looked back on.
--   2. Priority on the same day: a check-in write beats a broker sync, which beats the nightly
--      run, which beats a backfill. Writing the same point again never creates a second row.
--   3. wealth_os.snapshot_client(): writes today's points for one client (called by the
--      nightly job and by the check-in on Finish). wealth_os.record_snapshot() is the
--      app-facing wrapper that first checks the caller may act for that client.
--   4. wealth_os.run_daily_snapshot() plus a pg_cron job at 21:30 UTC, after the US close and
--      after the last broker sync (the sync runs 07:05 to 21:05 UTC on weekdays).
--   5. A one-off backfill from account_months and holding_months (carried-forward months are
--      left out, so a skipped month stays a gap). Month values are dated the last day of the
--      month, or today if that month is still running.
--
-- Totals follow the same basis as the Wealth page: accounts plus other assets minus
-- liabilities. Other assets and liabilities have no history, so backfilled totals use today's
-- figure for them (the same simplification the Wealth page already makes).

create table if not exists wealth_os.wealth_snapshots (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references wealth_os.clients(id) on delete cascade,
  snapshot_date date not null,
  scope text not null check (scope in ('total', 'account', 'holding', 'liability')),
  account_id uuid references wealth_os.accounts(id) on delete cascade,
  holding_id uuid references wealth_os.holdings(id) on delete cascade,
  liability_id uuid references wealth_os.wealth_liabilities(id) on delete cascade,
  value numeric not null,
  units numeric,
  avg_cost numeric,
  source text not null check (source in ('checkin', 'sync', 'daily', 'backfill')),
  month_key text not null,
  scope_key text generated always as (scope || ':' || coalesce(account_id::text, '') || ':' || coalesce(holding_id::text, '') || ':' || coalesce(liability_id::text, '')) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint wealth_snapshots_one_point unique (client_id, snapshot_date, scope_key),
  constraint wealth_snapshots_scope_id check (
    (scope = 'total' and account_id is null and holding_id is null and liability_id is null) or
    (scope = 'account' and account_id is not null and holding_id is null and liability_id is null) or
    (scope = 'holding' and holding_id is not null and liability_id is null) or
    (scope = 'liability' and liability_id is not null and account_id is null and holding_id is null)
  )
);
comment on table wealth_os.wealth_snapshots is 'Saved valuations: one point per client, day and scope. Written by check-ins, the nightly run, broker sync and the one-off backfill. Read by Wealth over time.';
create index if not exists wealth_snapshots_client_date on wealth_os.wealth_snapshots (client_id, snapshot_date);
create index if not exists wealth_snapshots_account on wealth_os.wealth_snapshots (account_id, snapshot_date) where account_id is not null;
create index if not exists wealth_snapshots_holding on wealth_os.wealth_snapshots (holding_id, snapshot_date) where holding_id is not null;

alter table wealth_os.wealth_snapshots enable row level security;
-- Same pattern as sessions (022): a client reads their own, a coach reads every client.
drop policy if exists wealth_snapshots_select_own_or_adviser on wealth_os.wealth_snapshots;
create policy wealth_snapshots_select_own_or_adviser on wealth_os.wealth_snapshots for select
  using (wealth_os.is_adviser() or exists (select 1 from wealth_os.clients c where c.id = wealth_snapshots.client_id and c.user_id = auth.uid()));
-- Writes go through snapshot_client / record_snapshot (security definer). A coach may also write directly.
drop policy if exists wealth_snapshots_adviser_write on wealth_os.wealth_snapshots;
create policy wealth_snapshots_adviser_write on wealth_os.wealth_snapshots for all
  using (wealth_os.is_adviser()) with check (wealth_os.is_adviser());
grant select on wealth_os.wealth_snapshots to authenticated;
grant insert, update, delete on wealth_os.wealth_snapshots to authenticated;

-- Source ranking, so a check-in is never overwritten by a lower source on the same day.
create or replace function wealth_os.snapshot_rank(p_source text) returns int
  language sql immutable
as $$ select case p_source when 'checkin' then 4 when 'sync' then 3 when 'daily' then 2 else 1 end $$;

-- Write today's (or a given date's) points for one client. No permission check: only the nightly
-- job and record_snapshot() call it. Revoked from every role below.
create or replace function wealth_os.snapshot_client(p_client_id uuid, p_date date default current_date, p_source text default 'daily')
  returns int
  language plpgsql
  security definer
  set search_path = wealth_os, public
as $$
declare
  v_month text := to_char(p_date, 'YYYY-MM');
  v_n int := 0;
  v_accounts numeric;
  v_other numeric;
  v_debts numeric;
begin
  if p_date > current_date then
    raise exception 'snapshot date % is in the future', p_date;
  end if;

  -- accounts
  insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, account_id, value, source, month_key)
  select a.client_id, p_date, 'account', a.id, coalesce(a.value, 0), p_source, v_month
  from wealth_os.accounts a where a.client_id = p_client_id
  on conflict (client_id, snapshot_date, scope_key) do update
    set value = excluded.value, source = excluded.source, month_key = excluded.month_key, updated_at = now()
    where wealth_os.snapshot_rank(excluded.source) >= wealth_os.snapshot_rank(wealth_os.wealth_snapshots.source);
  get diagnostics v_n = row_count;

  -- holdings (units and average cost where they are tracked)
  insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, account_id, holding_id, value, units, avg_cost, source, month_key)
  select a.client_id, p_date, 'holding', null, h.id, coalesce(h.value, 0), h.units, h.avg_open, p_source, v_month
  from wealth_os.holdings h join wealth_os.accounts a on a.id = h.account_id
  where a.client_id = p_client_id
  on conflict (client_id, snapshot_date, scope_key) do update
    set value = excluded.value, units = excluded.units, avg_cost = excluded.avg_cost, source = excluded.source, month_key = excluded.month_key, updated_at = now()
    where wealth_os.snapshot_rank(excluded.source) >= wealth_os.snapshot_rank(wealth_os.wealth_snapshots.source);

  -- liabilities
  insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, liability_id, value, source, month_key)
  select l.client_id, p_date, 'liability', l.id, coalesce(l.balance, 0), p_source, v_month
  from wealth_os.wealth_liabilities l where l.client_id = p_client_id
  on conflict (client_id, snapshot_date, scope_key) do update
    set value = excluded.value, source = excluded.source, month_key = excluded.month_key, updated_at = now()
    where wealth_os.snapshot_rank(excluded.source) >= wealth_os.snapshot_rank(wealth_os.wealth_snapshots.source);

  -- total: accounts plus other assets minus liabilities
  select coalesce(sum(a.value), 0) into v_accounts from wealth_os.accounts a where a.client_id = p_client_id;
  select coalesce(sum(w.value), 0) into v_other from wealth_os.wealth_assets w where w.client_id = p_client_id;
  select coalesce(sum(l.balance), 0) into v_debts from wealth_os.wealth_liabilities l where l.client_id = p_client_id;
  insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, value, source, month_key)
  values (p_client_id, p_date, 'total', v_accounts + v_other - v_debts, p_source, v_month)
  on conflict (client_id, snapshot_date, scope_key) do update
    set value = excluded.value, source = excluded.source, month_key = excluded.month_key, updated_at = now()
    where wealth_os.snapshot_rank(excluded.source) >= wealth_os.snapshot_rank(wealth_os.wealth_snapshots.source);

  return v_n;
end;
$$;
revoke all on function wealth_os.snapshot_client(uuid, date, text) from public, anon, authenticated;

-- App-facing wrapper: the client may save their own points and a coach any client's.
-- The date may not be in the future. A catch-up check-in passes the last day of its month.
create or replace function wealth_os.record_snapshot(p_client_id uuid, p_date date default current_date, p_source text default 'checkin')
  returns int
  language plpgsql
  security definer
  set search_path = wealth_os, public
as $$
begin
  if p_source not in ('checkin', 'sync') then
    raise exception 'record_snapshot: source must be checkin or sync';
  end if;
  if not (wealth_os.is_adviser() or exists (select 1 from wealth_os.clients c where c.id = p_client_id and c.user_id = auth.uid())) then
    raise exception 'record_snapshot: not allowed for this client';
  end if;
  return wealth_os.snapshot_client(p_client_id, least(p_date, current_date), p_source);
end;
$$;
grant execute on function wealth_os.record_snapshot(uuid, date, text) to authenticated;

-- Nightly run for every client.
create or replace function wealth_os.run_daily_snapshot() returns void
  language plpgsql
  security definer
  set search_path = wealth_os, public
as $$
declare r record;
begin
  for r in select id from wealth_os.clients loop
    perform wealth_os.snapshot_client(r.id, current_date, 'daily');
  end loop;
end;
$$;
revoke all on function wealth_os.run_daily_snapshot() from public, anon, authenticated;

-- Schedule: 21:30 UTC every day (pg_cron, same as the other wealth_os jobs).
do $$
begin
  if exists (select 1 from cron.job where jobname = 'wealth_os_daily_snapshot') then
    perform cron.unschedule('wealth_os_daily_snapshot');
  end if;
  perform cron.schedule('wealth_os_daily_snapshot', '30 21 * * *', 'select wealth_os.run_daily_snapshot();');
end $$;

-- One-off backfill from the monthly history. Carried-forward months are skipped so a month the
-- client skipped stays a gap. Re-running does nothing (the unique key and do nothing).
insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, account_id, value, source, month_key)
select a.client_id,
       least((date_trunc('month', (m.month_key || '-01')::date) + interval '1 month - 1 day')::date, current_date),
       'account', a.id, m.value, 'backfill', m.month_key
from wealth_os.account_months m
join wealth_os.accounts a on a.id = m.account_id
where coalesce(m.carried_forward, false) = false and m.value is not null
on conflict (client_id, snapshot_date, scope_key) do nothing;

insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, holding_id, value, source, month_key)
select a.client_id,
       least((date_trunc('month', (m.month_key || '-01')::date) + interval '1 month - 1 day')::date, current_date),
       'holding', h.id, m.value, 'backfill', m.month_key
from wealth_os.holding_months m
join wealth_os.holdings h on h.id = m.holding_id
join wealth_os.accounts a on a.id = h.account_id
where coalesce(m.carried_forward, false) = false and m.value is not null
on conflict (client_id, snapshot_date, scope_key) do nothing;

-- Backfilled totals: for every month that has at least one real (not carried-forward) account
-- figure, the sum of ALL that month's account figures (a carried-forward figure is the best
-- known value for an account the client did not touch), plus today's other assets minus today's
-- liabilities (the Wealth page's own simplification). A month with only carried-forward rows
-- gets no total, so it stays a gap.
insert into wealth_os.wealth_snapshots (client_id, snapshot_date, scope, value, source, month_key)
select a.client_id,
       least((date_trunc('month', (m.month_key || '-01')::date) + interval '1 month - 1 day')::date, current_date),
       'total',
       sum(m.value) + coalesce((select sum(w.value) from wealth_os.wealth_assets w where w.client_id = a.client_id), 0)
                    - coalesce((select sum(l.balance) from wealth_os.wealth_liabilities l where l.client_id = a.client_id), 0),
       'backfill', m.month_key
from wealth_os.account_months m
join wealth_os.accounts a on a.id = m.account_id
where m.value is not null
group by a.client_id, m.month_key
having bool_or(coalesce(m.carried_forward, false) = false)
on conflict (client_id, snapshot_date, scope_key) do nothing;
