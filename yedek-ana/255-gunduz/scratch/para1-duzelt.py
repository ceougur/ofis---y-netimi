import re
K='/root/destek-ortam/ana-yk/para1-255/'
def oku(p): return open(K+p,encoding='utf-8',newline='').read()
def yaz(p,s): open(K+p,'w',encoding='utf-8',newline='').write(s)
def d(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:110]); return s.replace(a,b)

# (1) ilk devir anı
p='server/lib/devir/archives.mjs'; s=oku(p)
s=d(s,'''    .map(item => ({ year: String(item.year), cutoff: String(item.cutoff || ""), runId: String(item.runId || ""), at: String(item.at || "") }));

/** Çalışma dosyasının devir yılları (DEVIR_YEARS_KEY): [{ year, cutoff, runId, at }];''','''    .map(item => ({ year: String(item.year), cutoff: String(item.cutoff || ""), runId: String(item.runId || ""), at: String(item.at || ""), ...(item.first ? { first: String(item.first) } : {}) }));

/** Çalışma dosyasının devir yılları (DEVIR_YEARS_KEY): [{ year, cutoff, runId, at, first? }] (first: yenilenen yılın ilk devir anı);''')
yaz(p,s)
p='server/lib/devir/apply.mjs'; s=oku(p)
s=d(s,'export function writeOpenings(store, services, { K, plan, runId, user, at, liveLock = "" }) {','export function writeOpenings(store, services, { K, plan, runId, user, at, liveLock = "", firstAt = "" }) {')
s=d(s,'''  years.push({ year: String(K.slice(0, 4)), cutoff: K, runId, at });
''','''  // first (2.5.5): Devri Yenile'de yılın İLK devir anı. Kilit K'ye o an konmuştur; borç sırası (lib/obligation-input.mjs withDevirLocks) o anı okur, yenileme anını değil.
  years.push({ year: String(K.slice(0, 4)), cutoff: K, runId, at, ...(firstAt && firstAt < at ? { first: firstAt } : {}) });
''')
yaz(p,s)
p='server/lib/obligation-input.mjs'; s=oku(p)
s=d(s,'''      if (!year?.at || !year.cutoff) continue;
      const index = out.findIndex(row => String(row.at) > String(year.at));''','''      const at = year?.first || year?.at; // Devri Yenile kilidi yeniden koymaz: ilk devrin anı
      if (!at || !year.cutoff) continue;
      const index = out.findIndex(row => String(row.at) > String(at));''')
s=d(s,'out.splice(place, 0, { type: "ledger.period.locked", at: year.at, payload: { lockedUntil: year.cutoff } });','out.splice(place, 0, { type: "ledger.period.locked", at, payload: { lockedUntil: year.cutoff } });')
yaz(p,s)
p='server/lib/devir/devir-worker.mjs'; s=oku(p)
s=d(s,'const yazim = writeOpenings(yeniStore, ys, { K: job.K, plan, runId, user, at, liveLock: live.lock });','const yazim = writeOpenings(yeniStore, ys, { K: job.K, plan, runId, user, at, liveLock: live.lock, firstAt: job.devirAni });')
s=d(s,'export function runRenewDry({ livePath, basePath, sessionPath, workDir, job, time, runId, oldRunId, user, companyId = "", test = {}, progress = () => {}, report = null }) {','export function runRenewDry({ livePath, basePath, sessionPath, workDir, job, time, runId, oldRunId, user, companyId = "", eskiKartlar = [], test = {}, progress = () => {}, report = null }) {')
s=d(s,'renewNewYear(nyStore, ns, { K: job.K, diff, oldRunId, runId, oldPlan, newPlan, user, at })','renewNewYear(nyStore, ns, { K: job.K, diff, oldRunId, runId, oldPlan, newPlan, user, at, firstAt: job.devirAni, eskiKartlar })')
yaz(p,s)

