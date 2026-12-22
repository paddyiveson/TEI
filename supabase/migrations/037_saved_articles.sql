-- Saved articles: a signed-in member bookmarks Articles page entries.
-- One row per (login, article). Own rows only, same pattern as
-- wealth_os.boundary_acknowledgements. The article is identified by its
-- slug in /articles.json; no foreign key, so an article can be retired
-- without touching members' lists.

create table if not exists wealth_os.saved_articles (
  user_id      uuid        not null references auth.users(id) on delete cascade,
  article_slug text        not null check (article_slug ~ '^[a-z0-9-]{1,100}$'),
  saved_at     timestamptz not null default now(),
  primary key (user_id, article_slug)
);

comment on table wealth_os.saved_articles is
  'Articles a signed-in member has saved from the Articles page. Own rows only.';

create index if not exists saved_articles_user_saved_at_idx
  on wealth_os.saved_articles (user_id, saved_at desc);

alter table wealth_os.saved_articles enable row level security;

create policy "saved_articles: own select"
  on wealth_os.saved_articles for select
  using (user_id = auth.uid());

create policy "saved_articles: own insert"
  on wealth_os.saved_articles for insert
  with check (user_id = auth.uid());

create policy "saved_articles: own delete"
  on wealth_os.saved_articles for delete
  using (user_id = auth.uid());

grant select, insert, delete on wealth_os.saved_articles to authenticated;
