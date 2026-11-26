-- Giro: photo storage. Run once in Supabase → SQL Editor.
-- Public bucket: anyone can view car photos; only the signed-in dealer can write to their own folder ({user id}/...).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-photos', 'car-photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Dealers upload to their own folder"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'car-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Removing files through the API needs read access as well (only to the dealer's own folder; public URLs don't use it).
create policy "Dealers read their own photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'car-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Dealers update their own photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'car-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Dealers delete their own photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'car-photos' and (storage.foldername(name))[1] = auth.uid()::text);
