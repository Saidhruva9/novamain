-- ============================================================================
-- NOVA GAMING PORTAL - COMPLETE ALL-IN-ONE DATABASE SETUP
-- Run this entire script in Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- NOVA Gaming Platform - Initial PostgreSQL Database Schema & Security
-- Migration: 20261120000000_init_nova_schema.sql
-- ============================================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- 1. PROFILES TABLE (Linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  avatar_url text,
  role text not null default 'player' check (role in ('player', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS on profiles
alter table public.profiles enable row level security;

-- Profiles RLS Policies:
-- Anyone can view basic profile info (username, avatar, display_name)
create policy "Public profiles are viewable by everyone" 
  on public.profiles for select 
  using (true);

-- Users can update their own display_name and avatar (but NOT their role!)
create policy "Users can update own display profile" 
  on public.profiles for update 
  using (auth.uid() = id)
  with check (
    auth.uid() = id and 
    role = (select role from public.profiles where id = auth.uid())
  );

-- Admins can update any profile (including role elevations)
create policy "Admins can update any profile" 
  on public.profiles for update 
  using (
    exists (
      select 1 from public.profiles 
      where id = auth.uid() and role = 'admin'
    )
  );

-- Trigger to automatically create a profile record when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.raw_user_meta_data->>'role', 'player')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Drop trigger if exists and recreate
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- 2. GAMES REGISTRY TABLE
create table if not exists public.games (
  id text primary key, -- slug (e.g. 'impossible-trophy', 'mob-rush-3d')
  title text not null,
  description text,
  tags text[] not null default '{}',
  categories text[] not null default '{}',
  game_type text not null default '2d' check (game_type in ('2d', '3d')),
  engine text not null default 'canvas',
  entry_point text not null, -- relative path or storage URL
  version text not null default '1.0.0',
  supported_controls text[] not null default '{"keyboard","touch","mouse"}',
  orientation text not null default 'portrait' check (orientation in ('portrait', 'landscape', 'any')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  asset_location text,
  thumbnail_url text,
  emoji text default '🎮',
  bg_gradient text,
  playable boolean not null default true,
  is_new boolean not null default false,
  trending boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable RLS on games
alter table public.games enable row level security;

-- Games RLS Policies:
-- 1. Normal users & public: can ONLY read published games
create policy "Public can view published games only" 
  on public.games for select 
  using (
    status = 'published' or 
    (
      auth.uid() is not null and 
      exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
    )
  );

-- 2. Admins ONLY: can insert new games (Drafts or Published)
create policy "Admins can insert games" 
  on public.games for insert 
  with check (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- 3. Admins ONLY: can update games (including Publish / Unpublish toggles)
create policy "Admins can update games" 
  on public.games for update 
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- 4. Admins ONLY: can delete games
create policy "Admins can delete games" 
  on public.games for delete 
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- 3. USER FAVOURITES TABLE
create table if not exists public.favourites (
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

alter table public.favourites enable row level security;

create policy "Users can view own favourites" 
  on public.favourites for select 
  using (auth.uid() = user_id);

create policy "Users can insert own favourites" 
  on public.favourites for insert 
  with check (auth.uid() = user_id);

create policy "Users can delete own favourites" 
  on public.favourites for delete 
  using (auth.uid() = user_id);


-- 4. GAME PLAY HISTORY TABLE
create table if not exists public.game_plays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  played_at timestamptz not null default now()
);

alter table public.game_plays enable row level security;

create policy "Users can view own play history" 
  on public.game_plays for select 
  using (auth.uid() = user_id);

create policy "Users can record own play history" 
  on public.game_plays for insert 
  with check (auth.uid() = user_id);


-- 5. SCORES & LEADERBOARDS TABLE
create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  score bigint not null check (score >= 0),
  session_token text,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.scores enable row level security;

-- Anyone can view scores for leaderboards
create policy "Scores are public for leaderboards" 
  on public.scores for select 
  using (true);

-- Authenticated users can insert their verified scores
create policy "Authenticated users can submit score" 
  on public.scores for insert 
  with check (auth.uid() = user_id);

-- Leaderboard SQL View (Top scores per game with player profile)
create or replace view public.leaderboards as
select 
  s.id as score_id,
  s.game_id,
  s.score,
  s.verified,
  s.created_at,
  p.id as user_id,
  p.username,
  p.display_name,
  p.avatar_url,
  rank() over (partition by s.game_id order by s.score desc) as rank
from public.scores s
join public.profiles p on s.user_id = p.id;

-- 6. ENABLE SUPABASE REALTIME REPLICATION
-- Broadcasts real-time events to connected clients when scores arrive or games are updated
alter publication supabase_realtime add table public.scores;
alter publication supabase_realtime add table public.games;


-- ============================================================================
-- NOVA Gaming Platform - Phase 10: Indie Hub, Voting, Ratings & Promotions Schema
-- Migration: 20261123000000_indie_voting_ads_schema.sql
-- ============================================================================

-- 1. DEVELOPERS & STUDIOS TABLE
create table if not exists public.developers (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  team_name text,
  avatar_url text,
  bio text not null default '',
  portfolio_url text,
  social_links jsonb default '{}'::jsonb,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.developers enable row level security;

-- Public can view developers
create policy "Developers are viewable by everyone"
  on public.developers for select
  using (true);

-- Authenticated developers can insert/update their studio
create policy "Developers can update own studio"
  on public.developers for update
  using (auth.uid() = user_id);

-- Admins can manage any developer studio
create policy "Admins can manage developers"
  on public.developers for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- 2. EXTEND GAMES TABLE FOR INDIE, MONETIZATION & RANKING STRATEGIES
alter table public.games 
  add column if not exists is_indie boolean not null default false,
  add column if not exists developer_id text references public.developers(id) on delete set null,
  add column if not exists developer_name text,
  add column if not exists is_sponsored boolean not null default false,
  add column if not exists ranking_strategy text not null default 'highest' check (ranking_strategy in ('highest', 'lowest', 'time_asc')),
  add column if not exists score_unit text not null default 'pts',
  add column if not exists vote_count integer not null default 0,
  add column if not exists rating numeric(3, 2) not null default 0.00,
  add column if not exists rating_count integer not null default 0,
  add column if not exists screenshots text[] not null default '{}';


-- 3. GAME VOTES (UPVOTES - 1 VOTE PER USER PER GAME)
create table if not exists public.game_votes (
  id uuid primary key default gen_random_uuid(),
  game_id text not null references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (game_id, user_id)
);

alter table public.game_votes enable row level security;

create policy "Game votes are viewable by everyone"
  on public.game_votes for select
  using (true);

create policy "Authenticated users can cast vote"
  on public.game_votes for insert
  with check (auth.uid() = user_id);

create policy "Users can remove own vote"
  on public.game_votes for delete
  using (auth.uid() = user_id);


-- 4. GAME RATINGS (1 TO 5 STARS)
create table if not exists public.game_ratings (
  id uuid primary key default gen_random_uuid(),
  game_id text not null references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating >= 1 and rating <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, user_id)
);

alter table public.game_ratings enable row level security;

create policy "Game ratings are viewable by everyone"
  on public.game_ratings for select
  using (true);

create policy "Authenticated users can rate"
  on public.game_ratings for insert
  with check (auth.uid() = user_id);

create policy "Users can update own rating"
  on public.game_ratings for update
  using (auth.uid() = user_id);


-- 5. AUTOMATIC VOTE AND RATING AGGREGATION TRIGGERS
create or replace function public.recompute_game_votes()
returns trigger as $$
declare
  target_game_id text;
begin
  target_game_id := coalesce(new.game_id, old.game_id);
  update public.games
  set vote_count = (
    select count(*) from public.game_votes where game_id = target_game_id
  )
  where id = target_game_id;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_vote_changed on public.game_votes;
create trigger on_vote_changed
  after insert or delete on public.game_votes
  for each row execute function public.recompute_game_votes();

create or replace function public.recompute_game_ratings()
returns trigger as $$
declare
  target_game_id text;
begin
  target_game_id := coalesce(new.game_id, old.game_id);
  update public.games
  set 
    rating = coalesce((select round(avg(rating)::numeric, 2) from public.game_ratings where game_id = target_game_id), 0.00),
    rating_count = (select count(*) from public.game_ratings where game_id = target_game_id)
  where id = target_game_id;
  return null;
end;
$$ language plpgsql security definer;

drop trigger if exists on_rating_changed on public.game_ratings;
create trigger on_rating_changed
  after insert or update or delete on public.game_ratings
  for each row execute function public.recompute_game_ratings();


-- 6. INDIE DEVELOPER SUBMISSIONS TABLE
create table if not exists public.indie_submissions (
  id text primary key,
  developer_id text references public.developers(id) on delete set null,
  developer_name text not null,
  developer_email text not null,
  team_name text,
  portfolio_url text,
  title text not null,
  desc text not null,
  detailed_desc text,
  categories text[] not null default '{}',
  game_type text not null default '2d' check (game_type in ('2d', '3d')),
  engine text not null,
  version text not null default '1.0.0',
  supported_controls text[] not null default '{}',
  orientation text not null default 'landscape',
  package_zip_name text,
  package_zip_url text,
  entry_point text not null default 'index.html',
  status text not null default 'submitted' check (status in ('draft', 'submitted', 'under_review', 'approved', 'rejected', 'changes_requested')),
  review_notes text,
  reviewed_by uuid references auth.users(id),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

alter table public.indie_submissions enable row level security;

create policy "Admins have full access to indie submissions"
  on public.indie_submissions for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "Users can view own developer submissions"
  on public.indie_submissions for select
  using (
    developer_email = (select email from auth.users where id = auth.uid()) or
    exists (select 1 from public.developers where id = developer_id and user_id = auth.uid())
  );

create policy "Authenticated developers can submit games"
  on public.indie_submissions for insert
  with check (auth.uid() is not null);


-- 7. PROMOTIONS & ADVERTISEMENT CAMPAIGNS TABLE
create table if not exists public.promotions (
  id text primary key,
  title text not null,
  desc text not null default '',
  image_url text,
  cta_text text not null default 'Learn More',
  target_url text not null,
  placement text not null check (placement in ('top_banner', 'hero_promo', 'mid_banner', 'promo_card', 'indie_sponsor', 'lower_banner', 'sidebar_card')),
  active boolean not null default true,
  badge text default 'SPONSORED',
  priority integer not null default 0,
  click_count integer not null default 0,
  impression_count integer not null default 0,
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.promotions enable row level security;

-- Active campaigns are viewable by everyone
create policy "Active promotions are public"
  on public.promotions for select
  using (
    active = true and
    (start_date is null or start_date <= now()) and
    (end_date is null or end_date >= now())
  );

-- Admins can manage all promotions
create policy "Admins can manage promotions"
  on public.promotions for all
  using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );


-- 8. REALTIME REPLICATION FOR ACTIVE FEATURES
alter publication supabase_realtime add table public.game_votes;
alter publication supabase_realtime add table public.game_ratings;
alter publication supabase_realtime add table public.indie_submissions;
alter publication supabase_realtime add table public.promotions;


-- ============================================================================
-- NOVA Gaming Platform - Universal Game Upload Engine Schema Extension
-- Migration: 20261124000000_universal_upload_schema.sql
-- Supports: ZIP (Godot, Unity WebGL, Phaser), Single HTML5, Embed URLs, Code Playground
-- ============================================================================

-- 1. Extend games table with universal upload attributes
alter table public.games
  add column if not exists upload_method text default 'raw_code' check (upload_method in ('zip', 'html', 'embed_url', 'raw_code')),
  add column if not exists embed_url text,
  add column if not exists code_bundle text,
  add column if not exists bundle_blob_id text;

-- 2. Extend indie_submissions table with universal upload attributes
alter table public.indie_submissions
  add column if not exists upload_method text default 'zip' check (upload_method in ('zip', 'html', 'embed_url', 'raw_code')),
  add column if not exists embed_url text,
  add column if not exists code_bundle text,
  add column if not exists bundle_blob_id text;

-- 3. Storage bucket configuration for game bundles & assets (if using Supabase Storage)
insert into storage.buckets (id, name, public)
values ('game-bundles', 'game-bundles', true)
on conflict (id) do nothing;

create policy "Public game bundle downloads"
  on storage.objects for select
  using (bucket_id = 'game-bundles');

create policy "Authenticated users can upload game bundles"
  on storage.objects for insert
  with check (bucket_id = 'game-bundles' and auth.uid() is not null);


