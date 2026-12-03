create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb
);

alter table public.listings enable row level security;
alter table public.messages enable row level security;

create policy "listings read all" on public.listings for select to anon using (true);
create policy "listings insert all" on public.listings for insert to anon with check (true);
create policy "listings update all" on public.listings for update to anon using (true) with check (true);
create policy "listings delete all" on public.listings for delete to anon using (true);

create policy "messages read all" on public.messages for select to anon using (true);
create policy "messages insert all" on public.messages for insert to anon with check (true);
create policy "messages update all" on public.messages for update to anon using (true) with check (true);
create policy "messages delete all" on public.messages for delete to anon using (true);

alter publication supabase_realtime add table public.listings;
alter publication supabase_realtime add table public.messages;

insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "photos read all" on storage.objects for select to anon using (bucket_id = 'photos');
create policy "photos insert all" on storage.objects for insert to anon with check (bucket_id = 'photos');
create policy "photos update all" on storage.objects for update to anon using (bucket_id = 'photos') with check (bucket_id = 'photos');
create policy "photos delete all" on storage.objects for delete to anon using (bucket_id = 'photos');
