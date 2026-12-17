-- Create profile-images through the Supabase Storage management surface with public read,
-- a 5 MB limit, and an image/jpeg, image/png, image/webp MIME allowlist.
begin;

create policy sharehub_profile_images_public_read
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'profile-images');

create policy sharehub_profile_images_owner_insert
  on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy sharehub_profile_images_owner_update
  on storage.objects for update to authenticated
  using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy sharehub_profile_images_owner_delete
  on storage.objects for delete to authenticated
  using (bucket_id = 'profile-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
