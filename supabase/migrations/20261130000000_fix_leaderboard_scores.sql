-- ============================================================================
-- NOVA Gaming Platform - Leaderboard & Scores Universal Fix
-- Migration: 20261130000000_fix_leaderboard_scores.sql
-- Safe & Idempotent (drops view before recreating to avoid PostgreSQL 42P16)
-- ============================================================================

alter table public.scores add column if not exists session_duration_sec integer default 60;

-- Drop restrictive foreign keys on game_id so built-in and uploaded games work seamlessly
alter table public.scores drop constraint if exists scores_game_id_fkey;
alter table public.game_votes drop constraint if exists game_votes_game_id_fkey;
alter table public.game_ratings drop constraint if exists game_ratings_game_id_fkey;
alter table public.game_plays drop constraint if exists game_plays_game_id_fkey;
alter table public.favourites drop constraint if exists favourites_game_id_fkey;

drop policy if exists "Authenticated users can submit score" on public.scores;
drop policy if exists "Players can submit scores" on public.scores;
create policy "Players can submit scores"
  on public.scores for insert
  with check (auth.uid() = user_id);

drop policy if exists "Players can update own scores" on public.scores;
create policy "Players can update own scores"
  on public.scores for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Scores are public for leaderboards" on public.scores;
create policy "Scores are public for leaderboards"
  on public.scores for select
  using (true);

drop view if exists public.leaderboards cascade;

create view public.leaderboards as
with normalized_scores as (
  select
    s.id as score_id,
    case
      when lower(s.game_id) in ('sample', 'cybersurge', 'cyber-surge') then 'cyber-surge'
      else lower(s.game_id)
    end as game_id,
    s.score,
    coalesce(s.session_duration_sec, 60) as session_duration_sec,
    s.verified,
    s.created_at,
    s.user_id
  from public.scores s
  where s.score > 0
),
best_per_player as (
  select distinct on (ns.game_id, ns.user_id)
    ns.score_id,
    ns.game_id,
    ns.score,
    ns.session_duration_sec,
    ns.verified,
    ns.created_at,
    ns.user_id
  from normalized_scores ns
  order by ns.game_id, ns.user_id, ns.score desc, ns.created_at asc
)
select
  bp.score_id,
  bp.game_id,
  bp.score,
  bp.session_duration_sec,
  bp.verified,
  bp.created_at,
  bp.user_id,
  coalesce(p.username, 'player_' || substr(bp.user_id::text, 1, 6)) as username,
  coalesce(p.display_name, p.username, 'Player') as display_name,
  p.avatar_url,
  rank() over (partition by bp.game_id order by bp.score desc) as rank
from best_per_player bp
left join public.profiles p on bp.user_id = p.id;

grant select on public.leaderboards to anon, authenticated;
grant select on public.scores to anon;
grant select, insert, update on public.scores to authenticated;
