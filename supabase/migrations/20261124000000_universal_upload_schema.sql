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
