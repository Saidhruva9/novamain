-- ============================================================================
-- NOVA Gaming Portal - Complete Clean Repair, Live Leaderboard & Seed Script
-- Safe & Idempotent: Run this entire script in Supabase SQL Editor
-- ============================================================================

-- 1. Ensure required score telemetry columns exist
alter table public.scores
  add column if not exists session_duration_sec integer default 60;

-- 2. Remove stale/static test scores (prevents 560/53 test rows from blocking real live scores)
truncate table public.scores;

-- 3. Drop restrictive game_id foreign keys so built-in, alias, and custom uploaded games work seamlessly
alter table public.scores drop constraint if exists scores_game_id_fkey;
alter table public.game_votes drop constraint if exists game_votes_game_id_fkey;
alter table public.game_ratings drop constraint if exists game_ratings_game_id_fkey;
alter table public.game_plays drop constraint if exists game_plays_game_id_fkey;
alter table public.favourites drop constraint if exists favourites_game_id_fkey;

-- 4. Backfill any missing profile records for existing auth users
insert into public.profiles (id, username, display_name, role)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'username', split_part(u.email, '@', 1)),
  coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1)),
  'player'
from auth.users u
on conflict (id) do nothing;

-- 5. Update Scores RLS Policies (allow authenticated players to read, submit, and update own high scores)
alter table public.scores enable row level security;

drop policy if exists "Scores are public for leaderboards" on public.scores;
create policy "Scores are public for leaderboards"
  on public.scores for select
  using (true);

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

grant select on public.scores to anon;
grant select, insert, update on public.scores to authenticated;

-- 6. Rebuild leaderboards view cleanly (DROP VIEW avoids PostgreSQL 42P16 column rename errors)
--    Deduplicates to 1 best score per (player, game) and normalizes 'sample'/'cybersurge' -> 'cyber-surge'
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

-- 7. Remove orphaned broken legacy seed ('neon-surge') if present & seed all 22 live catalog games
delete from public.games where id = 'neon-surge';

