create policy "messages read all" on public.messages for select to anon using (true);
create policy "messages insert all" on public.messages for insert to anon with check (true);
create policy "messages update all" on public.messages for update to anon using (true) with check (true);
create policy "messages delete all" on public.messages for delete to anon using (true);
