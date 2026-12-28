-- Esegui questa query in Supabase → SQL Editor per creare la tabella `items` di CineMatch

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
  rating_claudio integer not null default 0,
  rating_eusebia integer not null default 0,
  diary_comment text not null default '',
  watched_at bigint,
  updated_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);

-- Se la tabella esiste già, aggiungi la colonna watched_at senza perdere dati:
alter table public.items add column if not exists watched_at bigint;

-- Abilita Row Level Security con accesso pubblico per app personale privata
alter table public.items enable row level security;

drop policy if exists "cinematch_all_access" on public.items;
create policy "cinematch_all_access"
  on public.items
  for all
  using (true)
  with check (true);

-- Abilita aggiornamenti Realtime in tempo reale tra i due dispositivi
alter publication supabase_realtime add table public.items;
