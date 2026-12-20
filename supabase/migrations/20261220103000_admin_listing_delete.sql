begin;

-- Permit only authenticated ShareHub admins to remove marketplace listings
-- and their listing-images objects. Member ownership policies remain intact.
drop policy if exists listings_admin_delete on public.listings;
create policy listings_admin_delete
  on public.listings
  for delete
  to authenticated
  using ((select public.is_sharehub_admin()));

grant delete on public.listings to authenticated;

drop policy if exists sharehub_listing_images_admin_delete on storage.objects;
create policy sharehub_listing_images_admin_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (select public.is_sharehub_admin())
  );

commit;