# (2) oturum açılırken iptal: kopyanın banka / kasa / stok engelleri ve reddin nedeni
p='server/app.mjs'; s=oku(p)
a=s.index('    cancelRenewInvoices: (company, session, user, ids) => {'); b=s.index('\n',a)
s=s[:a]+'''    // Kopya devir anındadır: iptalin yeni yılda yeterli bulduğu stok, kasa ve banka orada eksiye düşebilir. Karar yeni yılda verilmiştir, kopyada yeniden sorulmaz.
    cancelRenewInvoices: (company, session, user, ids) => { for (const id of ids) openRenewChild(company, session).context.invoices.cancel(user, id, { reason: "Yeni yılda iptal edildi", force: { negative: true, stock: true, cash: true, copy: true }, confirmExternal: true }); } });'''+s[b:]
yaz(p,s)
p='server/routes/invoices.mjs'; s=oku(p)
s=d(s,'''      const k7 = banking.negative(refs, head.issueDate, force?.negative === true);
      // v2.1.0 (bank.post op 'delete')''','''      // copy (2.5.5): Devri Yenile'nin kopyası — iptal yeni yılda yapılmıştır, kopyada eksi bakiye (Engelle) ve Değersiz Alacak denetimi yinelenmez.
      const k7 = banking.negative(force?.copy === true ? [] : refs, head.issueDate, force?.negative === true);
      // v2.1.0 (bank.post op 'delete')''')
s=d(s,'''      const writeOffGuard = writeOffBalanceGuard(store, invoice.accountId, { action: "cancel" });''','''      const writeOffGuard = force?.copy === true ? null : writeOffBalanceGuard(store, invoice.accountId, { action: "cancel" });''')
yaz(p,s)

