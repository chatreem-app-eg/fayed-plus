const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "create policy \"photos read all\" on storage.objects for select to anon using (bucket_id = 'photos');\ncreate policy \"photos insert all\" on storage.objects for insert to anon with check (bucket_id = 'photos');\ncreate policy \"photos update all\" on storage.objects for update to anon using (bucket_id = 'photos') with check (bucket_id = 'photos');\ncreate policy \"photos delete all\" on storage.objects for delete to anon using (bucket_id = 'photos');\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);