-- ============================================================================
-- FLoD Web Platform — Supabase PostgreSQL Schema, Triggers, Storage & RLS
-- ============================================================================
-- Run this entire script in Supabase Dashboard > SQL Editor -> Click "Run".
-- Idempotent: safe to re-run without dropping existing user data.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Common updated_at trigger function (with immutable search_path)
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Profiles table (Section 5.1)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(btrim(username)) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically provision a public.profiles row upon Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  initial_username text;
begin
  initial_username := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(btrim(split_part(coalesce(new.email, ''), '@', 1)), ''),
    'creator_' || substr(new.id::text, 1, 8)
  );

  insert into public.profiles (id, username, bio, avatar_url)
  values (
    new.id,
    btrim(left(initial_username, 40)),
    '',
    null
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Posts table (Section 5.2 — Community posts & My Library designs)
-- ----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null constraint posts_user_id_fkey references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  image_path text not null check (
    char_length(btrim(image_path)) between 1 and 500
    and position('..' in image_path) = 0
  ),
  tags text[] not null default '{}' check (coalesce(array_length(tags, 1), 0) <= 10),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_user_id on public.posts(user_id);
create index if not exists idx_posts_created_at on public.posts(created_at desc);
create index if not exists idx_posts_public_created_at on public.posts(is_public, created_at desc);

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Likes table (Section 5.3 — Unique per post_id + user_id)
-- ----------------------------------------------------------------------------
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null constraint likes_post_id_fkey references public.posts(id) on delete cascade,
  user_id uuid not null constraint likes_user_id_fkey references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint likes_post_user_unique unique (post_id, user_id)
);

create index if not exists idx_likes_post_id on public.likes(post_id);
create index if not exists idx_likes_user_id on public.likes(user_id);

-- ----------------------------------------------------------------------------
-- 5. Comments table (Section 5.4 — Blocks empty/whitespace comments)
-- ----------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null constraint comments_post_id_fkey references public.posts(id) on delete cascade,
  user_id uuid not null constraint comments_user_id_fkey references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_comments_post_id on public.comments(post_id, created_at asc);
create index if not exists idx_comments_user_id on public.comments(user_id);

drop trigger if exists trg_comments_updated_at on public.comments;
create trigger trg_comments_updated_at
  before update on public.comments
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Table Privileges & Row Level Security (RLS — Section 6.1)
-- Explicit GRANTs required alongside RLS policies for PostgREST anon/authenticated roles.
-- Uses (select auth.uid()) for optimal PostgreSQL statement-level plan caching.
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.posts, public.likes, public.comments to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.likes to authenticated;
grant insert, delete on public.comments to authenticated;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;

-- [profiles] Public profile read; only the owner may insert or update their own row.
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public"
  on public.profiles
  for select
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_delete_own" on public.profiles;

-- [posts] Public posts readable by all; private library designs readable only by owner.
-- Insert/Update/Delete restricted strictly to owner, and image_path must belong to owner's folder.
drop policy if exists "posts_select_public_or_own" on public.posts;
create policy "posts_select_public_or_own"
  on public.posts
  for select
  using (is_public = true or (select auth.uid()) = user_id);

drop policy if exists "posts_insert_authenticated_own" on public.posts;
create policy "posts_insert_authenticated_own"
  on public.posts
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and split_part(image_path, '/', 1) = (select auth.uid())::text
  );

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own"
  on public.posts
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and split_part(image_path, '/', 1) = (select auth.uid())::text
  );

drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own"
  on public.posts
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- [likes] Readable on visible posts; authenticated users can only create/delete their own likes.
drop policy if exists "likes_select_visible_posts" on public.likes;
create policy "likes_select_visible_posts"
  on public.likes
  for select
  using (
    exists (
      select 1 from public.posts p
      where p.id = likes.post_id
        and (p.is_public = true or p.user_id = (select auth.uid()))
    )
  );

drop policy if exists "likes_insert_own" on public.likes;
create policy "likes_insert_own"
  on public.likes
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.posts p
      where p.id = likes.post_id
        and (p.is_public = true or p.user_id = (select auth.uid()))
    )
  );

drop policy if exists "likes_delete_own" on public.likes;
create policy "likes_delete_own"
  on public.likes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- [comments] Readable on visible posts; authenticated users create own non-empty comments; only author can delete.
drop policy if exists "comments_select_visible_posts" on public.comments;
create policy "comments_select_visible_posts"
  on public.comments
  for select
  using (
    exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and (p.is_public = true or p.user_id = (select auth.uid()))
    )
  );

drop policy if exists "comments_insert_own" on public.comments;
create policy "comments_insert_own"
  on public.comments
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and char_length(btrim(content)) > 0
    and exists (
      select 1 from public.posts p
      where p.id = comments.post_id
        and (p.is_public = true or p.user_id = (select auth.uid()))
    )
  );

drop policy if exists "comments_update_own" on public.comments;

drop policy if exists "comments_delete_own" on public.comments;
create policy "comments_delete_own"
  on public.comments
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ----------------------------------------------------------------------------
-- 7. Storage Buckets & Policies (Section 5.5 & Section 6.1)
-- Allowed formats: JPG, PNG, WebP (SVG strictly excluded). Max file size: 5MB.
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('designs', 'designs', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access for display images in avatars and designs
drop policy if exists "storage_public_read_avatars_designs" on storage.objects;
create policy "storage_public_read_avatars_designs"
  on storage.objects
  for select
  using (bucket_id in ('avatars', 'designs'));

-- Authenticated users can upload only into their own folder (<uid>/<file>) with safe raster extensions
drop policy if exists "storage_owner_insert_avatars_designs" on storage.objects;
create policy "storage_owner_insert_avatars_designs"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id in ('avatars', 'designs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

-- Authenticated users can update only files inside their own folder
drop policy if exists "storage_owner_update_avatars_designs" on storage.objects;
create policy "storage_owner_update_avatars_designs"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id in ('avatars', 'designs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('avatars', 'designs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

-- Authenticated users can delete only files inside their own folder
drop policy if exists "storage_owner_delete_avatars_designs" on storage.objects;
create policy "storage_owner_delete_avatars_designs"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id in ('avatars', 'designs')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
