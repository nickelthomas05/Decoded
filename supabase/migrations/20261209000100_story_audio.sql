-- Narrated audio for each story, made on the briefing PC with an open-source voice and stored in a public bucket.
alter table public.stories
  add column audio_url text,
  add column audio_seconds real;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('story-audio', 'story-audio', true, 10485760, array['audio/mpeg'])
on conflict (id) do nothing;

-- Browsers may read the new columns (stories keep their row-level rules, so the archive stays Plus-only).
grant select (audio_url, audio_seconds) on public.stories to anon, authenticated;
