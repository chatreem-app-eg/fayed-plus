const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "create table if not exists public.listings (\n  id uuid primary key default gen_random_uuid(),\n  created_at timestamptz not null default now(),\n  updated_at timestamptz not null default now(),\n  data jsonb not null default '{}'::jsonb\n);\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);