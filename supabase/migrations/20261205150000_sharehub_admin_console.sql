begin;

create table if not exists private.sharehub_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table private.sharehub_admins enable row level security;

drop policy if exists sharehub_admins_read_self on private.sharehub_admins;
create policy sharehub_admins_read_self
  on private.sharehub_admins for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on table private.sharehub_admins from anon, authenticated;
grant usage on schema private to authenticated;
grant select on table private.sharehub_admins to authenticated;

create or replace function public.is_sharehub_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from private.sharehub_admins a
    where a.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_sharehub_admin() from public, anon;
grant execute on function public.is_sharehub_admin() to authenticated;

drop policy if exists listings_admin_select on public.listings;
create policy listings_admin_select on public.listings
  for select to authenticated using ((select public.is_sharehub_admin()));
drop policy if exists listings_admin_update on public.listings;
create policy listings_admin_update on public.listings
  for update to authenticated
  using ((select public.is_sharehub_admin()))
  with check ((select public.is_sharehub_admin()));

grant update on public.listings to authenticated;

drop policy if exists categories_admin_insert on public.categories;
create policy categories_admin_insert on public.categories
  for insert to authenticated with check ((select public.is_sharehub_admin()));
drop policy if exists categories_admin_update on public.categories;
create policy categories_admin_update on public.categories
  for update to authenticated
  using ((select public.is_sharehub_admin()))
  with check ((select public.is_sharehub_admin()));
drop policy if exists categories_admin_delete on public.categories;
create policy categories_admin_delete on public.categories
  for delete to authenticated using ((select public.is_sharehub_admin()));
grant insert, update, delete on public.categories to authenticated;

drop policy if exists sharehub_listing_images_admin_read on storage.objects;
create policy sharehub_listing_images_admin_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'listing-images'
    and (select public.is_sharehub_admin())
  );

-- Bootstrap the requested site administrator by Auth identity only.
-- This function never accepts a caller-supplied user id or password.
create or replace function private.sync_sharehub_admin_allowlist()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if lower(coalesce(new.email, '')) = 'thusharks1234@gmail.com' then
    insert into private.sharehub_admins (user_id)
    values (new.id)
    on conflict (user_id) do nothing;
  else
    delete from private.sharehub_admins where user_id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function private.sync_sharehub_admin_allowlist() from public, anon, authenticated;

drop trigger if exists sync_sharehub_admin_allowlist on auth.users;
create trigger sync_sharehub_admin_allowlist
  after insert or update of email on auth.users
  for each row execute function private.sync_sharehub_admin_allowlist();

insert into private.sharehub_admins (user_id)
select id from auth.users where lower(email) = 'thusharks1234@gmail.com'
on conflict (user_id) do nothing;

commit;
