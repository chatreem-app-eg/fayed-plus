create policy "listings read all" on public.listings for select to anon using (true);
create policy "listings insert all" on public.listings for insert to anon with check (true);
create policy "listings update all" on public.listings for update to anon using (true) with check (true);
create policy "listings delete all" on public.listings for delete to anon using (true);
