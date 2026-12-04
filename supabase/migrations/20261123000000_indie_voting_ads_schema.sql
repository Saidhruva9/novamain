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
