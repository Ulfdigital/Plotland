-- Plotland – Datenbank (Neon/Postgres). Nur hinzufügend; einmalig ausführen.
create table if not exists pl_players (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  name text not null,
  coins integer not null default 300 check (coins >= 0),
  xp integer not null default 0,
  streak integer not null default 0,
  last_daily text not null default '',
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create table if not exists pl_plots (
  id serial primary key,
  idx integer not null unique,
  px integer not null,
  py integer not null,
  owner uuid not null unique references pl_players(id),
  name text not null,
  tiles jsonb not null default '{}'::jsonb,
  hearts integer not null default 0,
  collected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (px, py)
);
create index if not exists pl_plots_updated on pl_plots (updated_at);
create table if not exists pl_hearts (
  plot_id integer not null references pl_plots(id),
  player_id uuid not null references pl_players(id),
  day text not null,
  created_at timestamptz not null default now(),
  primary key (plot_id, player_id, day)
);
create index if not exists pl_hearts_player_day on pl_hearts (player_id, day);
create table if not exists pl_events (
  id bigserial primary key,
  at timestamptz not null default now(),
  plot_id integer references pl_plots(id),
  text text not null
);
