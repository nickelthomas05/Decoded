-- Daily quiz answers, locked in one at a time so readers see right/wrong instantly
-- but can't change an answer after seeing the result. Written only by the server.
create table public.quiz_responses (
  user_id uuid not null references auth.users (id) on delete cascade,
  question_id uuid not null references public.quiz_questions (id) on delete cascade,
  feed_date date not null,
  chosen smallint not null check (chosen between 0 and 3),
  correct boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);
create index quiz_responses_day_idx on public.quiz_responses (user_id, feed_date);

alter table public.quiz_responses enable row level security;
create policy "read own quiz responses" on public.quiz_responses for select to authenticated using ((select auth.uid()) = user_id);
