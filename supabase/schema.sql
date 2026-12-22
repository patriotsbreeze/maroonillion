-- Maroonillion. Run in the Supabase SQL editor. Safe to run again.
-- Only the server touches these tables (service key). Row level security is on with no policies,
-- so the public key can read nothing.
create table if not exists runs (
  id text primary key,
  day int not null,
  player_id text not null,
  name text,
  house text,
  score int not null default 0,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  unique (day, player_id)
);
create table if not exists picks (
  run_id text not null references runs(id) on delete cascade,
  idx int not null,
  prompt_id text not null,
  started_at timestamptz not null default now(),
  answer text,
  points int,
  answered_at timestamptz,
  primary key (run_id, idx)
);
-- Guesses that players say should have counted. Read these and add the good ones to the content files.
create table if not exists reports (
  prompt_id text not null,
  guess text not null,
  n int not null default 1,
  last_at timestamptz not null default now(),
  primary key (prompt_id, guess)
);
alter table reports enable row level security;
create or replace function report(p_prompt text, p_guess text) returns void
language sql set search_path = public as $$
  -- At most 300 different guesses a prompt, so that nobody can bury the real ones.
  insert into reports (prompt_id, guess)
  select p_prompt, p_guess
  where exists (select 1 from reports where prompt_id = p_prompt and guess = p_guess)
     or (select count(*) from reports where prompt_id = p_prompt) < 300
  on conflict (prompt_id, guess) do update set n = reports.n + 1, last_at = now()
$$;
create index if not exists runs_board on runs (day, score desc, finished_at);
create index if not exists picks_tally on picks (prompt_id, answer) where answered_at is not null;
alter table runs enable row level security;
alter table picks enable row level security;
-- New Supabase projects give the server no access to new tables unless it is granted.
grant usage on schema public to service_role;
revoke all on table runs, picks, reports from anon, authenticated;
grant select, insert, update, delete on table runs, picks, reports to service_role;

create or replace function tally(p_prompt text) returns table (answer text, n bigint)
language sql stable set search_path = public as $$
  select answer, count(*) from picks where prompt_id = p_prompt and answered_at is not null group by answer
$$;
create or replace function house_board(p_day int) returns table (house text, players bigint, average numeric)
language sql stable set search_path = public as $$
  select house, count(*), round(avg(score), 1) from runs
  where day = p_day and finished_at is not null and house is not null
  group by house having count(*) >= 3 order by 3 desc, 2 desc
$$;
revoke all on function tally(text), house_board(int), report(text, text) from public, anon, authenticated;
grant execute on function tally(text), house_board(int), report(text, text) to service_role;
