const models = (window.monaco && monaco.editor) ? monaco.editor.getModels() : [];
if (!models.length) { return 'no-monaco-model'; }
const sql = "insert into storage.buckets (id, name, public)\nvalues ('photos', 'photos', true)\non conflict (id) do nothing;\n";
models[0].setValue(sql);
return models[0].getValue().slice(0,80);