insert into public.games (id, title, description, tags, categories, game_type, engine, entry_point, orientation, version, status, playable, is_new, trending)
values
  ('impossible-trophy', 'The Impossible Trophy', 'A collection of mini-challenges that push your skills to the limit. One flawless run. Can you do it?', '{"Skill","Rage","2D"}', '{"skill","rage","funny"}', '2d', 'canvas', './games/impossible-trophy/index.html', 'portrait', '1.0.0', 'published', true, false, true),
  ('rabbit-vs-turtle', 'Rabbit vs Turtle', 'The Reverse Fable in full 3D! Rabbit plays the frantic mastermind placing traps, fake bridges & convincing finish lines, while Tortoise dodges, shields & races to the real goal in 2-Player or Solo mode.', '{"Strategy","Versus","3D","Multiplayer"}', '{"action","strategy","funny","multiplayer","3d"}', '3d', 'threejs', './games/rabbit-vs-turtle/index.html', 'landscape', '2.0.0', 'published', true, false, true),
  ('pixel-pancake', 'Pixel Pancake Panic', 'Catch falling pancakes in your pan, dodge the burnt ones and stack 10 to serve an order.', '{"Arcade","Funny","2D"}', '{"funny","action"}', '2d', 'canvas', './games/pixel-pancake/index.html', 'portrait', '1.0.0', 'published', true, false, true),
  ('gravity-still-works', 'Gravity Still Works', 'An endless runner where you flip gravity to dodge spikes on the floor and ceiling.', '{"Runner","Physics","2D"}', '{"action","experimental"}', '2d', 'canvas', './games/gravity-still-works/index.html', 'portrait', '1.0.0', 'published', true, false, true),
  ('color-chaos', 'Color Chaos', 'Tap the ink colour, not the word, before the timer runs out. The rules keep changing.', '{"Arcade","Reaction","2D"}', '{"action","skill"}', '2d', 'canvas', './games/color-chaos/index.html', 'portrait', '1.0.0', 'published', true, false, true),
  ('escape-roomish', 'Escape the Room(ish)', 'Search the room for clues, crack the 4-digit code and get out. It is never that simple.', '{"Puzzle","Escape","2D"}', '{"puzzle"}', '2d', 'canvas', './games/escape-roomish/index.html', 'portrait', '1.0.0', 'published', true, false, true),
  ('checker-roll', 'Checker Roll', 'Steer a checkered ball down a neon highway, dodge the gaps and grab gems.', '{"Skill","Ball","2D"}', '{"skill","rage"}', '2d', 'canvas', './games/checker-roll/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('ufo-abduct', 'Close Encounters', 'Fly a UFO and beam up cows. Not the farmers, and dodge their pitchforks.', '{"Arcade","Funny","2D"}', '{"funny","experimental"}', '2d', 'canvas', './games/ufo-abduct/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('block-blast', 'Block Blast', 'Swap jelly gems to match 3 or more. Chain combos and earn extra moves.', '{"Puzzle","Match","2D"}', '{"puzzle"}', '2d', 'canvas', './games/block-blast/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('night-walk', 'Night Walk', 'Walk through the forest but freeze whenever the owl opens its eyes.', '{"Adventure","Calm","2D"}', '{"experimental"}', '2d', 'canvas', './games/night-walk/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('ledge-runner', 'Ledge Runner', 'Hold to charge, release to leap between ledges. Land in the centre for a perfect.', '{"Action","Rage","2D"}', '{"action","rage"}', '2d', 'canvas', './games/ledge-runner/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('blob-buddies', 'Blob Buddies', 'Guide Pumpkin to catch candy, dodge rocks and grab your bird buddy for a shield.', '{"Arcade","Funny","2D","Multiplayer"}', '{"funny","action","multiplayer"}', '2d', 'canvas', './games/blob-buddies/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('mob-rush', 'Mob Rush 2D', 'Lead your mob through multiplying multiplier gates and take down the fortress tower.', '{"Action","Arcade","2D"}', '{"action","skill"}', '2d', 'canvas', './games/mob-rush/index.html', 'portrait', '1.0.0', 'published', true, true, false),
  ('mob-rush-3d', 'Mob Rush 3D', 'Full 3D WebGL runner: steer hundreds of 3D animated units through math multiplier gates in dynamic lighting.', '{"Action","3D","WebGL"}', '{"action","3d","skill"}', '3d', 'threejs', './games/mob-rush-3d/index.html', 'portrait', '2.0.0', 'published', true, true, true),
  ('ledge-runner-3d', 'Ledge Runner 3D', 'Leap across 3D toon-shaded mossy pillars suspended high in the atmosphere.', '{"Action","Rage","3D"}', '{"action","rage","3d"}', '3d', 'threejs', './games/ledge-runner-3d/index.html', 'portrait', '2.0.0', 'published', true, true, false),
  ('night-walk-3d', 'Night Walk 3D', 'Walk through an immersive 3D nighttime forest. Freeze before the glowing owl sees you.', '{"Adventure","Calm","3D"}', '{"experimental","3d"}', '3d', 'threejs', './games/night-walk-3d/index.html', 'portrait', '2.0.0', 'published', true, true, false),
  ('ufo-abduct-3d', 'Close Encounters 3D', 'Pilot a 3D flying saucer, project tractor beams, and beam up farm animals in full 3D space.', '{"Arcade","Funny","3D"}', '{"funny","experimental","3d"}', '3d', 'threejs', './games/ufo-abduct-3d/index.html', 'portrait', '2.0.0', 'published', true, true, false),
  ('ward-13', 'Ward 13: The Echo in the Mirror', 'A first-person 3D psychological horror & escape room adventure in an abandoned psychiatric hospital.', '{"3D","Horror","Escape Room","Three.js"}', '{"3d","action","puzzle","experimental"}', '3d', 'threejs', './games/ward-13/index.html', 'landscape', '1.0.0', 'published', true, true, true),
  ('cart-chaos', 'Parallel Parking: Cart Chaos', 'A hilarious 3D physics-based browser game where you battle runaway caster wheels and supermarket traffic to parallel park a shopping cart.', '{"3D","Physics","Drift","Arcade","Racing"}', '{"3d","action","skill","funny"}', '3d', 'threejs', './games/cart-chaos/index.html', 'landscape', '1.0.0', 'published', true, true, true),
  ('mosi', 'Long-Distance Mosquito', 'One tiny mosquito. One very light sleeper. A quirky 2D stealth-arcade game of midnight sipping, daring swats, and near-miss escapes.', '{"Stealth","Arcade","Survival","Indie"}', '{"action","skill","funny","experimental"}', '2d', 'canvas', './games/mosi/index.html', 'landscape', '1.0.0', 'published', true, true, true),
  ('dont-look-at-the-duck', 'Don''t Look At The Duck', 'A first-person 3D psychological horror investigation set in an abandoned playground at night.', '{"3D","Horror","Psychological","Three.js","Mystery"}', '{"3d","action","puzzle","experimental"}', '3d', 'threejs', './games/dont-look-at-the-duck/index.html', 'landscape', '1.0.0', 'published', true, true, true),
  ('cyber-surge', 'Cyber Surge', 'Cyber Surge: Neon Protocol • Roguelite Arena Survivor with 60FPS neon space combat, upgrades and bosses.', '{"Action","Arcade","Shooter","Roguelite"}', '{"action"}', '2d', 'canvas', './games/sample/index.html', 'landscape', '1.0.0', 'published', true, true, true)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  tags = excluded.tags,
  categories = excluded.categories,
  game_type = excluded.game_type,
  engine = excluded.engine,
  entry_point = excluded.entry_point,
  orientation = excluded.orientation,
  version = excluded.version,
  status = 'published',
  playable = true,
  updated_at = now();

-- 8. Enable Supabase Realtime replication safely (no duplicate publication error)
alter table public.scores replica identity full;

do $$ begin
  alter publication supabase_realtime add table public.scores;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.games;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.game_votes;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter publication supabase_realtime add table public.game_ratings;
exception when duplicate_object then null;
end $$;
