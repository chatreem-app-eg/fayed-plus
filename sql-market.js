const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = `create table if not exists public.market_prices (
  id uuid primary key default gen_random_uuid(),
  fetched_at timestamptz not null default now(),
  query_key text not null,
  label_ar text not null,
  store text not null,
  name text not null,
  price numeric not null,
  old_price numeric,
  url text,
  image text,
  unique (query_key, store)
);
alter table public.market_prices enable row level security;
create policy "market read all" on public.market_prices for select to anon using (true);
create policy "market insert all" on public.market_prices for insert to anon with check (true);
create policy "market update all" on public.market_prices for update to anon using (true) with check (true);
create policy "market delete all" on public.market_prices for delete to anon using (true);`;
models[0].setValue(sql);
return models[0].getValue().slice(0,60);
