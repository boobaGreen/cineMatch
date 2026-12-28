-- Esegui questa query in Supabase → SQL Editor per creare le tabelle di CineMatch

create table if not exists public.items (
  id text primary key,
  tmdb_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  title text not null,
  year text default '',
  poster_path text,
  watched_claudio boolean not null default false,
  watched_eusebia boolean not null default false,
  watchlist boolean not null default false,
  note text not null default '',
  note_eusebia text not null default '',
  rating_claudio integer not null default 0,
  rating_eusebia integer not null default 0,
  diary_comment text not null default '',
  diary_comment_eusebia text not null default '',
  watched_at bigint,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- Aggiornamento sicuro se `items` esiste già:
alter table public.items add column if not exists watched_at bigint;
alter table public.items add column if not exists note_eusebia text not null default '';
alter table public.items add column if not exists diary_comment_eusebia text not null default '';

-- Abilita Row Level Security con accesso pubblico per app personale privata
alter table public.items enable row level security;

drop policy if exists "cinematch_all_access" on public.items;
create policy "cinematch_all_access"
  on public.items
  for all
  using (true)
  with check (true);

-- Tabella separata per la modalità "Match di coppia" (swipe Sì / Passo)
create table if not exists public.swipes (
  id text primary key,
  user_id text not null check (user_id in ('claudio', 'eusebia')),
  mode text not null check (mode in ('tonight', 'discover')),
  tmdb_id integer not null,
  media_type text not null check (media_type in ('movie', 'tv')),
  vote text not null check (vote in ('yes', 'no')),
  title text not null,
  year text default '',
  poster_path text,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

alter table public.swipes enable row level security;

drop policy if exists "cinematch_swipes_all_access" on public.swipes;
create policy "cinematch_swipes_all_access"
  on public.swipes
  for all
  using (true)
  with check (true);

-- Abilita Realtime su entrambe le tabelle (esegui separatamente se `items` era già presente)
alter publication supabase_realtime add table public.swipes;
