-- The marketplace is now available only to signed-in users. Preserve owner access
-- to their own paused and draft listings while requiring authentication for reads.
begin;

drop policy if exists listings_public_or_owner_select on public.listings;
create policy listings_authenticated_or_owner_select
  on public.listings for select to authenticated
  using (status = 'active' or owner_id = (select auth.uid()));

drop policy if exists listing_images_public_or_owner_select on public.listing_images;
create policy listing_images_authenticated_or_owner_select
  on public.listing_images for select to authenticated
  using (exists (
    select 1 from public.listings l
    where l.id = listing_id
      and (l.status = 'active' or l.owner_id = (select auth.uid()))
  ));

-- Storage remains private-policy-ready; the bucket must also be set to private
-- through the supported Supabase Storage management surface.
drop policy if exists sharehub_listing_images_public_read on storage.objects;
create policy sharehub_listing_images_authenticated_read
  on storage.objects for select to authenticated
  using (
    bucket_id = 'listing-images'
    and exists (
      select 1 from public.listing_images li
      join public.listings l on l.id = li.listing_id
      where li.storage_path = name
        and (l.status = 'active' or l.owner_id = (select auth.uid()))
    )
  );

commit;
