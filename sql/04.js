const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "create policy \"listings read all\" on public.listings for select to anon using (true);\ncreate policy \"listings insert all\" on public.listings for insert to anon with check (true);\ncreate policy \"listings update all\" on public.listings for update to anon using (true) with check (true);\ncreate policy \"listings delete all\" on public.listings for delete to anon using (true);\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);