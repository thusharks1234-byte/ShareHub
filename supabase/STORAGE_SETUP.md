# ShareHub listing image bucket

The ShareHub application expects a private Supabase Storage bucket named `listing-images`. Keep **Public bucket** turned off. Private bucket downloads are authorized by Storage RLS; the client requests a time-limited signed URL (one hour) for authenticated marketplace and owner pages.

Configure the bucket in Supabase **Storage → Buckets → listing-images → Edit bucket**:

- Bucket ID: `listing-images`
- Public bucket: off (private)
- Maximum file size: 5 MB (`5242880` bytes)
- Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`

The core and authenticated-marketplace migrations define policies on `storage.objects`. Authenticated users may read photos for active listings and their own listings. Upload, replacement, and deletion are restricted to the owner of the associated listing. Do not modify Supabase's internal Storage tables with arbitrary SQL and do not add service-role keys to Vite environment variables.

Use paths in this form: `user-id/listing-id/unique-image-name.webp`. The database limits each listing to five image metadata rows through unique display slots `0`–`4`. The Storage insert policy also requires a matching metadata row, so the client reserves a slot in `listing_images` before uploading and removes that row if the upload fails. For replacement, upload to a new unique path, update the metadata row, then delete the old object.

After configuring the bucket, confirm that public access is off and verify the file size and MIME type restrictions in the Supabase dashboard. The frontend uses `createSignedUrl` rather than `getPublicUrl` for listing photos.
