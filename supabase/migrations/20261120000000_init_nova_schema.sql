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
