begin;

-- Admin list and reactivation actions must be able to read listing image
-- metadata for paused listings, even when the admin is not the listing owner.
drop policy if exists listing_images_admin_select on public.listing_images;
create policy listing_images_admin_select
  on public.listing_images for select to authenticated
  using ((select public.is_sharehub_admin()));

commit;
