// dk-p345d senaryo-9 (Dönem Kilidi: kilitli tahsilatın düzenlenmesi / silinmesi, kilitten sonra iade ve bağlı tahsilat — devirli ↔ devirsiz) — dar kontrol betiği (yalnız okur / yazar: geçici test dosyaları). Kullanım:
//   ROOT=<kod kopyası> TZ=<tz> TMPDIR=/root/destek-ortam/dk-p345c/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 node senaryo-1.mjs > çıktı.json
// Programın kendi API'si; devirsiz dosya + programın takaslı devriyle devirli dosya (test/fixtures devirliKur); K = 31.12.2026, sahte saat 05.01.2027 10:00 (+03).
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must, unwrap } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");

const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const inv = (api, label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
const cari = async (api, name) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const hizmet = unitPrice => [{ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate: 0 }];
const ADLAR = {
  L1: "L1 Kilit Sonra Iade",
  L2: "L2 Kilitli Bagli Duzenle Sil",
  L3: "L3 Kilit Sonra Bagli",
  L4: "L4 Kilitli Bagsiz Duzenle",
};
const kart = async (api, label, accountId, registeredOn, total, items) => {
  const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  return id;
};
const itemOf = async (api, planId, due) => { const p = await must("kart oku", api.get(`/api/workspace/plans/${planId}`)); return (p.items || p.plan?.items || []).find(i => i.dueDate === due); };
async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  for (const k of Object.keys(ADLAR)) ids[k] = await cari(api, ADLAR[k]);
  for (const k of Object.keys(ADLAR)) ids[`${k}kart`] = await kart(api, `${k} kart`, ids[k], "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  for (const k of Object.keys(ADLAR)) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: "1000", date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  return ids;
}
const pay = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
async function sonra(api, ids, log) {
  const step = async (label, promise) => { const r = await promise; log.push([label, r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 400) : ""]); return r.data; };
  const i = {};
  for (const k of Object.keys(ADLAR)) i[k] = await itemOf(api, ids[`${k}kart`], "2026-11-20");
  await step("L1 kart tahsilatı 400 (03.01)", pay(api, ids.L1kart, 400, "2027-01-03"));
  const l2 = await step("L2 bağlı 1. taksit 400 (03.01)", pay(api, ids.L2kart, 400, "2027-01-03", { itemId: i.L2.id }));
  const l4 = await step("L4 kart tahsilatı 400 (03.01)", pay(api, ids.L4kart, 400, "2027-01-03"));
  await step("kilit 04.01.2027", api.put("/api/admin/period-lock", { lockedUntil: "2027-01-04", force: true }));
  await step("L1 iade 400 (05.01)", api.post(`/api/workspace/plans/${ids.L1kart}/entries`, { kind: "out", amount: "400", date: "2027-01-05", method: "cash", cashForce: true }));
  await step("L2 düzenle 600 (kilitli — red beklenir)", api.put(`/api/workspace/plans/${ids.L2kart}/entries/${l2?.entryId}`, { kind: "in", amount: "600", date: "2027-01-03", method: "cash", cashForce: true, itemId: i.L2.id }));
  await step("L2 sil (kilitli — red beklenir)", api.del(`/api/workspace/plans/${ids.L2kart}/entries/${l2?.entryId}`));
  await step("L3 bağlı 1. taksit 500 (05.01)", pay(api, ids.L3kart, 500, "2027-01-05", { itemId: i.L3.id }));
  await step("L4 düzenle 200 (kilitli — red beklenir)", api.put(`/api/workspace/plans/${ids.L4kart}/entries/${l4?.entryId}`, { kind: "in", amount: "200", date: "2027-01-03", method: "cash", cashForce: true }));
  await step("L4 bağlı 1. taksit 300 (05.01)", pay(api, ids.L4kart, 300, "2027-01-05", { itemId: i.L4.id }));
  const db = api === globalThis.__devirliApi ? null : null;
}
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const tl = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Number(t) : 0; };
const adOf = s => Object.entries(ADLAR).find(([, v]) => String(s).startsWith(v))?.[0] || (String(s).match(/^(L[0-9A])\b/) || [])[1];
async function oku(side, ids) {
  const api = side.api;
  const ay = await must("yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const out = { cari: {}, nakit: [], takvim: [], geciken: [], kartlar: {} };
  for (const [k, ad] of Object.entries(ADLAR)) {
    const row = ay.rows.find(r => r[0] === ad);
    const card = await must("cari", api.get(`/api/workspace/accounts/${ids[k]}`));
    out.cari[k] = { vade: Object.entries(card).filter(([n, v]) => Array.isArray(v) && /due|vade|open/i.test(n)).map(([n, v]) => `${n}: ` + v.map(i => `${i.dueDate || i.date} ${i.amount ?? ''} ${i.remaining ?? ''} ${i.label || i.title || ''}`).join(' ; ')), dilim: row ? SUTUN.map(h => tl(row[ay.headers.indexOf(h)])) : null, bakiye: Number(card.totals?.balance ?? card.balance), gecikmis: Number(card.totals?.overdueDebt) };
    for (const kk of [`${k}kart`, `${k}kartB`]) if (ids[kk]) {
      const p = await must("kart", api.get(`/api/workspace/plans/${ids[kk]}`));
      const pl = p.plan || p;
      out.kartlar[kk.replace('kart', '')] = { paid: pl.paid ?? pl.totals?.paid, remaining: pl.remaining ?? pl.totals?.remaining, items: (p.items || pl.items || []).map(i => `${i.dueDate} ${i.amount} ${i.paid ?? ""} ${i.remaining ?? i.left ?? ""} ${i.status ?? ""}`) };
    }
  }
  out.ozet = ay.summary;
  const na = await must("nakit", api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  const akis = list => (list || []).map(r => [adOf(r.party), r]).filter(([k]) => k).map(([k, r]) => `${k} ${r.party} ${r.date} ${r.amount} ${r.source || ""} ${r.label || ""}`);
  out.nakit = [...akis(na.rows), ...akis(na.overdue?.items || na.overdue?.rows || na.overdue)].sort();
  const du = await must("takvim", api.get("/api/workspace/dues"));
  out.takvim = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])].map(i => [JSON.stringify(i).match(/"(L[0-9A]) /)?.[1], i]).filter(([k]) => k)
    .map(([k, i]) => `${k} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.label || i.title || ""} ${i.kind || i.type || ""}`).sort();
  const gt = await must("geciken", api.get("/api/workspace/report-center/geciken-taksitler"));
  out.geciken = (gt.rows || []).filter(r => /^L[0-9A]/.test(String(r[0] ?? "") + String(r[1] ?? ""))).map(r => r.join(" | "));
  const miz = (await hesapMizani(api, "2027-01-01", "2027-12-31")).rows;
  out.mizan = Object.fromEntries(["120", "128", "129", "100"].map(c => [c, miz[c]?.balance ?? null]));
  return out;
}
const devirsiz = await boot({ now: NOW });
const ids = await veri(devirsiz.api);
const devirli = await devirliKur(devirsiz, { K, now: NOW });
await must("kilit", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
const parca = devirli.store.all("SELECT account_id, id, amount, due_date, date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY account_id, id");
const adById = Object.fromEntries(Object.entries(ids).filter(([k]) => ADLAR[k]).map(([k, v]) => [v, k]));
const once = { devirsiz: await oku(devirsiz, ids), devirli: await oku(devirli, ids) };
const log = { devirsiz: [], devirli: [] };
await sonra(devirsiz.api, ids, log.devirsiz);
await sonra(devirli.api, ids, log.devirli);
const son = { devirsiz: await oku(devirsiz, ids), devirli: await oku(devirli, ids) };
const dbOf = side => side.store.all("SELECT plan_id, kind, amount, date, item_id FROM plan_entries WHERE date > '2026-12-31' ORDER BY date, rowid").map(r => [Object.entries(ids).find(([, v]) => v === r.plan_id)?.[0], r.kind, r.amount, r.date, r.item_id ? 'bağlı' : '']);
son.dbDevirsiz = dbOf({ store: devirsiz.server.app.store }); son.dbDevirli = dbOf(devirli);
// Fark: her cari için devirli ≠ devirsiz.
const fark = {};
for (const [ad, s] of [["once", once], ["sonra", son]]) {
  for (const k of Object.keys(ADLAR)) {
    const a = s.devirsiz, b = s.devirli;
    const pick = (o, f) => JSON.stringify(f(o));
    const parts = {
      cari: [pick(a, o => o.cari[k]), pick(b, o => o.cari[k])],
      nakit: [pick(a, o => o.nakit.filter(r => r.startsWith(k + " "))), pick(b, o => o.nakit.filter(r => r.startsWith(k + " ")))],
      takvim: [pick(a, o => o.takvim.filter(r => r.startsWith(k + " "))), pick(b, o => o.takvim.filter(r => r.startsWith(k + " ")))],
    };
    for (const [n, [x, y]] of Object.entries(parts)) if (x !== y) (fark[`${ad} ${k} ${n}`] = { devirsiz: JSON.parse(x), devirli: JSON.parse(y) });
  }
  if (JSON.stringify(s.devirsiz.mizan) !== JSON.stringify(s.devirli.mizan)) fark[`${ad} mizan`] = { devirsiz: s.devirsiz.mizan, devirli: s.devirli.mizan };
  if (JSON.stringify(s.devirsiz.ozet) !== JSON.stringify(s.devirli.ozet)) fark[`${ad} ozet`] = { devirsiz: s.devirsiz.ozet, devirli: s.devirli.ozet };
}
console.log(JSON.stringify({ root: ROOT, tz: process.env.TZ, log, parca: parca.map(r => [adById[r.account_id], r.id.replace(/^devir-\d{4}-supheli-[^:]+/, ""), r.amount, r.due_date, r.date]), fark, once, son }, null, 1));
for (const side of [devirli, devirsiz]) await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
process.exit(0);
