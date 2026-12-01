-- Move the RLS helper functions out of the API-exposed `public` schema.
-- Policies keep working (they reference the functions by OID), but nobody can call them through /rest/v1/rpc.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

alter function public.is_plus() set schema private;
alter function public.latest_feed_date() set schema private;

-- story_detailed's body names the helper by schema, so recreate it to point at the new location.
create or replace function public.story_detailed(story_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select s.detailed from public.stories s where s.id = story_id and private.is_plus();
$$;
revoke execute on function public.story_detailed(uuid) from public, anon, authenticated;
grant execute on function public.story_detailed(uuid) to authenticated;
