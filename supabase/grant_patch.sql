-- ============================================================================
-- FLoD — Non-destructive Table Privilege Grant & Existing User Profile Sync
-- (Contains ZERO DROP / DELETE / TRUNCATE statements)
-- ============================================================================

grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.posts, public.likes, public.comments to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.posts to authenticated;
grant insert, delete on public.likes to authenticated;
grant insert, delete on public.comments to authenticated;

-- Ensure any test users created in Authentication > Users have a matching public.profiles row
insert into public.profiles (id, username, bio, avatar_url)
select
  u.id,
  btrim(left(coalesce(
    nullif(btrim(u.raw_user_meta_data ->> 'username'), ''),
    nullif(btrim(split_part(coalesce(u.email, ''), '@', 1)), ''),
    'creator_' || substr(u.id::text, 1, 8)
  ), 40)),
  '',
  null
from auth.users u
on conflict (id) do nothing;

notify pgrst, 'reload schema';

