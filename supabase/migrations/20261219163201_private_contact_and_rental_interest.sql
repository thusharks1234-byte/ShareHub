-- Private seller contact details and owner-controlled renter contact release.
-- Phone numbers are deliberately kept out of the public profiles table.

alter table public.conversations
  add column if not exists contact_request_status text not null default 'pending'
  check (contact_request_status in ('pending', 'accepted', 'declined'));

create table if not exists public.private_contact_details (
  user_id uuid primary key references auth.users (id) on delete cascade,
  phone_number text not null check (
    phone_number ~ '^\+?[0-9]{7,15}$'
  ),
  updated_at timestamptz not null default now()
);

alter table public.private_contact_details enable row level security;
revoke all on public.private_contact_details from public, anon, authenticated;
grant select, insert, update, delete on public.private_contact_details to service_role;

create or replace function public.set_my_phone_number(p_phone_number text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized text := pg_catalog.regexp_replace(pg_catalog.btrim(coalesce(p_phone_number, '')), '[[:space:]().-]', '', 'g');
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to update your phone number.' using errcode = '42501';
  end if;
  if normalized = '' then
    delete from public.private_contact_details where user_id = (select auth.uid());
    return;
  end if;
  if normalized !~ '^\+?[0-9]{7,15}$' then
    raise exception 'Enter a valid phone number with 7 to 15 digits.' using errcode = '22023';
  end if;
  insert into public.private_contact_details(user_id, phone_number, updated_at)
  values ((select auth.uid()), normalized, pg_catalog.now())
  on conflict (user_id) do update
    set phone_number = excluded.phone_number, updated_at = excluded.updated_at;
end;
$$;

create or replace function public.get_my_phone_number()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.phone_number from public.private_contact_details p
  where p.user_id = (select auth.uid());
$$;

create or replace function public.decide_contact_request(p_conversation_id uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to respond to this request.' using errcode = '42501';
  end if;
  if p_decision not in ('accepted', 'declined') then
    raise exception 'Choose accept or decline.' using errcode = '22023';
  end if;
  if p_decision = 'accepted' and not exists (
    select 1 from public.private_contact_details p where p.user_id = (select auth.uid())
  ) then
    raise exception 'Add a valid phone number to your profile before agreeing to share it.' using errcode = 'check_violation';
  end if;
  update public.conversations
    set contact_request_status = p_decision
    where id = p_conversation_id
      and owner_id = (select auth.uid())
      and contact_request_status = 'pending';
  if not found then
    raise exception 'This request is unavailable or has already been answered.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.get_accepted_owner_phone(p_conversation_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  owner_phone text;
begin
  select p.phone_number into owner_phone
    from public.conversations c
    join public.private_contact_details p on p.user_id = c.owner_id
    where c.id = p_conversation_id
      and c.renter_id = (select auth.uid())
      and c.contact_request_status = 'accepted';
  return owner_phone;
end;
$$;

revoke all on function public.set_my_phone_number(text) from public, anon;
revoke all on function public.get_my_phone_number() from public, anon;
revoke all on function public.decide_contact_request(uuid, text) from public, anon;
revoke all on function public.get_accepted_owner_phone(uuid) from public, anon;
grant execute on function public.set_my_phone_number(text) to authenticated;
grant execute on function public.get_my_phone_number() to authenticated;
grant execute on function public.decide_contact_request(uuid, text) to authenticated;
grant execute on function public.get_accepted_owner_phone(uuid) to authenticated;
