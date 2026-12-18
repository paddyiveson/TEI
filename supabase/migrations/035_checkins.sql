-- 035: one row per completed check-in (Wealth OS data and check-ins build).
-- NOT APPLIED. Apply order: 029, 030, 031 (missing on live), then 034, then this file.
--
-- A check-in is run by the coach (mode 'adviser', logged in as the adviser) or by the
-- client alone (mode 'self'). The row keeps the Summary figures as they were when the
-- check-in finished (summary), the client's optional reflection (reflection) and, for a
-- coach-run check-in, the meeting-notes document it published (document_id).
-- A client may write only their own 'self' rows; the adviser may write any. Rerun-safe.

create table if not exists wealth_os.checkins (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references wealth_os.clients(id) on delete cascade,
  month_key text not null check (month_key ~ '^[0-9]{4}-[0-9]{2}$'),
  mode text not null check (mode in ('adviser', 'self')),
  run_by uuid default auth.uid(),
  started_at timestamptz,
  finished_at timestamptz not null default now(),
  summary jsonb not null default '{}'::jsonb,
  reflection jsonb,
  document_id uuid references wealth_os.documents(id) on delete set null,
  created_at timestamptz not null default now()
);
comment on table wealth_os.checkins is 'One row per completed Wealth OS check-in. summary and reflection are jsonb snapshots; reflection is only set on self check-ins.';
create index if not exists checkins_client_finished on wealth_os.checkins (client_id, finished_at desc);

alter table wealth_os.checkins enable row level security;

drop policy if exists checkins_select_own_or_adviser on wealth_os.checkins;
create policy checkins_select_own_or_adviser on wealth_os.checkins for select
  using (wealth_os.is_adviser() or exists (select 1 from wealth_os.clients c where c.id = checkins.client_id and c.user_id = auth.uid()));

drop policy if exists checkins_adviser_write on wealth_os.checkins;
create policy checkins_adviser_write on wealth_os.checkins for all
  using (wealth_os.is_adviser()) with check (wealth_os.is_adviser());

drop policy if exists checkins_client_insert_self on wealth_os.checkins;
create policy checkins_client_insert_self on wealth_os.checkins for insert
  with check (mode = 'self' and run_by = auth.uid()
    and exists (select 1 from wealth_os.clients c where c.id = checkins.client_id and c.user_id = auth.uid()));

drop policy if exists checkins_client_update_self on wealth_os.checkins;
create policy checkins_client_update_self on wealth_os.checkins for update
  using (mode = 'self' and exists (select 1 from wealth_os.clients c where c.id = checkins.client_id and c.user_id = auth.uid()))
  with check (mode = 'self' and run_by = auth.uid()
    and exists (select 1 from wealth_os.clients c where c.id = checkins.client_id and c.user_id = auth.uid()));

grant select, insert, update, delete on wealth_os.checkins to authenticated;
