begin;

-- Rental schedule access is limited to the allowlisted administrator and the
-- existing owner/renter participant policy. No message bodies or auth data are exposed.
drop policy if exists rental_requests_admin_select on public.rental_requests;
create policy rental_requests_admin_select
  on public.rental_requests
  for select
  to authenticated
  using ((select public.is_sharehub_admin()));

commit;