# (3) iptalle büyüyen kart
p='server/routes/devir.mjs'; s=oku(p)
s=d(s,'''    try {
      cancelRenewInvoices(company, { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file: kaynak, adminId: job.adminId }, admin, ids);
    } finally {
      await closeRenewSession(job.id);
    }
    rmSync(taban);
    const source = openDatabase(kaynak, { readOnly: true });
    try {
      source.exec(`VACUUM INTO '${taban.replaceAll("'", "''")}'`);
    } finally {
      source.close();
    }
''','''    try {
      cancelRenewInvoices(company, { id: job.id, companyId: job.companyId, year: job.yil, cutoff: job.kesim, file: kaynak, adminId: job.adminId }, admin, ids);
    } finally {
      await closeRenewSession(job.id);
    }
    const source = openDatabase(kaynak, { readOnly: true });
    try {
      job.eskiKartlar = cardsBeforeCancel(source, taban);
      rmSync(taban);
      source.exec(`VACUUM INTO '${taban.replaceAll("'", "''")}'`);
    } finally {
      source.close();
    }
''')
s=d(s,"companyId: company.id, test: { boz: hooks.boz } },\n        { onProgress: asama => (job.asama = asama), onReport: textValue => (raporJson = textValue) },","companyId: company.id, eskiKartlar: job.eskiKartlar || [], test: { boz: hooks.boz } },\n        { onProgress: asama => (job.asama = asama), onReport: textValue => (raporJson = textValue) },")
s=d(s,"const workerJob = { K: job.kesim, today, option: job.option,","const workerJob = { K: job.kesim, devirAni: job.devirAni, today, option: job.option,")
s=d(s,"kesim: entry.cutoff || `${year}-12-31`, oldRunId: entry.runId, runId, option: optionOfArchive(dataDir, year), state: \"running\"","kesim: entry.cutoff || `${year}-12-31`, devirAni: entry.createdAt || \"\", oldRunId: entry.runId, runId, option: optionOfArchive(dataDir, year), state: \"running\"")
yaz(p,s)
p='server/lib/devir/renew.mjs'; s=oku(p)
s=d(s,'''/**
 * S-254-D2-1 = A: oturumda kalkan taksite''','''const PLAN_CARD = Object.freeze({ plans: "id", plan_items: "plan_id" });
const cardCols = (store, table, schema = "main") => contentCols(table, columnsOf(store, table, schema)).filter(col => !(DEVIR_TOUCHED[table] || []).includes(col));
const cardRows = (store, schema, table, id, cols) => store.all(`SELECT ${cols.map(col => `"${col}"`).join(", ")} FROM ${schema}.${table} WHERE ${PLAN_CARD[table]} = ? ORDER BY id`, id).map(row => ({ ...row }));
/** Devri Yenile açılırken kopyada iptal edilen iadenin büyüttüğü kartların iptalden ÖNCEKİ satırları. db: iptalden sonraki kopya; before: önceki tabanın yolu. Dönüş: [{ id, plans: [satır], plan_items: [satır] }]. */
export function cardsBeforeCancel(db, before) {
  const store = { all: (sql, ...args) => db.prepare(sql).all(...args) };
  db.exec(`ATTACH DATABASE '${before.replaceAll("'", "''")}' AS o`);
  try {
    const cols = Object.fromEntries(Object.keys(PLAN_CARD).map(table => [table, cardCols(store, table)]));
    const changed = Object.entries(PLAN_CARD).flatMap(([table, key]) => {
      const list = cols[table].map(col => `"${col}"`).join(", ");
      return [["main", "o"], ["o", "main"]].map(([x, y]) => `SELECT "${key}" AS id FROM (SELECT ${list} FROM ${x}.${table} EXCEPT SELECT ${list} FROM ${y}.${table})`);
    }).join(" UNION ");
    return store.all(changed).map(({ id }) => ({ id, ...Object.fromEntries(Object.keys(PLAN_CARD).map(table => [table, cardRows(store, "o", table, id, cols[table])])) }));
  } finally {
    db.exec("DETACH DATABASE o");
  }
}
/**
 * O kartların yeni yıldaki hâli: iade yeni yılda iptal edilince kart orada büyümez (fatura arşivdedir), oturumun kopyasında büyür (devredilmemiş dosyadaki gibi). Dönüş: Map(kart → { ayni, oturumda }):
 * ayni — kart devirden sonra yeni yılda değişmemiş; oturumda — kullanıcı onu düzeltme oturumunda değiştirmiş.
 */
function grownCards(store, eskiKartlar, diff) {
  const out = new Map();
  const touched = new Set(["eklenen", "degisen", "silinen"].flatMap(key => diff.tablolar.plans?.[key] || []));
  const items = ["eklenen", "degisen", "silinen"].flatMap(key => diff.tablolar.plan_items?.[key] || []);
  if (items.length) for (const row of store.all("SELECT plan_id AS id FROM s.plan_items WHERE id IN (SELECT value FROM json_each(?1)) UNION SELECT plan_id FROM b.plan_items WHERE id IN (SELECT value FROM json_each(?1))", JSON.stringify(items))) touched.add(row.id);
  for (const card of eskiKartlar) {
    const ayni = Object.keys(PLAN_CARD).every(table => JSON.stringify(cardRows(store, "main", table, card.id, cardCols(store, table))) === JSON.stringify(card[table]));
    out.set(card.id, { ayni, oturumda: touched.has(card.id) });
  }
  return out;
}
/** Kart oturumdaki hâliyle bütün olarak yeni yıla yazılır (kartın toplamı taksitlerinin toplamıdır; yarım aktarılmaz). */
function writeCard(store, id) {
  for (const table of Object.keys(PLAN_CARD)) {
    const cols = columnsOf(store, table).filter(col => !(DEVIR_TOUCHED[table] || []).includes(col));
    const all = columnsOf(store, table).map(col => `"${col}"`).join(", ");
    const key = PLAN_CARD[table];
    if (table === "plan_items") {
      store.run("DELETE FROM main.plan_items WHERE plan_id = ?1 AND id NOT IN (SELECT id FROM s.plan_items WHERE plan_id = ?1)", id);
      store.run(`INSERT INTO main.plan_items (${all}) SELECT ${all} FROM s.plan_items WHERE plan_id = ?1 AND id NOT IN (SELECT id FROM main.plan_items WHERE plan_id = ?1)`, id);
    }
    const set = cols.filter(col => col !== "id").map(col => `"${col}" = (SELECT x."${col}" FROM s.${table} x WHERE x.id = ${table}.id)`).join(", ");
    store.run(`UPDATE main.${table} SET ${set} WHERE ${key} = ?1`, id);
  }
}

/**
 * S-254-D2-1 = A: oturumda kalkan taksite''')
