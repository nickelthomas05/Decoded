-- Terms a reader has shown they know (by getting a quiz question about them right, or marking them).
-- Stories stop highlighting these words for that reader.
create table public.learned_terms (
  user_id uuid not null references auth.users (id) on delete cascade,
  term_slug text not null references public.terms (slug) on delete cascade,
  source text not null default 'quiz' check (source in ('quiz', 'manual')),
  learned_at timestamptz not null default now(),
  primary key (user_id, term_slug)
);

alter table public.learned_terms enable row level security;

create policy "read own learned terms" on public.learned_terms for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own learned terms" on public.learned_terms for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "remove own learned terms" on public.learned_terms for delete to authenticated using ((select auth.uid()) = user_id);
