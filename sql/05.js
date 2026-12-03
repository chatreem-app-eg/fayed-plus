const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "create policy \"messages read all\" on public.messages for select to anon using (true);\ncreate policy \"messages insert all\" on public.messages for insert to anon with check (true);\ncreate policy \"messages update all\" on public.messages for update to anon using (true) with check (true);\ncreate policy \"messages delete all\" on public.messages for delete to anon using (true);\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);