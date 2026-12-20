begin;

create table if not exists public.rental_reviews (
  id uuid primary key default gen_random_uuid(),
  rental_request_id uuid not null references public.rental_requests(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  reviewee_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  constraint rental_reviews_one_per_participant unique (rental_request_id, reviewer_id),
  constraint rental_reviews_no_self_rating check (reviewer_id <> reviewee_id)
);

create index if not exists rental_reviews_reviewee_created_idx
  on public.rental_reviews (reviewee_id, created_at desc);

alter table public.rental_reviews enable row level security;
revoke all on public.rental_reviews from public, anon, authenticated;
grant select on public.rental_reviews to authenticated;

drop policy if exists rental_reviews_authenticated_read on public.rental_reviews;
create policy rental_reviews_authenticated_read
  on public.rental_reviews for select to authenticated using (true);

create or replace function public.submit_rental_review(p_request_id uuid, p_rating integer)
returns public.rental_reviews
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_request public.rental_requests%rowtype;
  v_reviewee uuid;
  v_review public.rental_reviews%rowtype;
begin
  if v_user_id is null then
    raise exception 'Sign in to leave a rating.' using errcode = '42501';
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Choose a rating from 1 to 5 stars.' using errcode = '22023';
  end if;

  select * into v_request
  from public.rental_requests rr
  where rr.id = p_request_id and rr.status = 'accepted'
    and rr.return_on <= current_date
    and (rr.renter_id = v_user_id or rr.owner_id = v_user_id);
  if not found then
    raise exception 'Ratings are available to the rental participants after the agreed return date.' using errcode = '42501';
  end if;

  v_reviewee := case when v_user_id = v_request.renter_id then v_request.owner_id else v_request.renter_id end;
  insert into public.rental_reviews (rental_request_id, reviewer_id, reviewee_id, rating)
  values (v_request.id, v_user_id, v_reviewee, p_rating)
  returning * into v_review;
  return v_review;
exception
  when unique_violation then
    raise exception 'You have already rated this rental.' using errcode = '23505';
end;
$$;

revoke all on function public.submit_rental_review(uuid, integer) from public, anon;
grant execute on function public.submit_rental_review(uuid, integer) to authenticated;

commit;
