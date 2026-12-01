-- Free readers can open the last 7 feed days (the latest day and the 6 before it).
-- Older days stay a Decoded Plus perk, and the Detailed version is still Plus-only (story_detailed()).
drop policy if exists "latest briefing is public, archive is Plus" on public.stories;
create policy "last 7 days are public, older archive is Plus" on public.stories for select to anon, authenticated
  using (feed_date >= private.latest_feed_date() - 6 or private.is_plus());
