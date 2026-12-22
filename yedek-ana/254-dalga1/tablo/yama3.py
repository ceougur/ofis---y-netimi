# Deneme istemcisi (yalnız kendi klasörümdeki yama/): ekran kabul betiğinin seçicileri ve beklenenleri karşılanabilir mi. Ürün kodu değil.
K='/root/destek-ortam/254-hazirlik/dalga1/tablo/yama/client/assets/'
def ed(f, pairs):
    s=open(K+f,encoding='utf-8').read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(K+f,'w',encoding='utf-8').write(s)
ed('hof-core.js',[('choices: data.choices && typeof data.choices === "object" ? data.choices : {}, at: Date.now() };','choices: data.choices && typeof data.choices === "object" ? data.choices : {}, columns: data.columns || {}, at: Date.now() };')])
ed('hof-workspace.js',[
('    const matches = String(text || "").match(/','''    const abroad = [];
    const rest = String(text || "").replace(/(?<![\\d.,:])(?:\\+|00)(?=[1-9])(?:[ ().-]{0,2}\\d){7,}/g, (part, at) => {
      const digits = part.replace(/\\D/g, "").replace(/^00/, "");
      if (digits.startsWith("90")) return part;
      if (digits.length >= 8 && digits.length <= 15) abroad.push({ at, number: digits });
      return " ".repeat(part.length);
    });
    const matches = [...rest.matchAll(/'''),
('[\\s().-]*\\d{2}/g) || [];','[\\s().-]*\\d{2}/g)];'),
('''    return [...new Set(matches.map(value => {
      const digits = value.replace(/\\D/g, "");
      return digits.startsWith("90") ? digits : digits.startsWith("0") ? `9${digits}` : `90${digits}`;
    }).filter(value => value.length === 12))];''','''    const home = matches.map(match => {
      const digits = match[0].replace(/\\D/g, "");
      return { at: match.index, number: digits.startsWith("90") ? digits : digits.startsWith("0") ? `9${digits}` : `90${digits}` };
    }).filter(item => item.number.length === 12);
    return [...new Set([...abroad, ...home].sort((a, b) => a.at - b.at).map(item => item.number))];'''),
('      const pretty = number => `0','      const pretty = number => !number.startsWith("90") ? `+${number}` : `0'),
('target?.person || selected.title || "";','target?.person || selected.plainTitle || selected.title || "";'),
])
ed('hof-core.js',[('    return { key, title, panel };','    return { key, title, plainTitle: panel.dataset.hofPlainTitle || title, panel };')])
ed('hof-plans.js',[
('    const all = Object.keys(row).filter(key => !key.startsWith("__"));\n    const primary = primaryColumns();','    const all = Object.keys(row).filter(key => !key.startsWith("__") && key !== "Kayıt Adı");\n    const primary = primaryColumns();'),
('  const recordLabel = row => {','  const recordLabel = row => { const name = String(row["Kayıt Adı"] ?? "").trim(); const plain = plainLabel(row); return name && name !== plain ? [name, plain].filter(Boolean).join(" · ") : plain; };\n  const plainLabel = row => {'),
('Object.entries(row).filter(([key, value]) => !key.startsWith("__") && String(value ?? "").trim()).slice(0, 2)','Object.entries(row).filter(([key, value]) => !key.startsWith("__") && key !== "Kayıt Adı" && String(value ?? "").trim()).slice(0, 2)'),
('name.value = personOf(row) || recordLabel(row);','name.value = personOf(row) || plainLabel(row);')])
ed('hof-insight.js',[
('    const own = (HOF.data?.rows || []).find(item => item.__hofKey === key)?.__hofName;\n    const name = own || titleCache.name;','''    const nameColumn = HOF.data?.columns?.[tab]?.name || "";
    const ownRow = nameColumn ? (HOF.data?.rows || []).find(item => item.__hofKey === key && (!tab || item.__sheet === tab)) : null;
    const own = String(ownRow?.[nameColumn] ?? "").trim();
    panel.dataset.hofPlainTitle = titleCache.name || HOF.labels.original(title);
    const name = own && own.length <= 80 ? own : titleCache.name;
    let pen = panel.querySelector(".hof-name-edit");
    if (!pen && HOF.can("records.edit") && !key.startsWith("serbest:")) {
      pen = HOF.el("button", { type: "button", class: "hof-name-edit", title: "Kayıt Adını Değiştir", "aria-label": "Kayıt Adını Değiştir" }, "✎");
      pen.addEventListener("click", () => {
        const now = HOF.selectedCase(), column = HOF.data?.columns?.[(HOF.activeTab && HOF.activeTab()) || ""]?.name || "", row = (HOF.data?.rows || []).find(item => item.__hofKey === now.key);
        HOF.formModal({ title: "Kayıt Adını Değiştir", eyebrow: now.title, fields: [{ name: "recordName", label: "Kayıt Adı", value: column ? row?.[column] || "" : "", maxlength: 80, autofocus: true, help: "Boş bırakırsanız program adı kendisi seçer." }], submitLabel: "Kaydet",
          onSubmit: async data => { await HOF.api("/api/workspace/overrides", { method: "POST", body: { sourceName: HOF.sourceName(), caseKey: now.key, field: "Kayıt Adı", value: data.recordName.trim() } }); HOF.toast("Kayıt adı kaydedildi.", { type: "success" }); HOF.refreshData(); } });
      });
      title.after(pen);
    }''')])
