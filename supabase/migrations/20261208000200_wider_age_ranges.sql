-- Decoded now serves every adult, not just young readers. New age ranges; older values stay valid for existing profiles.
alter table public.profiles drop constraint if exists profiles_age_range_check;
alter table public.profiles add constraint profiles_age_range_check
  check (age_range in ('16-18', '19-24', '25-34', '35-49', '50-64', '65+', '13-15', '19-21', '22-24', '25+'));
