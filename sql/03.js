const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "alter table public.listings enable row level security;\nalter table public.messages enable row level security;\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);