-- ============================================================================
-- NOVA Gaming Portal - Anonymous Temporary Guest Session System
-- Migration: 20261221000000_anonymous_guest_system.sql
--
-- IMPORTANT:
--   - Does NOT drop existing tables (profiles, games, indie_submissions, etc.)
--     so Administrator authentication and game management stay intact.
--   - Adds guest_sessions, temporary_scores, temporary_leaderboard view,
--     and validated SECURITY DEFINER RPC functions with ON DELETE CASCADE.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. TEMPORARY GUEST SESSIONS
create table if not exists public.guest_sessions (
  id uuid primary key default gen_random_uuid(),
  session_token_hash text unique not null,
  public_display_id text unique not null,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '12 hours'),
  is_active boolean not null default true
);

create index if not exists idx_guest_sessions_expires_at on public.guest_sessions (expires_at);
create index if not exists idx_guest_sessions_last_activity on public.guest_sessions (last_activity_at);
create index if not exists idx_guest_sessions_active on public.guest_sessions (is_active) where is_active = true;

alter table public.guest_sessions enable row level security;

-- Public cannot read internal token hashes or directly mutate sessions.
drop policy if exists "No direct guest_sessions access" on public.guest_sessions;
create policy "Admins can view active guest sessions"
  on public.guest_sessions for select
  using ((select public.is_admin()));