s=d(s,'''function heldInstallments(store, diff) {''','''function heldInstallments(store, diff, grown = new Map()) {''')
s=d(s,'''    for (const row of store.all("SELECT i.id, i.due_date AS vade, i.amount AS tutar, p.name AS kart, a.name AS cari FROM main.plan_items i JOIN main.plans p ON p.id = i.plan_id''','''    for (const row of store.all("SELECT i.id, i.plan_id AS planId, i.due_date AS vade, i.amount AS tutar, p.name AS kart, a.name AS cari FROM main.plan_items i JOIN main.plans p ON p.id = i.plan_id''')
s=d(s,'''      if (!bound.length || !sameRow(store, "plan_items", row.id, compare)) continue;''','''      if (!bound.length || !(grown.get(row.planId)?.ayni ?? sameRow(store, "plan_items", row.id, compare))) continue;''')
s=d(s,'export function renewNewYear(store, services, { K, diff, oldRunId, runId, oldPlan, newPlan, user, at }) {','export function renewNewYear(store, services, { K, diff, oldRunId, runId, oldPlan, newPlan, user, at, firstAt = "", eskiKartlar = [] }) {')
s=d(s,'''  const clash = [];
  const held = heldInstallments(store, diff);
''','''  const clash = [];
  const grown = grownCards(store, eskiKartlar, diff);
  const held = heldInstallments(store, diff, grown);
  const ownCard = (table, key) => grown.size > 0 && Object.hasOwn(PLAN_CARD, table) && Boolean(store.get(table === "plans" ? "SELECT 1 AS found FROM json_each(?1) j WHERE j.value = ?2" : "SELECT 1 AS found FROM json_each(?1) j WHERE j.value IN (SELECT plan_id FROM s.plan_items WHERE id = ?2 UNION SELECT plan_id FROM b.plan_items WHERE id = ?2)", JSON.stringify([...grown.keys()]), key));
''')
s=d(s,'''    const skip = new Set(DEVIR_TOUCHED[table] || []);
    const written = cols.filter(col => !skip.has(col));''','''    // Yeni yılda iptal edilmiş iadenin büyüttüğü kartlar aşağıda bütün olarak taşınır.
    for (const key of ["eklenen", "degisen", "silinen"]) row[key] = row[key].filter(item => !ownCard(table, item));
    const skip = new Set(DEVIR_TOUCHED[table] || []);
    const written = cols.filter(col => !skip.has(col));''')
s=d(s,'''  if (clash.length) nedenler.push({ kod: "yenile-iki-yerde",''','''  const heldPlans = new Set([...held.satirlar].map(id => store.get("SELECT plan_id AS id FROM main.plan_items WHERE id = ?", id)?.id));
  let cards = 0;
  for (const [id, { ayni, oturumda }] of grown) {
    if (ayni) {
      if (!heldPlans.has(id)) writeCard(store, id);
      cards += 1;
    } else if (oturumda) clash.push({ tablo: "plans", satir: id, neden: "iki-yerde-degisti" });
    else out.yeniYildaKalan.push({ tablo: "plans", satir: id, neden: "yeni-yilda-degismis" });
  }
  if (cards) out.birlestirilen.iade_kartlari = { degisen: cards };
  if (clash.length) nedenler.push({ kod: "yenile-iki-yerde",''')
