// dar kontrol — ortak: iki kurulum, işlemler, hâl okuması. AGAC: sınanan kod ağacı.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const AGAC = process.env.AGAC;
const al = f => import(pathToFileURL(path.join(AGAC, f)).href);
export const { boot } = await al("test/banka-210-ortak.mjs");
export const Y = await al("test/fixtures/d4c2-yenile-ortak.mjs");
export const T = await al("test/fixtures/devir-d4b2-ortak.mjs");
export const D1 = await al("test/fixtures/devir-d4c1-ortak.mjs");
export const P = await al("test/fixtures/para-254-ortak.mjs");
export const { removeTestDir } = await al("test/helpers.mjs");
export const { iletiDenetimi } = await al("server/lib/devir/iletiler.mjs").catch(() => ({ iletiDenetimi: () => [] }));
export const { archiveFileOf, archiveDirOf } = await al("server/lib/devir/archives.mjs");
export const K = T.K;
export const { kurus, saat, islemler } = P;
export const read = Y.read;
export const vadeli = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
export const sides = [];
export async function ac(opts = {}) {
  const s = saat(opts.gun || "2027-01-05");
  const side = await boot({ now: s.now, ...(opts.ek || {}) });
  side.saat = s;
  sides.push(side);
  side.company = (await islemler(side.api, "").ok("şirket", side.api.post("/api/companies", { name: opts.ad || "Fuz Şirketi" }))).company.id;
  side.p = dosya(side);
  return side;
}
export async function kapat() { for (const s of sides) { await s.server.app.close().catch(() => {}); removeTestDir(s.server.root); } sides.length = 0; }
/** Eski sürümde kurulup o sürümle devredilen şirket; sonra güncel kodla açılır. */
export async function acEski(surum) {
  const { bootVersion } = await al("test/guvenilirlik/surumler.mjs"); const { mkdtempSync, mkdirSync } = await import("node:fs"); const { tmpdir } = await import("node:os");
  const { startTestServer, loginAdmin } = await al("test/helpers.mjs"); const { apiOf } = await al("test/banka-210-ortak.mjs");
  const root = mkdtempSync(path.join(tmpdir(), "dk-eski-")); const dataDir = path.join(root, "data"), backupDir = path.join(root, "backups"); mkdirSync(dataDir); mkdirSync(backupDir);
  const s = saat("2027-01-05"); const v = await bootVersion(surum, { dataDir, backupDir, now: s.now }); const api = await v.login();
  const side = { api, saat: s, server: { app: v.app, root, dataDir, backupDir } }; sides.push(side);
  side.company = (await islemler(api, "").ok("şirket", api.post("/api/companies", { name: "Fuz Şirketi" }))).company.id; side.p = dosya(side);
  side.yukselt = async () => { await v.app.close(); const server = await startTestServer({ dataDir, backupDir, now: s.now }); server.root = root; side.server = server; side.api = apiOf(await loginAdmin(server)); side.p = dosya(side); return side; };
  return side;
}
export const devret = async side => {
  const { job } = await T.takas(side.api, { company: side.company });
  if (job.state !== "done") throw new Error("devir durdu: " + JSON.stringify((job.nedenler || []).map(r => r.metin)).slice(0, 1500));
};
export function dosya(side, adres) {
  const p = islemler(side.api, side.company, adres);
  const { api, ok, w } = p;
  const id = r => r.entry?.id || r.entryId || r.id;
  const kartHam = planId => ok("kart oku", api.get(w(`plans/${planId}`)));
  const sirali = items => [...items].sort((a, b) => a.seq - b.seq);
  return {
    ...p, kartHam,
    items: async planId => sirali((await kartHam(planId)).items),
    kartOf: async C => (await ok("cari", api.get(w(`accounts/${C}`)))).plans[0]?.id || "",
    bakiye: async C => kurus((await ok("cari", api.get(w(`accounts/${C}`)))).totals.balance) / 100,
    gider: async (amount, date, ek = {}) => id(await ok("gider", api.post(w("cash"), { kind: "out", amount: String(amount), date, description: "gider", cashForce: true, ...ek }))),
    giderSil: gid => ok("gider sil", api.del(w(`cash/${gid}`))),
    giderDuzelt: (gid, amount, date) => ok("gider düzelt", api.put(w(`cash/${gid}`), { kind: "out", amount: String(amount), date, description: "gider", cashForce: true })),
    tahsilat: async (C, amount, date, ek) => id(await p.kayit(C, "in", amount, date, ek)),
    kayitSil: (C, eid) => ok("kayıt sil", api.del(w(`accounts/${C}/entries/${eid}`))),
    kayitDuzelt: (C, eid, kind, amount, date) => ok("kayıt düzelt", api.put(w(`accounts/${C}/entries/${eid}`), { kind, amount: String(amount), date, note: `${kind} d`, method: "cash", cashForce: true })),
    taksitYaz: (planId, item, ek) => ok("taksit düzelt", api.put(w(`plans/${planId}/items/${item.id}`), { dueDate: item.dueDate, amount: String(item.amount), note: item.note || "", rowVersion: item.rowVersion, ...ek })),
    taksitSil: (planId, itemId) => ok("taksit sil", api.del(w(`plans/${planId}/items/${itemId}`))),
    taksitEkle: (planId, dueDate, amount) => ok("taksit ekle", api.post(w(`plans/${planId}/items`), { dueDate, amount: String(amount) })),
    dagit: (planId, count, firstDue) => ok("dağıt", api.post(w(`plans/${planId}/distribute`), { count: String(count), firstDue, everyMonths: "1" })),
    kartYaz: async (planId, ek) => { const k = await kartHam(planId); const q = k.plan || k; return ok("kart yaz", api.put(w(`plans/${planId}`), { rowVersion: q.rowVersion, ...ek })); },
    cariYaz: async (C, ek) => { const c = await ok("cari", api.get(w(`accounts/${C}`))); return ok("cari yaz", api.put(w(`accounts/${C}`), { name: c.name, type: c.type, note: c.note, phone: c.phone, rowVersion: c.rowVersion, ...ek })); },
    kartTahsilat: async (planId, amount, date, itemId) => ok("kart tahsilat", api.post(w(`plans/${planId}/entries`), { kind: "in", amount: String(amount), method: "cash", date, ...(itemId ? { itemId } : {}), similarOk: true, cashForce: true })),
    kartTahsilatSil: (planId, eid) => ok("kart tahsilat sil", api.del(w(`plans/${planId}/entries/${eid}`))),
    cek: async (C, amount, issueDate, dueDate, no, ek = {}) => (await ok("çek", api.post(w("cheques"), { direction: "in", instrument: "cheque", accountId: C, amount: String(amount), issueDate, dueDate, serialNo: no, bank: "Ziraat", ...ek }))).id,
    cekSil: cid => ok("çek sil", api.del(w(`cheques/${cid}`))),
    masraf: (banka, amount, date) => ok("masraf", api.post(w("bank/vouchers"), { type: "fee", accountId: banka, date, amount: String(amount), feeType: "eft", tax: "bsmv_incl" })),
  };
}
export const oturumAc = async (side, body) => {
  const job = await Y.yenileBaslat(side.api, side.company, body);
  return { job, o: dosya(side, url => Y.oturum(url, side.company, job)) };
};
export const vazgec = (side, job) => side.api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
export const canli = side => D1.liveOf(side, side.company);
export const arsiv = side => archiveFileOf(D1.dataDirOf(side, side.company), K.slice(0, 4));
/** Kimliksiz tam hâl. cells: [{ C, plan? }] */
export async function hal(side, cells) {
  const { p } = side; const { api, ok, w } = p;
  const out = { cari: {}, kart: {} };
  for (const c of cells) {
    const a = await ok("cari", api.get(w(`accounts/${c.C}`)));
    const t = a.totals;
    out.cari[c.ad] = [a.name, a.note || "", a.phone || "", kurus(t.balance), kurus(t.overdueDebt), kurus(t.doubtfulQueue)].join("|");
    out.kart[c.ad] = [];
    for (const k of a.plans || []) {
      const h = await p.kartHam(k.id); const q = h.plan || h;
      const it = [...h.items].sort((x, y) => (x.dueDate + String(x.amount).padStart(9, "0") < y.dueDate + String(y.amount).padStart(9, "0") ? -1 : 1));
      out.kart[c.ad].push(`${q.name}|${q.note || ""}|${q.status}|${kurus(h.totals.total)}/${kurus(h.totals.paid)}/${kurus(h.totals.remaining)}|` + it.map(i => `${i.dueDate}:${kurus(i.amount)}>${kurus(i.remaining)}${i.note ? "#" + i.note : ""}`).join(","));
    }
    out.kart[c.ad].sort();
  }
  const lg = await ok("mizan", api.get(w("ledger")));
  out.mizan = lg.trial.accounts.map(r => `${r.code}:${kurus(r.balance)}`).filter(s => !s.endsWith(":0")).sort();
  const af = await p.acikFaturalar();
  out.acik = af.satirlar.map(s => `${s.gun}|${s.vade}|${s.tutar}|${s.kalan}`).sort(); out.acikToplam = af.acikAlacak;
  const f = canli(side);
  out.kasa = read(f, "SELECT kind || ':' || method || ':' || CAST(ROUND(SUM(amount)*100) AS INTEGER) AS s FROM cash_entries GROUP BY kind, method ORDER BY 1").map(r => r.s);
  out.kunye = read(f, "SELECT src_table || '.' || field || ':' || COUNT(*) AS s FROM archive_refs GROUP BY src_table, field ORDER BY 1").map(r => r.s);
  out.stok = read(f, "SELECT i.name || ':' || m.kind || ':' || SUM(m.qty) || ':' || ROUND(SUM(m.amount),2) AS s FROM stock_moves m JOIN stock_items i ON i.id=m.item_id GROUP BY i.name, m.kind ORDER BY 1").map(r => r.s);
  out.fin = read(f, "SELECT type || ':' || status || ':' || COUNT(*) AS s FROM fin_events WHERE status <> 'cancelled' GROUP BY type, status ORDER BY 1").map(r => r.s);
  out.banka = read(f, "SELECT gl || ':' || SUM(CASE side WHEN 'D' THEN try_minor ELSE -try_minor END) AS s FROM bank_lines GROUP BY gl ORDER BY 1").map(r => r.s);
  return out;
}
/** Dosyada iç tutarlılık: yetim bağ, kart toplamı, dolu fatura bağı. */
export function icTutarlilik(f) {
  const h = [];
  for (const r of read(f, "SELECT e.id FROM plan_entries e WHERE COALESCE(e.item_id,'')<>'' AND NOT EXISTS (SELECT 1 FROM plan_items i WHERE i.id=e.item_id)")) h.push("yetim taksit bağı " + r.id);
  for (const r of read(f, "SELECT p.name AS ad, p.total AS t, (SELECT ROUND(SUM(amount),2) FROM plan_items i WHERE i.plan_id=p.id) AS s FROM plans p WHERE p.deleted_at IS NULL")) if (Math.abs((r.s || 0) - r.t) > 0.005) h.push(`kart toplamı ${r.ad}: ${r.t} ≠ ${r.s}`);
  for (const r of read(f, "SELECT p.name AS ad FROM plans p WHERE p.invoice_id<>'' AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.id=p.invoice_id)")) h.push("kart kopuk fatura bağı " + r.ad);
  return h;
}
export const fark = (a, b) => {
  const out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k];
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    if (x && y && typeof x === "object" && !Array.isArray(x)) for (const j of new Set([...Object.keys(x), ...Object.keys(y)])) { if (JSON.stringify(x[j]) !== JSON.stringify(y[j])) out.push(`${k}.${j}: YENİLE ${JSON.stringify(x[j])} ≠ İKİZ ${JSON.stringify(y[j])}`); }
    else if (Array.isArray(x) && Array.isArray(y)) out.push(`${k}: YENİLE-fazla ${JSON.stringify(x.filter(v => !y.includes(v)))} İKİZ-fazla ${JSON.stringify(y.filter(v => !x.includes(v)))}`);
    else out.push(`${k}: ${JSON.stringify(x)} ≠ ${JSON.stringify(y)}`);
  }
  return out;
};