ed('hof-table.js',[
('    let columns = [];\n    try {\n      columns = (await HOF.api(`/api/workspace/sources/columns${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`)).columns;','    let columns = [];\n    let nameColumn = "";\n    try {\n      const answer = await HOF.api(`/api/workspace/sources/columns${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`);\n      columns = answer.columns;\n      nameColumn = answer.name || "";'),
('        return columns.map((column, index) => {','        return [...(nameColumn ? [{ name: "recordName", label: "Kayıt Adı", maxlength: 80, autofocus: true, help: "Boş bırakırsanız program adı kendisi seçer." }] : []), ...columns.map((column, index) => {'),
('            autofocus: index === 0,\n            maxlength: 20000,','            autofocus: !nameColumn && index === 0,\n            maxlength: 20000,'),
(': HOF.choiceField(field, HOF.choicesFor(column, tab));\n        });',': HOF.choiceField(field, HOF.choicesFor(column, tab));\n        })];'),
('        const values = {};\n        columns.forEach(','        const values = {};\n        if (nameColumn && String(data.recordName || "").trim()) values[nameColumn] = String(data.recordName).trim();\n        columns.forEach('),
])
ed('hof-columns.js',[
('    const out = [];\n    for (const row of rows) {','    const out = [...(HOF.data?.columns?.[tab]?.order || [])];\n    out.forEach(key => seen.add(key));\n    for (const row of rows) {'),
('data-columns-edit>Başlıkları Adlandır</button></div>','data-columns-edit>Başlıkları Adlandır</button>${HOF.can("sources.manage") ? \'<button type="button" class="hof-button hof-button-small" data-columns-order>Sütunları Sırala</button>\' : ""}</div>'),
('      modal.dialog.querySelector("[data-columns-edit]")','      modal.dialog.querySelector("[data-columns-order]")?.addEventListener("click", () => { modal.close(); HOF.colops.openOrder(); });\n      modal.dialog.querySelector("[data-columns-edit]")')])
ed('hof-colops.js',[
('>+ Ekle</button><button','>+ Ekle</button><button type="button" class="hof-colops-add" data-colop="order" title="Sütunların soldan sağa sırasını değiştir">⇄ Sırala</button><button'),
('      if (button.dataset.colop === "add") addColumn(th);','      if (button.dataset.colop === "order") openOrder();\n      else if (button.dataset.colop === "add") addColumn(th);'),
('  HOF.colops = { hide };','''  function openOrder(note = "") {
    const tab = activeTab(), before = [...(HOF.data?.columns?.[tab]?.order || [])];
    let list = [...before];
    const save = async order => { await HOF.api("/api/workspace/columns/order", { method: "POST", body: { tab, order, expected: HOF.data.columns[tab].order } }); HOF.refreshData(); };
    const done = text => HOF.toast(text, { type: "success", action: { label: "Geri Al", onClick: () => HOF.api("/api/workspace/columns/order", { method: "POST", body: { tab, order: before } }).then(() => HOF.refreshData(), HOF.toastError) } });
    const modal = HOF.formModal({ title: "Sütunları Sırala", eyebrow: tab, intro: note, extraHtml: `<ol class="hof-order-list"></ol><button type="button" data-source-order>Excel'deki Sıraya Dön</button>`, submitLabel: "Sırayı Kaydet",
      onSubmit: async () => { try { await save(list); done("Sütun sırası kaydedildi."); } catch (error) { if (error.status !== 409) throw error; HOF.toast(error.message, { type: "error" }); HOF.refreshData(); } } });
    const box = modal.dialog.querySelector(".hof-order-list");
    const draw = focus => { box.innerHTML = list.map((name, i) => `<li tabindex="0" data-column="${esc(name)}"><span>${esc(labelOf(name))}</span> <button type="button" data-go="-1" title="Yukarı Al" aria-label="Yukarı Al">↑</button><button type="button" data-go="1" title="Aşağı Al" aria-label="Aşağı Al">↓</button><button type="button" data-go="0">Başa Al</button></li>`).join(""); if (focus !== undefined) box.children[focus]?.focus(); };
    const go = (li, step) => { const i = [...box.children].indexOf(li), to = step === 0 ? 0 : Math.min(list.length - 1, Math.max(0, i + step)); const [name] = list.splice(i, 1); list.splice(to, 0, name); draw(to); };
    box.addEventListener("click", event => { const button = event.target.closest("[data-go]"); if (button) go(button.closest("li"), Number(button.dataset.go)); });
    box.addEventListener("keydown", event => { if (event.altKey && /^Arrow(Up|Down)$/.test(event.key)) { event.preventDefault(); go(event.target.closest("li"), event.key === "ArrowUp" ? -1 : 1); } });
    modal.dialog.querySelector("[data-source-order]").addEventListener("click", async () => { await save(null); modal.close(); done("Excel'deki sıraya dönüldü."); });
    draw();
  }

  HOF.colops = { hide, openOrder };''')])
ed('app-b419c601a3.js',[('tt?.columns?.[hofP??""]?{...tt.columns[hofP??""]}:null','(hs=>tt?.columns?.[hs]?{...tt.columns[hs]}:null)(hofP==="⚠ İşaretlenen hatalar"?ut[0]?.__sheet??"":hofP??"")')])
ed('hof-grid.js',[('  const layoutKey = heads => heads.map(th => th.textContent.trim()).sort().join("|");','  const layoutKey = () => `sekme:${HOF.datasetKey || ""}|${(HOF.activeTab && HOF.activeTab()) || ""}`;')])
