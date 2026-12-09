-- Complimentary Plus: accounts that get Plus free (the owner, testers, friends), with no Stripe subscription.
-- Granted and revoked only with the service role (npm run plus:grant / plus:revoke).
create table public.complimentary_plus (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  granted_at timestamptz not null default now(),
  expires_at timestamptz
);
alter table public.complimentary_plus enable row level security;

-- Readers can see their own grant (so the site can show it); nobody but the service role can write.
create policy "read own complimentary plus" on public.complimentary_plus
  for select to authenticated using (user_id = (select auth.uid()));

-- Plus = an active Stripe subscription OR an unexpired complimentary grant.
create or replace function private.is_plus() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = (select auth.uid()) and status in ('active', 'trialing', 'past_due')
  ) or exists (
    select 1 from public.complimentary_plus
    where user_id = (select auth.uid()) and (expires_at is null or expires_at > now())
  );
$$;

revoke all on public.complimentary_plus from anon, authenticated;
grant select on public.complimentary_plus to authenticated;