s=d(s,'const yazim = writeOpenings(store, services, { K, plan, runId, user, at, liveLock });','const yazim = writeOpenings(store, services, { K, plan, runId, user, at, liveLock, firstAt });')
# (4) iadenin kesim kaydı
s=d(s,'''/**
 * Yeni yılda yazılmış iadenin "hangi taksiti kapattı" kaydı (routes/invoices.mjs captureHeld), düzeltilmiş eski yıla göre iadenin yazıldığı andaki borç sırasından yeniden kurulur. Tutarı değişecekse
 * kayıt AYNEN kalır: kartın küçülmesi o tutara bağlıdır. Dönüş: değişen kayıt sayısı.
 */''','''// Kartın taksitleri (vade, tutar, sayı) verilen andan sonra yeni yılda değişmiş mi — denetim izinden (routes/plans.mjs).
const itemsChangedAfter = (store, planId, at) => store.all(
  `SELECT type, payload_json AS payload FROM main.audit_events WHERE created_at > ?1 AND ((entity_id = ?2 AND type IN ('plan.updated', 'plan.distributed', 'plan.trimmed', 'plan.grown'))
     OR (type IN ('plan.item.created', 'plan.item.updated', 'plan.item.deleted') AND json_valid(payload_json) AND json_extract(payload_json, '$.planId') = ?2))`, at, planId,
).some(row => {
  if (row.type !== "plan.updated") return true;
  const { previous, total } = JSON.parse(row.payload || "{}") || {};
  return total !== undefined && minorOf(total) !== minorOf(previous?.total);
});
/**
 * Yeni yılda yazılmış iadenin "hangi taksiti kapattı" kaydı (routes/invoices.mjs captureHeld), düzeltilmiş eski yıla göre iadenin yazıldığı andaki borç sırasından yeniden kurulur. Tutarı değişecekse
 * kayıt AYNEN kalır: kartın küçülmesi o tutara bağlıdır. Taksitler iadeden sonra değişmişse de AYNEN: bugünkü vadeler o andaki sırayı vermez. Dönüş: değişen kayıt sayısı.
 */''')
s=d(s,'''    return planId && store.get("SELECT 1 AS found FROM main.plans WHERE id = ? AND devir_run = ?", planId, runId) ? [{ ...row, payment, planId }] : [];''','''    return planId && store.get("SELECT 1 AS found FROM main.plans WHERE id = ? AND devir_run = ?", planId, runId) && !itemsChangedAfter(store, planId, row.at) ? [{ ...row, payment, planId }] : [];''')
yaz(p,s)

# (5) taksit düğmesi
p='server/routes/plans.mjs'; s=oku(p)
s=d(s,'''    const entries = entriesOf(plan.id);
    const own = heldLedger(plan, itemsOf(plan.id), entries, entries, held);
    if (!own) return view;
    const left = new Map(own.ledger.items.map(item => [item.id, item.remaining]));
    return {
      ...view,
      items: view.items.map(item => (left.has(item.id) ? { ...item, ownRemaining: left.get(item.id) } : item)),
      totals: { ...view.totals, ownRemaining: own.ledger.totals.remaining, extra: own.ledger.totals.extra },
      ownNext: own.ledger.next || null,
    };''','''    const entries = entriesOf(plan.id);
    const own = heldLedger(plan, itemsOf(plan.id), entries, entries, held);
    if (!own) return view;
    // Devirle gelen kartta hangi taksitin açık olduğu geçmişle okunur (withPast ile aynı küme); toplamlar kartın kendi satırlarından.
    const past = withPastEntries(plan.id, plan.accountId, entries);
    const ledger = past === entries ? own.ledger : heldLedger(plan, itemsOf(plan.id), past, past, held).ledger;
    const left = new Map(ledger.items.map(item => [item.id, item.remaining]));
    return {
      ...view,
      items: view.items.map(item => (left.has(item.id) ? { ...item, ownRemaining: left.get(item.id) } : item)),
      totals: { ...view.totals, ownRemaining: own.ledger.totals.remaining, extra: own.ledger.totals.extra },
      ownNext: ledger.next || null,
    };''')
s=d(s,'''      const entries = withPastEntries(planId, row.accountId, entriesOf(planId).filter(entry => entry.id !== exceptId));
      const rows = itemsOf(planId);
      const item = (own ? own.ledger : allocate({ total: row.total, status: row.status }, rows, entries, { today: today() })).items.find(candidate => candidate.id === itemId);''','''      const all = entriesOf(planId);
      const history = withPastEntries(planId, row.accountId, all);
      const entries = history.filter(entry => entry.id !== exceptId);
      const rows = itemsOf(planId);
      const card = { total: row.total, status: row.status };
      const held = own && history !== all ? heldLedger(card, rows, history, entries, invoices()?.ownCardHeld?.(planId)) : own;
      const item = (held ? held.ledger : allocate(card, rows, entries, { today: today() })).items.find(candidate => candidate.id === itemId);''')
yaz(p,s)
print('yazıldı')
