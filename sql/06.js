const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "alter publication supabase_realtime add table public.listings;\nalter publication supabase_realtime add table public.messages;\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);