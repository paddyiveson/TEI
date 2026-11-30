-- 028: anonymous homepage quiz events.
-- Applied to the TEI project (ztyqijiiayrengvxsqkw) on 30 November 2026.
--
-- One row per tap in the homepage chips and quiz sheet, so the funnel can be
-- read: chip tapped, each answer, result shown, the optional "sharper read",
-- which link was clicked, where people dropped out.
--
-- No personal data lives here. There is no name, email, cookie or stored id:
-- "visit" is a random string made when the page loads and held in memory only,
-- so it groups one visit's taps and is lost on reload.
--
-- Like public.leads, anonymous visitors may insert and nobody anonymous may
-- read. Advisers read. The column checks keep the open insert from being used
-- to store anything but short, known values.

create table if not exists public.quiz_events (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  visit      text not null check (char_length(visit) between 6 and 40),
  event      text not null check (event in
               ('open','answer','result','optional_start','picture','cta','email','close')),
  chip       text check (chip is null or chip in ('plan','new','lost','noplan','idle','none')),
  step       text check (step is null or char_length(step) <= 24),
  answer     text check (answer is null or char_length(answer) <= 80),
  stage      text check (stage is null or char_length(stage) <= 24),
  cta        text check (cta is null or char_length(cta) <= 24)
);

create index if not exists quiz_events_created_idx on public.quiz_events (created_at desc);
create index if not exists quiz_events_visit_idx on public.quiz_events (visit);

alter table public.quiz_events enable row level security;

revoke all on public.quiz_events from anon, authenticated;
grant insert on public.quiz_events to anon;
grant select on public.quiz_events to authenticated;

drop policy if exists "anon can insert quiz events" on public.quiz_events;
create policy "anon can insert quiz events"
  on public.quiz_events for insert to anon with check (true);

drop policy if exists "adviser can read quiz events" on public.quiz_events;
create policy "adviser can read quiz events"
  on public.quiz_events for select to authenticated using (wealth_os.is_adviser());

-- A simple funnel for advisers: visits that reached each event, by chip.
-- security_invoker makes the view obey the policies above.
create or replace view public.quiz_funnel with (security_invoker = true) as
select
  coalesce(chip, 'none')                    as chip,
  count(distinct visit)                     as visits,
  count(distinct visit) filter (where event = 'result')         as reached_result,
  count(distinct visit) filter (where event = 'optional_start') as started_sharper,
  count(distinct visit) filter (where event = 'picture')        as reached_picture,
  count(distinct visit) filter (where event = 'cta')            as clicked_a_link,
  count(distinct visit) filter (where event = 'cta' and cta = 'book')     as clicked_book,
  count(distinct visit) filter (where event = 'cta' and cta = 'whatsapp') as clicked_whatsapp
from public.quiz_events
group by 1;

grant select on public.quiz_funnel to authenticated;
