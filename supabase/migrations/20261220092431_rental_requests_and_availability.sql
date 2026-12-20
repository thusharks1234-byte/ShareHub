-- Owner-approved rental requests with server-calculated quotes and safe availability.
-- Requests are not payments, bookings, or deposit collection.

create table if not exists public.rental_requests (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  renter_id uuid not null references public.profiles (id) on delete cascade,
  start_on date not null,
  duration_days smallint not null check (duration_days between 1 and 365),
  return_on date generated always as (start_on + duration_days::integer) stored,
  daily_rate integer not null check (daily_rate between 1 and 5000),
  total_rent integer generated always as (daily_rate * duration_days::integer) stored,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  answered_at timestamptz,
  constraint rental_requests_distinct_participants check (owner_id <> renter_id),
  constraint rental_requests_listing_owner_fkey
    foreign key (listing_id, owner_id)
    references public.listings (id, owner_id) on delete cascade
);

create index if not exists rental_requests_conversation_created_idx
  on public.rental_requests (conversation_id, created_at desc);
create index if not exists rental_requests_listing_dates_idx
  on public.rental_requests (listing_id, start_on, return_on)
  where status = 'accepted';
create unique index if not exists rental_requests_one_pending_per_renter_listing_idx
  on public.rental_requests (listing_id, renter_id)
  where status = 'pending';

alter table public.rental_requests enable row level security;
revoke all on public.rental_requests from public, anon, authenticated;
grant select on public.rental_requests to authenticated;

drop policy if exists rental_requests_participant_select on public.rental_requests;
create policy rental_requests_participant_select
  on public.rental_requests
  for select
  to authenticated
  using ((select auth.uid()) = owner_id or (select auth.uid()) = renter_id);

-- Correct the existing insert check so a client cannot pair an active listing
-- with a different owner when opening a conversation.
drop policy if exists conversations_renter_insert on public.conversations;
create policy conversations_renter_insert
  on public.conversations
  for insert
  to authenticated
  with check (
    renter_id = (select auth.uid())
    and owner_id <> (select auth.uid())
    and exists (
      select 1
      from public.listings l
      where l.id = conversations.listing_id
        and l.owner_id = conversations.owner_id
        and l.status = 'active'
    )
  );

create or replace function public.create_rental_request(
  p_conversation_id uuid,
  p_start_on date,
  p_duration_days integer
)
returns public.rental_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_conversation public.conversations%rowtype;
  v_listing public.listings%rowtype;
  v_request public.rental_requests%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sign in to request this item.' using errcode = '42501';
  end if;
  if p_start_on is null or p_start_on < current_date or p_start_on > current_date + 365 then
    raise exception 'Choose a start date from today through the next 365 days.' using errcode = '22023';
  end if;
  if p_duration_days is null or p_duration_days < 1 or p_duration_days > 365 then
    raise exception 'Rental duration must be between 1 and 365 days.' using errcode = '22023';
  end if;

  select * into v_conversation
  from public.conversations c
  where c.id = p_conversation_id
    and c.renter_id = v_user_id;
  if not found then
    raise exception 'This conversation is unavailable for rental requests.' using errcode = '42501';
  end if;

  select * into v_listing
  from public.listings l
  where l.id = v_conversation.listing_id
    and l.owner_id = v_conversation.owner_id
    and l.status = 'active';
  if not found then
    raise exception 'This item is no longer available for rental requests.' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.rental_requests rr
    where rr.listing_id = v_listing.id
      and rr.status = 'accepted'
      and rr.start_on < (p_start_on + p_duration_days)
      and rr.return_on > p_start_on
  ) then
    raise exception 'These dates overlap an accepted rental. Choose different dates.' using errcode = '23P01';
  end if;

  insert into public.rental_requests (
    conversation_id, listing_id, owner_id, renter_id,
    start_on, duration_days, daily_rate
  ) values (
    v_conversation.id, v_listing.id, v_conversation.owner_id, v_user_id,
    p_start_on, p_duration_days, v_listing.rent_per_day
  ) returning * into v_request;
  return v_request;
exception
  when unique_violation then
    raise exception 'You already have a pending rental request for this item.' using errcode = '23505';
end;
$$;

create or replace function public.decide_rental_request(p_request_id uuid, p_decision text)
returns public.rental_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_request public.rental_requests%rowtype;
  v_listing public.listings%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sign in to respond to this rental request.' using errcode = '42501';
  end if;
  if p_decision not in ('accepted', 'declined') then
    raise exception 'Choose accept or decline.' using errcode = '22023';
  end if;

  select * into v_request
  from public.rental_requests rr
  where rr.id = p_request_id
    and rr.owner_id = v_user_id
    and rr.status = 'pending'
  for update;
  if not found then
    raise exception 'This rental request is unavailable or has already been answered.' using errcode = '42501';
  end if;
  if p_decision = 'declined' then
    update public.rental_requests
      set status = 'declined', updated_at = now(), answered_at = now()
      where id = v_request.id
      returning * into v_request;
    return v_request;
  end if;

  -- Serialize approvals for this listing, then check the latest accepted ranges.
  select * into v_listing
  from public.listings l
  where l.id = v_request.listing_id
    and l.owner_id = v_user_id
    and l.status = 'active'
  for update;
  if not found then
    raise exception 'This item is paused or unavailable and cannot be approved.' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.rental_requests rr
    where rr.listing_id = v_request.listing_id
      and rr.status = 'accepted'
      and rr.id <> v_request.id
      and rr.start_on < v_request.return_on
      and rr.return_on > v_request.start_on
  ) then
    raise exception 'Another rental was approved for overlapping dates. Decline this request or ask the renter to choose new dates.' using errcode = '23P01';
  end if;

  update public.rental_requests
    set status = 'accepted', updated_at = now(), answered_at = now()
    where id = v_request.id
    returning * into v_request;
  return v_request;
end;
$$;

create or replace function public.cancel_rental_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Sign in to cancel this request.' using errcode = '42501';
  end if;
  update public.rental_requests
    set status = 'cancelled', updated_at = now(), answered_at = now()
    where id = p_request_id
      and renter_id = (select auth.uid())
      and status = 'pending';
  if not found then
    raise exception 'Only a pending request you sent can be cancelled.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.get_listing_availability(p_listing_ids uuid[])
returns table (listing_id uuid, start_on date, return_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select rr.listing_id, rr.start_on, rr.return_on
  from public.rental_requests rr
  where rr.status = 'accepted'
    and rr.return_on >= current_date
    and rr.listing_id = any(coalesce(p_listing_ids, array[]::uuid[]))
  order by rr.start_on asc;
$$;

revoke all on function public.create_rental_request(uuid, date, integer) from public, anon;
revoke all on function public.decide_rental_request(uuid, text) from public, anon;
revoke all on function public.cancel_rental_request(uuid) from public, anon;
revoke all on function public.get_listing_availability(uuid[]) from public, anon;
grant execute on function public.create_rental_request(uuid, date, integer) to authenticated;
grant execute on function public.decide_rental_request(uuid, text) to authenticated;
grant execute on function public.cancel_rental_request(uuid) to authenticated;
grant execute on function public.get_listing_availability(uuid[]) to authenticated;

do $$
begin
  if exists (select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'rental_requests'
    ) then
    alter publication supabase_realtime add table public.rental_requests;
  end if;
end;
$$;
