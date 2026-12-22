# Deneme yaması (yalnız kendi klasörümdeki yama/): iş emrinin API hücreleri karşılanabilir mi. Ürün kodu değil.
K='/root/destek-ortam/254-hazirlik/dalga1/tablo/yama/'
def ed(f, pairs):
    s=open(K+f,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+f,'w',encoding='utf-8').write(s)
ed('server/lib/dataset.mjs',[
('    if (entry.name) natural.push(NAME_COLUMN);\n    const all = mergeOrder(entry.order, natural);\n    return { all, order: all.filter(name => !entry.hidden?.[name]), name: entry.name ? NAME_COLUMN : "" };',
'''    if (entry.name) natural.push(NAME_COLUMN);
    const all = mergeOrder(entry.order, natural);
    const field = nameField(all, entry);
    return { all, order: all.filter(name => !entry.hidden?.[name]), name: all.includes(field) ? field : "", field };'''),
('  function setOrder(user,','''  // Kaydın adı hangi sütuna yazılır: programın kendi sütunu; Excel'in aynı adlı sütunu; görünen adı "Kayıt Adı" olan sütun; silinmişse "".
  function nameField(all, entry = {}) {
    const want = fold(NAME_COLUMN), alias = parseJson(sget("ui.columns", ""), {}) || {};
    const hit = entry.name ? NAME_COLUMN : all.find(name => fold(name) === want) || all.find(name => fold(alias[name] || "") === want) || NAME_COLUMN;
    return entry.hidden?.[hit] ? "" : hit;
  }
  const nameFieldOf = tab => screenColumns(tab).field;
  function setOrder(user,'''),
('    if ([...(tabColumns().get(tab) || [])].some(name => fold(name) === fold(NAME_COLUMN))) return false; // Excel\'in kendi sütunu','    if (nameFieldOf(tab) !== NAME_COLUMN || (tabColumns().get(tab) || new Set()).has(NAME_COLUMN)) return false;'),
('      const order = addInto([...new Set(base)], incoming);','''      let order = addInto([...new Set(base)], incoming);
      const other = layout[tab]?.name && incoming.find(name => name !== NAME_COLUMN && fold(name) === fold(NAME_COLUMN));
      if (other) { // ad önce yazılmış, dosyada başka yazımla aynı sütun geldi: yazılan adlar ona taşınır
        const keys = new Set(loadRows().rows.filter(row => String(row.tab || row.values.__sheet || "") === tab).map(row => row.caseKey));
        for (const record of store.all("SELECT id, case_key AS k, values_json AS v FROM records WHERE source_name = ?", activeKey())) {
          const values = parseJson(record.v, {});
          if (placeRecord(values, APP_TAB) !== tab) continue;
          keys.add(record.k);
          if (NAME_COLUMN in values) { values[other] = values[NAME_COLUMN]; delete values[NAME_COLUMN]; store.run("UPDATE records SET values_json = ? WHERE id = ?", JSON.stringify(values), record.id); }
        }
        for (const key of keys) store.run("UPDATE OR REPLACE overrides SET field = ? WHERE source_name = ? AND case_key = ? AND field = ?", other, activeKey(), key, NAME_COLUMN);
        delete layout[tab].name;
        order = order.filter(name => name !== NAME_COLUMN);
        touched = true;
      }'''),
('    if (touched) sset(S.columnLayout, JSON.stringify(layout), "system");','''    if (mark) for (const tab of new Set(entries.filter(item => NAME_COLUMN in item.values).map(item => String(item.tab || item.values.__sheet || "")))) {
      if (layout[tab]?.name) continue;
      (layout[tab] ||= { added: [], hidden: {} }).name = { by: "system", at: new Date().toISOString() };
      touched = true;
    }
    if (touched) sset(S.columnLayout, JSON.stringify(layout), "system");'''),
('  function keepOrder(entries, renamed = []) {','  function keepOrder(entries, renamed = [], mark = false) {'),
('      keepOrder(entries);\n      if (staged','      keepOrder(entries, staged.schema?.renamed || [], true);\n      if (staged'),
('      const { __sheet: ignored, ...rest } = values;','''      const { __sheet: ignored, ...raw } = values;
      // EH-2: kayıt çözümlemeye kaynağın sırasıyla ve boş hücreleriyle girer (yöneticinin sırası DEĞİL).
      const base = (naturals.has(tab) ? naturals : naturals.set(tab, naturalOrder(tab, readLayout()[tab] || {}))).get(tab);
      const rest = { ...Object.fromEntries(base.map(name => [name, ""])), ...raw };'''),
('    const extraTabs = new Set();','    const extraTabs = new Set();\n    const naturals = new Map();'),
('unhideColumn, setOrder,','unhideColumn, nameFieldOf, setOrder,'),
])
ed('server/routes/workspace.mjs',[('    const result = dataset.setOrder(user, body);\n    changed(user, "source", {});','    const result = dataset.setOrder(user, body);\n    changed(user, "records", {});')])
ed('server/lib/dataset-bonds.mjs',[('  const columns = columnOrder(sample);\n','  const columns = columnOrder(sample).filter(name => name !== "Kayıt Adı");\n')])
ed('server/routes/workspace.mjs',[
('name: "Kayıt Adı", excel: false });','name: dataset.nameFieldOf(dataset.layoutTab(tab)), excel: false });'),
('columns: known.order.filter(name => name !== known.name)','columns: known.order.filter(name => name !== (dataset.nameFieldOf(dataset.layoutTab(tab)) || "Kayıt Adı"))'),
('    if (clean["Kayıt Adı"]) dataset.ensureName(user, tab);','''    if (clean["Kayıt Adı"]) {
      if (clean["Kayıt Adı"].length > 80) throw new HttpError(400, "Kayıt Adı en çok 80 karakter olabilir.");
      const at = dataset.nameFieldOf(tab) || "Kayıt Adı";
      if (at !== "Kayıt Adı") { clean[at] = clean["Kayıt Adı"]; delete clean["Kayıt Adı"]; } else dataset.ensureName(user, tab);
    }'''),
('    const field = limited(body.field, 200, "Alan adı");','    let field = limited(body.field, 200, "Alan adı");'),
('''    if (field === "Kayıt Adı" && String(value).trim()) {
      const hit = (await dataset.view()).rows.find(row => row.__hofKey === key);
      if (hit) dataset.ensureName(user, String(hit.__hofSheet || hit.__sheet || ""));
    }''','''    if (field === "Kayıt Adı") {
      if (String(value).trim().length > 80) throw new HttpError(400, "Kayıt Adı en çok 80 karakter olabilir.");
      const hit = (await dataset.view()).rows.find(row => row.__hofKey === key), at = String(hit?.__hofSheet || hit?.__sheet || "");
      if (hit) { field = dataset.nameFieldOf(at) || field; if (field === "Kayıt Adı" && String(value).trim()) dataset.ensureName(user, at); }
    }'''),
('      for (const [column, value] of Object.entries(row)) {\n        if (column.startsWith("__") || !column.trim()) continue;','      for (const [column, value] of Object.entries(row.__hofName ? { ...row, "Kayıt Adı": row.__hofName } : row)) {\n        if (column.startsWith("__") || !column.trim()) continue;'),
])
ed('server/routes/insight.mjs',[('columnOrder(view.rows || []))','[...new Set([...columnOrder(view.rows || []), ...Object.values(view.columns || {}).flatMap(item => item.order)])])')])
ed('server/routes/report-center.mjs',[
('        for (const row of rows) for (const key of Object.keys(row)) if (!key.startsWith("__") && !headers.includes(key)) headers.push(key);','        for (const title of tab ? [tab] : Object.keys(view.columns || {})) for (const key of view.columns?.[title]?.order || []) if (!headers.includes(key)) headers.push(key);\n        for (const row of rows) for (const key of Object.keys(row)) if (!key.startsWith("__") && !headers.includes(key)) headers.push(key);'),
('...headers.map(key => String(row[key] ?? ""))','...headers.map(key => String((key === "Kayıt Adı" ? row[key] ?? row.__hofName : row[key]) ?? ""))')])
ed('server/routes/trash.mjs',[
('        title: (row && rowTitle(row.values)) || item.caseKey,','        title: (row && (nameOf(item.datasetKey, item.caseKey, row.values) || rowTitle(row.values))) || item.caseKey,'),
('  const rowOf = (datasetKey, caseKey) => {','  const nameOf = (datasetKey, caseKey, values) => { const patch = store.get("SELECT value FROM overrides WHERE source_name = ? AND case_key = ? AND field = ?", datasetKey, caseKey, "Kayıt Adı"); return String((patch ? patch.value : values["Kayıt Adı"]) || "").trim(); };\n  const rowOf = (datasetKey, caseKey) => {')])
# EH-2'nin ikinci yarısı: sıra tek başına yetmiyor (doluluk sayısı da kişi seçiyor) → kişi seçimi yalnız kaynaktan gelen satırların doluluğuyla.
ed('server/lib/insight/columns.mjs',[
('  inferAcrossColumns(rows, analyses);\n','''  const source = rows.filter(row => !row.__hofRecord);
  if (source.length && source.length < rows.length) for (const item of analyses) {
    if (item.role !== "person" && item.role !== "org") continue;
    const { values, nonEmpty } = sampleValues(source, item.column);
    item.source = { nonEmpty, uniqueness: values.length ? round(new Set(values).size / values.length) : 0 };
  }
  inferAcrossColumns(rows, analyses);
'''),
('(item.header.includes("person") ? 1e9 : 0) + item.stats.uniqueness * 1e6 + filled(item));','(item.header.includes("person") ? 1e9 : 0) + (item.source || item.stats).uniqueness * 1e6 + (item.source || item.stats).nonEmpty);')])
