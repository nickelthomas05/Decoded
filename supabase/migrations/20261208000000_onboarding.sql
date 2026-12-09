-- Onboarding quiz: age range, money-knowledge level and favourite topics, used to tailor the feed.
alter table public.profiles
  add column age_range text check (age_range in ('13-15', '16-18', '19-21', '22-24', '25+')),
  add column knowledge_level text check (knowledge_level in ('beginner', 'intermediate', 'advanced')),
  add column topics text[] not null default '{}',
  add column onboarded_at timestamptz;

-- Readers may update their own answers (row-level security already limits them to their own row).
grant update (age_range, knowledge_level, topics, onboarded_at) on public.profiles to authenticated;
