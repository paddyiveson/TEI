-- 031: Client Hub revamp tables (new "hub" schema).
-- NOT YET APPLIED. Written as a file for review; apply it from the SQL editor.
--
-- After applying: Supabase dashboard > Project Settings > Data API > "Exposed
-- schemas" must include "hub", otherwise the browser cannot reach these tables.
--
--   hub.coach_messages  one-way note from a client to their coach (the "Message
--                       your coach" close on every Hub page). The reply goes by
--                       email, so there is no thread and no read-back for clients.
--   hub.article_reads   which members articles a client has opened, so Research
--                       can rank unread pieces higher.
--   hub.note_prices     delayed share price per company-note ticker, written by
--                       the refresh-note-prices Edge Function, read by the notes.
--
-- Safe to re-run.

create schema if not exists hub;
grant usage on schema hub to authenticated, service_role;

-- 1. Coach messages --------------------------------------------------------

create table if not exists hub.coach_messages (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  page       text check (page is null or char_length(page) <= 300)
);
create index if not exists coach_messages_created_idx on hub.coach_messages (created_at desc);
create index if not exists coach_messages_user_idx on hub.coach_messages (user_id);

alter table hub.coach_messages enable row level security;
revoke all on hub.coach_messages from anon, authenticated;
grant insert on hub.coach_messages to authenticated;
grant select on hub.coach_messages to authenticated;

drop policy if exists "client can send a message" on hub.coach_messages;
create policy "client can send a message"
  on hub.coach_messages for insert to authenticated with check (user_id = auth.uid());

-- Advisers read every message. Clients read nothing back: one way.
drop policy if exists "adviser can read messages" on hub.coach_messages;
create policy "adviser can read messages"
  on hub.coach_messages for select to authenticated using (wealth_os.is_adviser());

-- 2. Article reads ---------------------------------------------------------

create table if not exists hub.article_reads (
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  slug     text not null check (char_length(slug) between 1 and 120),
  read_at  timestamptz not null default now(),
  primary key (user_id, slug)
);

alter table hub.article_reads enable row level security;
revoke all on hub.article_reads from anon, authenticated;
grant select, insert on hub.article_reads to authenticated;

drop policy if exists "client reads own reads" on hub.article_reads;
create policy "client reads own reads"
  on hub.article_reads for select to authenticated using (user_id = auth.uid());

drop policy if exists "client records own reads" on hub.article_reads;
create policy "client records own reads"
  on hub.article_reads for insert to authenticated with check (user_id = auth.uid());

-- 3. Note share prices -----------------------------------------------------

create table if not exists hub.note_prices (
  ticker     text primary key,
  price      numeric not null check (price > 0),
  change     numeric,
  change_pct numeric,
  currency   text not null default 'USD',
  fetched_at timestamptz not null default now(),
  last_error text
);

alter table hub.note_prices enable row level security;
revoke all on hub.note_prices from anon, authenticated;
grant select on hub.note_prices to authenticated;
grant select, insert, update on hub.note_prices to service_role;

drop policy if exists "signed-in clients read prices" on hub.note_prices;
create policy "signed-in clients read prices"
  on hub.note_prices for select to authenticated using (true);
