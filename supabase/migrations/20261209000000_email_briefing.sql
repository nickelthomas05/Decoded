-- Daily briefing email: opt-in per reader, a private unsubscribe token, and a log so nobody gets the same day twice.
alter table public.profiles
  add column email_briefing boolean not null default false,
  add column email_token uuid not null default gen_random_uuid();
create unique index profiles_email_token_idx on public.profiles (email_token);
grant update (email_briefing) on public.profiles to authenticated;

create table public.email_sends (
  user_id uuid not null references auth.users (id) on delete cascade,
  feed_date date not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, feed_date)
);
-- Only the service role (the send script) touches this table.
alter table public.email_sends enable row level security;
