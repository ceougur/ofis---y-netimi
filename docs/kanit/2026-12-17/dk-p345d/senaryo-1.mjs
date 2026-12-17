// dk-p345c senaryo-1 — dar kontrol betiği (yalnız okur / yazar: geçici test dosyaları). Kullanım:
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
  R1: "R1 Tahsilat Sonra Iade",
  R2: "R2 Kismi Iade",
  R3: "R3 Tahsilat Silinen",
  R4: "R4 Tahsilat Duzenlenen",
  R5: "R5 Fatura Parcasi Ayni Vade",
  R6: "R6 Bagli Ikinci Taksit Asan",
  R7: "R7 Bagli Tasinan Taksit",
  R8: "R8 Iki Tahsilat",
  R9: "R9 Bagsiz Kapanan Kart Fatura Supheli",
  RA: "RA Fatura Erken Vade Bagsiz",
};
const kart = async (api, label, accountId, registeredOn, total, items) => {
  const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  return id;
};
async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
  for (const k of Object.keys(ADLAR)) ids[k] = await cari(api, ADLAR[k]);
  // R1–R4, R8: kart 2.000 (01.10; 20.11.2026 / 20.01.2027), şüpheli 1.000 (10.12) — girdinin C örneği.
  for (const k of ["R1", "R2", "R3", "R4", "R8"]) ids[`${k}kart`] = await kart(api, `${k} kart`, ids[k], "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // R5: kart 1.000 (01.09; 20.11 tek taksit) + satış faturası 1.000 (01.10, vade 20.11), şüpheli 1.500 (10.12).
  ids.R5kart = await kart(api, "R5 kart", ids.R5, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-02-20", 1000]]);
  await inv(api, "R5 satış", { kind: "sale", accountId: ids.R5, issueDate: "2026-10-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } });
  // R6 / R7: kart 3.000 (01.09; 20.09 / 20.10 / 20.11.2027 ... ) — şüpheli 2.000 iki taksit.
  for (const k of ["R6", "R7"]) ids[`${k}kart`] = await kart(api, `${k} kart`, ids[k], "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2027-02-20", 1000]]);
  // R9: kart 2.000 (01.09; 20.11 / 20.01.2027); satış faturası 1.000 (01.10 vade 20.11); K'de bağsız 1.000 (01.12) kartın 1. taksitini kapatır; şüpheli 1.000 (10.12) faturada.
  ids.R9kart = await kart(api, "R9 kart", ids.R9, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  await inv(api, "R9 satış", { kind: "sale", accountId: ids.R9, issueDate: "2026-10-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } });
  await must("R9 bağsız", api.post(`/api/workspace/accounts/${ids.R9}/entries`, { kind: "in", amount: "1000", date: "2026-12-01", method: "cash", cashForce: true }));
  // RA (1-b): kart 2.000 (01.09; 20.12 / 20.01.2027), şüpheli 1.000 (10.12) → parça vadesi 20.12; şüpheliden SONRA doğan satış faturası 500 (15.12, vade 15.12 — parçadan ERKEN vadeli, şüphesiz).
  ids.RAkart = await kart(api, "RA kart", ids.RA, "2026-09-01", 2000, [["2026-12-20", 1000], ["2027-01-20", 1000]]);
  for (const [k, t] of [["R1", 1000], ["R2", 1000], ["R3", 1000], ["R4", 1000], ["R8", 1000], ["R5", 1500], ["R6", 2000], ["R7", 2000], ["R9", 1000], ["RA", 1000]])
    await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  await inv(api, "RA satış", { kind: "sale", accountId: ids.RA, issueDate: "2026-12-15", lines: hizmet(500), payment: { ...open, dueDate: "2026-12-15" } });
  for (const k of ["R6", "R7"]) {
    const p = await must("kart oku", api.get(`/api/workspace/plans/${ids[`${k}kart`]}`));
    const items = p.items || p.plan?.items || [];
    ids[`${k}i2`] = items.find(i => i.dueDate === "2026-10-20")?.id;
    ids[`${k}i3`] = items.find(i => i.dueDate === "2027-02-20")?.id;
  }
  return ids;
}
const pay = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
async function sonra(api, ids, log) {
  const step = async (label, promise) => { const r = await promise; log.push([label, r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""]); return r.data; };
  await step("R1 tahsilat 400", pay(api, ids.R1kart, 400, "2027-01-03"));
  await step("R1 iade 400", api.post(`/api/workspace/plans/${ids.R1kart}/entries`, { kind: "out", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
  await step("R2 tahsilat 1300", pay(api, ids.R2kart, 1300, "2027-01-03", { overpay: true }));
  await step("R2 iade 500", api.post(`/api/workspace/plans/${ids.R2kart}/entries`, { kind: "out", amount: "500", date: "2027-01-04", method: "cash", cashForce: true }));
  const r3 = await step("R3 tahsilat 400", pay(api, ids.R3kart, 400, "2027-01-03"));
  const r3id = r3?.entryId;
  await step("R3 sil", api.del(`/api/workspace/plans/${ids.R3kart}/entries/${r3id}`));
  const r4 = await step("R4 tahsilat 700", pay(api, ids.R4kart, 700, "2027-01-03"));
  const r4id = r4?.entryId;
  await step("R4 düzenle 300", api.put(`/api/workspace/plans/${ids.R4kart}/entries/${r4id}`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
  await step("R5 kart tahsilatı 600", pay(api, ids.R5kart, 600, "2027-01-03"));
  await step("R6 bağlı 2. taksit 1200", pay(api, ids.R6kart, 1200, "2027-01-03", { itemId: ids.R6i2, overpay: true }));
  await step("R7 bağlı 3. taksit 300", pay(api, ids.R7kart, 300, "2027-01-03", { itemId: ids.R7i3 }));
  await step("R8 tahsilat 300", pay(api, ids.R8kart, 300, "2027-01-02"));
  await step("R8 tahsilat 500", pay(api, ids.R8kart, 500, "2027-01-04"));
  await step("R9 kart tahsilatı 400", pay(api, ids.R9kart, 400, "2027-01-03"));
  await step("RA kart tahsilatı 300", pay(api, ids.RAkart, 300, "2027-01-03"));
}
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const tl = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Number(t) : 0; };
const adOf = s => Object.entries(ADLAR).find(([, v]) => String(s).startsWith(v))?.[0] || (String(s).match(/^(R[0-9A])\b/) || [])[1];
async function oku(side, ids) {
  const api = side.api;
  const ay = await must("yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const out = { cari: {}, nakit: [], takvim: [], geciken: [], kartlar: {} };
  for (const [k, ad] of Object.entries(ADLAR)) {
    const row = ay.rows.find(r => r[0] === ad);
    const card = await must("cari", api.get(`/api/workspace/accounts/${ids[k]}`));
    out.cari[k] = { dilim: row ? SUTUN.map(h => tl(row[ay.headers.indexOf(h)])) : null, bakiye: Number(card.totals?.balance ?? card.balance), gecikmis: Number(card.totals?.overdueDebt) };
    if (ids[`${k}kart`]) {
      const p = await must("kart", api.get(`/api/workspace/plans/${ids[`${k}kart`]}`));
      const pl = p.plan || p;
      out.kartlar[k] = { paid: pl.paid ?? pl.totals?.paid, remaining: pl.remaining ?? pl.totals?.remaining, items: (p.items || pl.items || []).map(i => `${i.dueDate} ${i.amount} ${i.paid ?? ""} ${i.remaining ?? i.left ?? ""} ${i.status ?? ""}`) };
    }
  }
  out.ozet = ay.summary;
  const na = await must("nakit", api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  const akis = list => (list || []).map(r => [adOf(r.party), r]).filter(([k]) => k).map(([k, r]) => `${k} ${r.party} ${r.date} ${r.amount} ${r.source || ""} ${r.label || ""}`);
  out.nakit = [...akis(na.rows), ...akis(na.overdue?.items || na.overdue?.rows || na.overdue)].sort();
  const du = await must("takvim", api.get("/api/workspace/dues"));
  out.takvim = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])].map(i => [JSON.stringify(i).match(/"(R[0-9A]) /)?.[1], i]).filter(([k]) => k)
    .map(([k, i]) => `${k} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.label || i.title || ""} ${i.kind || i.type || ""}`).sort();
  const gt = await must("geciken", api.get("/api/workspace/report-center/geciken-taksitler"));
  out.geciken = (gt.rows || []).filter(r => /^R[0-9A]/.test(String(r[0] ?? "") + String(r[1] ?? ""))).map(r => r.join(" | "));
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
