create policy "photos read all" on storage.objects for select to anon using (bucket_id = 'photos');
create policy "photos insert all" on storage.objects for insert to anon with check (bucket_id = 'photos');
create policy "photos update all" on storage.objects for update to anon using (bucket_id = 'photos') with check (bucket_id = 'photos');
create policy "photos delete all" on storage.objects for delete to anon using (bucket_id = 'photos');
