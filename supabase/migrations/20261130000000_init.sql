-- Financial News Translator: initial schema.

-- ── Content (written only by the daily pipeline with the service role) ──
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  feed_date date not null,
  source text not null,
  source_url text not null unique,
  original_headline text not null,
  published_at timestamptz not null,
  category text not null,
  importance smallint not null check (importance between 1 and 5),
  headline_plain text not null,
  tldr text not null,
  simple text not null,
  detailed text not null,
  why_it_matters jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index stories_feed_idx on public.stories (feed_date desc, importance desc);

create table public.terms (
  slug text primary key,
  term text not null,
  definition text not null,
  created_at timestamptz not null default now()
);

create table public.story_terms (
  story_id uuid not null references public.stories (id) on delete cascade,
  term_slug text not null references public.terms (slug) on delete cascade,
  primary key (story_id, term_slug)
);
create index story_terms_term_idx on public.story_terms (term_slug);

create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  position smallint not null,
  question text not null,
  options jsonb not null,
  answer_index smallint not null,
  explanation text not null,
  unique (story_id, position)
);

-- ── Per-user data ──
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  reading_level text not null default 'simple' check (reading_level in ('simple', 'detailed')),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  last_quiz_date date,
  stripe_customer_id text unique,
  created_at timestamptz not null default now()
);

create table public.quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  feed_date date not null,
  score integer not null,
  total integer not null,
  answers jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, feed_date)
);

-- ── Row-level security ──
alter table public.stories enable row level security;
alter table public.terms enable row level security;
alter table public.story_terms enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.profiles enable row level security;
alter table public.quiz_attempts enable row level security;

create policy "terms are public" on public.terms for select to anon, authenticated using (true);
create policy "story_terms are public" on public.story_terms for select to anon, authenticated using (true);
create policy "quiz questions are public" on public.quiz_questions for select to anon, authenticated using (true);

-- Answers stay server-side: browsers may read every column except answer_index and explanation.
revoke select on public.quiz_questions from anon, authenticated;
grant select (id, story_id, position, question, options) on public.quiz_questions to anon, authenticated;

create policy "read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "update own profile" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- Streak columns are written only by the server after grading.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, reading_level) on public.profiles to authenticated;

create policy "read own attempts" on public.quiz_attempts for select to authenticated using ((select auth.uid()) = user_id);
create index quiz_attempts_user_idx on public.quiz_attempts (user_id, feed_date desc);

-- Create a profile row for every new account.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Decoded Plus (Stripe) ──
create table public.subscriptions (
  id text primary key,                         -- Stripe subscription id (sub_...)
  user_id uuid not null references public.profiles (id) on delete cascade,
  stripe_customer_id text not null,
  status text not null,                        -- active | trialing | past_due | canceled | ...
  price_id text not null,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);
create index subscriptions_user_id_idx on public.subscriptions (user_id);
alter table public.subscriptions enable row level security;
create policy "read own subscriptions" on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);

-- Stripe webhook events already processed (idempotency + audit trail). Service role only.
create table public.billing_events (
  id text primary key,                         -- Stripe event id (evt_...)
  type text not null,
  subscription_id text,
  payload jsonb,
  created_at timestamptz not null default now()
);
alter table public.billing_events enable row level security;

-- stripe_customer_id is set by the server only (already excluded from the update grant above).

/** True when the signed-in user has a paying Plus subscription (past_due keeps access while Stripe retries). */
create function public.is_plus() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = (select auth.uid()) and status in ('active', 'trialing', 'past_due')
  );
$$;

create function public.latest_feed_date() returns date
language sql stable security definer set search_path = '' as $$
  select max(feed_date) from public.stories;
$$;

-- Everyone reads the latest briefing; only Plus members read the archive.
create policy "latest briefing is public, archive is Plus" on public.stories for select to anon, authenticated
  using (feed_date >= public.latest_feed_date() or public.is_plus());

-- The Detailed version is a Plus perk: browsers can read every column except `detailed`.
revoke select on public.stories from anon, authenticated;
grant select (id, feed_date, source, source_url, original_headline, published_at, category, importance,
  headline_plain, tldr, simple, why_it_matters, created_at) on public.stories to anon, authenticated;

create function public.story_detailed(story_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select s.detailed from public.stories s where s.id = story_id and public.is_plus();
$$;

-- Supabase grants new functions to anon/authenticated by default, so revoke from them explicitly too.
revoke execute on function public.is_plus(), public.latest_feed_date(), public.story_detailed(uuid) from public, anon, authenticated;
grant execute on function public.is_plus(), public.latest_feed_date() to anon, authenticated;
grant execute on function public.story_detailed(uuid) to authenticated;
