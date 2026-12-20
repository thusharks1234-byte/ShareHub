-- Run after applying migrations with a local Supabase stack or an approved test project.
do $$
declare
  expected_categories integer;
begin
  if (select count(*) from information_schema.tables where table_schema = 'public' and table_name in
      ('profiles', 'categories', 'listings', 'listing_images', 'conversations', 'messages')) <> 6 then
    raise exception 'Expected all six ShareHub tables.';
  end if;

  if exists (
    select 1 from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in
      ('profiles', 'categories', 'listings', 'listing_images', 'conversations', 'messages', 'rental_requests')
      and not c.relrowsecurity
  ) then
    raise exception 'RLS must be enabled on every ShareHub table.';
  end if;

  if not exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'rental_requests'
  ) then
    raise exception 'The rental_requests table is missing.';
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'rental_requests'
      and policyname = 'rental_requests_participant_select'
      and cmd = 'SELECT'
  ) then
    raise exception 'Rental request participant-only SELECT policy is missing.';
  end if;

  if has_table_privilege('authenticated', 'public.rental_requests', 'INSERT')
    or has_table_privilege('authenticated', 'public.rental_requests', 'UPDATE')
    or has_table_privilege('authenticated', 'public.rental_requests', 'DELETE') then
    raise exception 'Rental requests must only be written through validated RPCs.';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rental_requests'
  ) then
    raise exception 'Rental requests are missing from Supabase Realtime.';
  end if;

  select count(*) into expected_categories from public.categories;
  if expected_categories <> 8 then
    raise exception 'Expected exactly eight reference categories; found %.', expected_categories;
  end if;
end;
$$;