-- 2. TEMPORARY SCORES (strictly linked to guest_sessions via ON DELETE CASCADE)
create table if not exists public.temporary_scores (
  id uuid primary key default gen_random_uuid(),
  guest_session_id uuid not null references public.guest_sessions(id) on delete cascade,
  game_id text not null,
  score bigint not null check (score > 0 and score <= 100000000),
  session_duration_sec integer not null default 0 check (session_duration_sec >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (guest_session_id, game_id)
);

create index if not exists idx_temp_scores_game_score on public.temporary_scores (game_id, score desc);
create index if not exists idx_temp_scores_session on public.temporary_scores (guest_session_id);

alter table public.temporary_scores enable row level security;

-- Read allowed for live leaderboard; direct INSERT/UPDATE/DELETE blocked (must use RPC).
drop policy if exists "Active temporary scores are readable" on public.temporary_scores;
create policy "Active temporary scores are readable"
  on public.temporary_scores for select
  using (
    exists (
      select 1 from public.guest_sessions gs
      where gs.id = guest_session_id
        and gs.is_active = true
        and gs.expires_at > now()
        and gs.last_activity_at > (now() - interval '30 minutes')
    )
  );

drop policy if exists "Admins can delete suspicious temporary scores" on public.temporary_scores;
create policy "Admins can delete suspicious temporary scores"
  on public.temporary_scores for delete
  using ((select public.is_admin()));

-- 3. TEMPORARY LEADERBOARD VIEW (ONLY active, non-expired sessions)
drop view if exists public.temporary_leaderboard cascade;
create view public.temporary_leaderboard as
select
  ts.id as score_id,
  ts.guest_session_id,
  gs.public_display_id,
  ts.game_id,
  ts.score,
  ts.session_duration_sec,
  ts.updated_at as created_at,
  rank() over (partition by ts.game_id order by ts.score desc, ts.updated_at asc) as rank
from public.temporary_scores ts
join public.guest_sessions gs on gs.id = ts.guest_session_id
where gs.is_active = true
  and gs.expires_at > now()
  and gs.last_activity_at > (now() - interval '30 minutes');

grant select on public.temporary_leaderboard to anon, authenticated;

-- 4. CLEANUP FUNCTION (deletes expired/inactive sessions -> cascades to temporary_scores)
create or replace function public.cleanup_expired_guest_sessions(p_inactivity_minutes integer default 30)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  delete from public.guest_sessions
  where is_active = false
     or expires_at <= now()
     or last_activity_at <= (now() - make_interval(mins => greatest(1, p_inactivity_minutes)));
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- 5. CREATE GUEST SESSION RPC
create or replace function public.create_guest_session(
  p_token_hash text,
  p_public_display_id text,
  p_ttl_hours integer default 12
)
returns table (
  id uuid,
  public_display_id text,
  created_at timestamptz,
  last_activity_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_token_hash is null or length(p_token_hash) < 32 then
    raise exception 'Invalid session token hash';
  end if;
  if p_public_display_id is null or p_public_display_id !~ '^NOVA-PLAYER-[A-Z0-9]{4,8}$' then
    raise exception 'Invalid guest display id format';
  end if;

  -- Opportunistic cleanup of expired sessions
  perform public.cleanup_expired_guest_sessions(30);

  return query
  insert into public.guest_sessions (
    session_token_hash,
    public_display_id,
    created_at,
    last_activity_at,
    expires_at,
    is_active
  )
  values (
    p_token_hash,
    p_public_display_id,
    now(),
    now(),
    now() + make_interval(hours => least(24, greatest(1, p_ttl_hours))),
    true
  )
  returning
    guest_sessions.id,
    guest_sessions.public_display_id,
    guest_sessions.created_at,
    guest_sessions.last_activity_at,
    guest_sessions.expires_at;
end;
$$;

-- 6. HEARTBEAT RPC
create or replace function public.heartbeat_guest_session(
  p_token_hash text,
  p_inactivity_minutes integer default 30
)
returns table (
  id uuid,
  public_display_id text,
  last_activity_at timestamptz,
  expires_at timestamptz,
  is_active boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.cleanup_expired_guest_sessions(p_inactivity_minutes);

  return query
  update public.guest_sessions gs
  set last_activity_at = now()
  where gs.session_token_hash = p_token_hash
    and gs.is_active = true
    and gs.expires_at > now()
    and gs.last_activity_at > (now() - make_interval(mins => greatest(1, p_inactivity_minutes)))
  returning gs.id, gs.public_display_id, gs.last_activity_at, gs.expires_at, gs.is_active;
end;
$$;

-- 7. VALIDATED SCORE SUBMISSION RPC
create or replace function public.submit_guest_score(
  p_token_hash text,
  p_game_id text,
  p_score bigint,
  p_duration_sec integer default 0
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
  v_clean_game text;
  v_clean_score bigint;
begin
  if p_token_hash is null or length(p_token_hash) < 32 then
    return false;
  end if;

  v_clean_game := lower(trim(coalesce(p_game_id, '')));
  if v_clean_game in ('sample', 'cybersurge') then
    v_clean_game := 'cyber-surge';
  end if;
  if v_clean_game = '' or length(v_clean_game) > 80 then
    return false;
  end if;

  v_clean_score := floor(coalesce(p_score, 0));
  if v_clean_score <= 0 or v_clean_score > 100000000 then
    return false;
  end if;

  select gs.id into v_session_id
  from public.guest_sessions gs
  where gs.session_token_hash = p_token_hash
    and gs.is_active = true
    and gs.expires_at > now()
    and gs.last_activity_at > (now() - interval '30 minutes')
  limit 1;

  if v_session_id is null then
    return false;
  end if;

  update public.guest_sessions
  set last_activity_at = now()
  where id = v_session_id;

  insert into public.temporary_scores (guest_session_id, game_id, score, session_duration_sec, updated_at)
  values (v_session_id, v_clean_game, v_clean_score, greatest(0, coalesce(p_duration_sec, 0)), now())
  on conflict (guest_session_id, game_id)
  do update set
    score = greatest(public.temporary_scores.score, excluded.score),
    session_duration_sec = case
      when excluded.score >= public.temporary_scores.score then excluded.session_duration_sec
      else public.temporary_scores.session_duration_sec
    end,
    updated_at = now();

  return true;
end;
$$;

-- 8. END SESSION RPC (complete cascade deletion of session + all scores)
create or replace function public.end_guest_session(p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  if p_token_hash is null or length(p_token_hash) < 32 then
    return false;
  end if;
  delete from public.guest_sessions
  where session_token_hash = p_token_hash;
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

grant execute on function public.create_guest_session(text, text, integer) to anon, authenticated;
grant execute on function public.heartbeat_guest_session(text, integer) to anon, authenticated;
grant execute on function public.submit_guest_score(text, text, bigint, integer) to anon, authenticated;
grant execute on function public.end_guest_session(text) to anon, authenticated;
grant execute on function public.cleanup_expired_guest_sessions(integer) to anon, authenticated;

-- 9. ENABLE REALTIME REPLICATION
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'temporary_scores'
  ) then
    alter publication supabase_realtime add table public.temporary_scores;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'guest_sessions'
  ) then
    alter publication supabase_realtime add table public.guest_sessions;
  end if;
end $$;

-- 10. OPTIONAL PG_CRON SCHEDULE (uncomment in Supabase SQL Editor if pg_cron is enabled)
-- select cron.schedule(
--   'nova-cleanup-expired-guests',
--   '*/5 * * * *',
--   $$select public.cleanup_expired_guest_sessions(30);$$
-- );

-- ============================================================================
-- PHASE 2 EXTENSION: Current Game Tracking, Platform Settings & Admin Audit
-- ============================================================================

alter table public.guest_sessions
  add column if not exists current_game_id text;

-- Update heartbeat RPC to optionally track current_game_id
create or replace function public.heartbeat_guest_session(
  p_token_hash text,
  p_inactivity_minutes integer default 30,
  p_current_game_id text default null
)
returns table (
  id uuid,
  public_display_id text,
  current_game_id text,
  last_activity_at timestamptz,
  expires_at timestamptz,
  is_active boolean
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.cleanup_expired_guest_sessions(p_inactivity_minutes);

  return query
  update public.guest_sessions gs
  set last_activity_at = now(),
      current_game_id = case
        when p_current_game_id is null then gs.current_game_id
        when p_current_game_id = '' then null
        else lower(trim(p_current_game_id))
      end
  where gs.session_token_hash = p_token_hash
    and gs.is_active = true
    and gs.expires_at > now()
    and gs.last_activity_at > (now() - make_interval(mins => greatest(1, p_inactivity_minutes)))
  returning gs.id, gs.public_display_id, gs.current_game_id, gs.last_activity_at, gs.expires_at, gs.is_active;
end;
$$;

grant execute on function public.heartbeat_guest_session(text, integer, text) to anon, authenticated;

-- 11. PLATFORM SETTINGS (single-row config enforced by backend)
create table if not exists public.platform_settings (
  id integer primary key default 1 check (id = 1),
  inactivity_minutes integer not null default 30 check (inactivity_minutes between 1 and 240),
  max_session_hours integer not null default 12 check (max_session_hours between 1 and 48),
  heartbeat_seconds integer not null default 60 check (heartbeat_seconds between 15 and 300),
  leaderboard_refresh_seconds integer not null default 15 check (leaderboard_refresh_seconds between 5 and 120),
  max_scores_per_minute integer not null default 30 check (max_scores_per_minute between 5 and 240),
  auto_cleanup_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id) values (1) on conflict (id) do nothing;

alter table public.platform_settings enable row level security;

drop policy if exists "Platform settings readable by all" on public.platform_settings;
create policy "Platform settings readable by all"
  on public.platform_settings for select
  using (true);

drop policy if exists "Admins update platform settings" on public.platform_settings;
create policy "Admins update platform settings"
  on public.platform_settings for all
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- 12. ADMIN SECURITY AUDIT LOG (never stores deleted player scores or deleted player IDs)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Admins read audit logs" on public.admin_audit_logs;
create policy "Admins read audit logs"
  on public.admin_audit_logs for select
  using ((select public.is_admin()));

drop policy if exists "Admins insert audit logs" on public.admin_audit_logs;
create policy "Admins insert audit logs"
  on public.admin_audit_logs for insert
  with check ((select public.is_admin()));

-- 13. ADMIN MODERATION RPCS (cascade-deletes without archiving deleted player info)
create or replace function public.admin_terminate_guest_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  if not (select public.is_admin()) then
    raise exception 'Unauthorized: Administrator role required';
  end if;

  delete from public.guest_sessions where id = p_session_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    insert into public.admin_audit_logs (admin_user_id, action, summary)
    values (auth.uid(), 'session_terminate', 'Terminated an active guest session and removed associated temporary scores.');
  end if;

  return v_deleted > 0;
end;
$$;

create or replace function public.admin_delete_temp_score(p_score_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer := 0;
begin
  if not (select public.is_admin()) then
    raise exception 'Unauthorized: Administrator role required';
  end if;

  delete from public.temporary_scores where id = p_score_id;
  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    insert into public.admin_audit_logs (admin_user_id, action, summary)
    values (auth.uid(), 'score_moderate', 'Removed an invalid or suspicious temporary leaderboard score.');
  end if;

  return v_deleted > 0;
end;
$$;

grant execute on function public.admin_terminate_guest_session(uuid) to authenticated;
grant execute on function public.admin_delete_temp_score(uuid) to authenticated;
