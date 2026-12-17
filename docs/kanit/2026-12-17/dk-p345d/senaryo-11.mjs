// dk-p345d senaryo-11 (senaryo-6 verisi; KOMŞULAR: WhatsApp gönderim listesi (hedefler, gecikmiş / taksit olguları) ve kart özeti — kendi verim: bağlı + iade, bağlı tam, iki kart aynı vade, kart + Borç Yaz + fatura, kısmen ödenmiş + kısmen şüpheli, yaşlandırma kuyruk kalanı) — dar kontrol betiği (yalnız okur / yazar: geçici test dosyaları). Kullanım:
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
  Y1: "Y1 Bagli Sonra Iade",
  Y2: "Y2 Bagli Tam Supheli Taksit",
  Y3: "Y3 Iki Kart Ayni Vade Fatura",
  Y4: "Y4 Kart BorcYaz Fatura",
  Y5: "Y5 Kismen Odenmis Kismen Supheli",
  Y6: "Y6 Fatura Parca Eski Kalem",
  Y7: "Y7 Kart Parca Eski Kalem",
  Y8: "Y8 Bagli Duzenle Sil",
  Y9: "Y9 Bagli Ikinci Taksit Sonra Iade",
};
const kart = async (api, label, accountId, registeredOn, total, items) => {
  const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  return id;
};
const itemOf = async (api, planId, due) => { const p = await must("kart oku", api.get(`/api/workspace/plans/${planId}`)); return (p.items || p.plan?.items || []).find(i => i.dueDate === due)?.id; };
async function veri(api) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  for (const k of Object.keys(ADLAR)) ids[k] = await cari(api, ADLAR[k]);
  for (const k of ["Y1", "Y2", "Y8"]) ids[`${k}kart`] = await kart(api, `${k} kart`, ids[k], "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  // Y9: üç taksit, şüpheli iki taksit (parçalar 20.09 / 20.10); 2. taksite bağlı 500 sonra iade 500.
  ids.Y9kart = await kart(api, "Y9 kart", ids.Y9, "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2027-02-20", 1000]]);
  // Y3: kart A 1.000 (20.11), kart B 1.000 (20.11), fatura 1.000 (vade 20.11); şüpheli 1.500.
  ids.Y3kart = await kart(api, "Y3 kart A", ids.Y3, "2026-09-01", 1000, [["2026-11-20", 1000]]);
  ids.Y3kartB = await kart(api, "Y3 kart B", ids.Y3, "2026-09-02", 1000, [["2026-11-20", 1000]]);
  await inv(api, "Y3 satış", { kind: "sale", accountId: ids.Y3, issueDate: "2026-10-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } });
  // Y4: Borç Yaz 500 (01.10), kart 1.000 (20.11 / 20.02.2027 1.000), fatura 1.000 (vade 20.11); şüpheli 2.000.
  await must("Y4 borç", api.post(`/api/workspace/accounts/${ids.Y4}/entries`, { kind: "debt", amount: "500", date: "2026-10-01", note: "Borç" }));
  ids.Y4kart = await kart(api, "Y4 kart", ids.Y4, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-02-20", 1000]]);
  await inv(api, "Y4 satış", { kind: "sale", accountId: ids.Y4, issueDate: "2026-10-01", lines: hizmet(1000), payment: { ...open, dueDate: "2026-11-20" } });
  // Y5: kart 2.000 (20.11 / 20.01.2027); K'de 1. taksite bağlı 300 (25.11); şüpheli 1.000.
  ids.Y5kart = await kart(api, "Y5 kart", ids.Y5, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  ids.Y5i1 = await itemOf(api, ids.Y5kart, "2026-11-20");
  await must("Y5 K bağlı 300", api.post(`/api/workspace/plans/${ids.Y5kart}/entries`, { kind: "in", amount: "300", date: "2026-11-25", method: "cash", cashForce: true, itemId: ids.Y5i1 }));
  // Y6: fatura F1 1.000 (01.10, vade 10.01.2027) şüpheli 1.000; şüpheliden sonra F2 500 (15.12, vade 15.12) — parçadan eski açık kalem.
  await inv(api, "Y6 F1", { kind: "sale", accountId: ids.Y6, issueDate: "2026-10-01", lines: hizmet(1000), payment: { ...open, dueDate: "2027-01-10" } });
  // Y7: kart 1.000 (01.10; tek taksit 10.01.2027) şüpheli 1.000; şüpheliden sonra F2 500 (15.12, vade 15.12).
  ids.Y7kart = await kart(api, "Y7 kart", ids.Y7, "2026-10-01", 1000, [["2027-01-10", 1000]]);
  for (const [k, t] of [["Y1", 1000], ["Y2", 1000], ["Y8", 1000], ["Y9", 2000], ["Y3", 1500], ["Y4", 2000], ["Y5", 1000], ["Y6", 1000], ["Y7", 1000]])
    await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  for (const k of ["Y6", "Y7"]) await inv(api, `${k} F2`, { kind: "sale", accountId: ids[k], issueDate: "2026-12-15", lines: hizmet(500), payment: { ...open, dueDate: "2026-12-15" } });
  for (const k of ["Y1", "Y2", "Y8"]) ids[`${k}i1`] = await itemOf(api, ids[`${k}kart`], "2026-11-20");
  ids.Y9i2 = await itemOf(api, ids.Y9kart, "2026-10-20");
  return ids;
}
const pay = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
async function sonra(api, ids, log) {
  const step = async (label, promise) => { const r = await promise; log.push([label, r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""]); return r.data; };
  await step("Y1 bağlı 1. taksit 400", pay(api, ids.Y1kart, 400, "2027-01-03", { itemId: ids.Y1i1 }));
  await step("Y1 iade 400", api.post(`/api/workspace/plans/${ids.Y1kart}/entries`, { kind: "out", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
  await step("Y2 bağlı 1. taksit 1000 (overpay YOK)", pay(api, ids.Y2kart, 1000, "2027-01-03", { itemId: ids.Y2i1 }));
  await step("Y3 kart B tahsilatı 300", pay(api, ids.Y3kartB, 300, "2027-01-03"));
  await step("Y3 kart A tahsilatı 200", pay(api, ids.Y3kart, 200, "2027-01-03"));
  await step("Y4 kart tahsilatı 600", pay(api, ids.Y4kart, 600, "2027-01-03"));
  await step("Y4 bağsız 300", api.post(`/api/workspace/accounts/${ids.Y4}/entries`, { kind: "in", amount: "300", date: "2027-01-04", method: "cash", cashForce: true }));
  await step("Y5 bağlı 1. taksit 500", pay(api, ids.Y5kart, 500, "2027-01-03", { itemId: ids.Y5i1 }));
  await step("Y6 bağsız 300", api.post(`/api/workspace/accounts/${ids.Y6}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
  await step("Y7 bağsız 300", api.post(`/api/workspace/accounts/${ids.Y7}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
  const y8 = await step("Y8 bağlı 1. taksit 600", pay(api, ids.Y8kart, 600, "2027-01-02", { itemId: ids.Y8i1 }));
  await step("Y8 düzenle 1200 overpay", api.put(`/api/workspace/plans/${ids.Y8kart}/entries/${y8?.entryId}`, { kind: "in", amount: "1200", date: "2027-01-02", method: "cash", cashForce: true, itemId: ids.Y8i1, overpay: true }));
  await step("Y9 bağlı 2. taksit 500", pay(api, ids.Y9kart, 500, "2027-01-03", { itemId: ids.Y9i2 }));
  await step("Y9 iade 500", api.post(`/api/workspace/plans/${ids.Y9kart}/entries`, { kind: "out", amount: "500", date: "2027-01-04", method: "cash", cashForce: true }));
}
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const tl = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Number(t) : 0; };
const adOf = s => Object.entries(ADLAR).find(([, v]) => String(s).startsWith(v))?.[0] || (String(s).match(/^(Y[0-9A])\b/) || [])[1];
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
  const wa = await api.post("/api/workspace/whatsapp/targets", { kind: "message", ids: Object.keys(ADLAR).map(k => ids[k]) });
  const strip = v => JSON.stringify(v).replace(/account-[0-9a-f-]+/g, m => Object.entries(ids).find(([, id]) => id === m)?.[0] || "acc").replace(/plan-[0-9a-f-]+/g, "plan").replace(/item-[0-9a-f-]+/g, "item");
  out.wa = [wa.status, ...(wa.data?.recipients || []).map(r => `${Object.entries(ids).find(([, id]) => id === r.id)?.[0]} bakiye=${r.balance} next=${JSON.stringify(r.next)} overdue=${JSON.stringify(r.overdue)} son=${JSON.stringify(r.lastPayment)}`)];
  const na = await must("nakit", api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  const akis = list => (list || []).map(r => [adOf(r.party), r]).filter(([k]) => k).map(([k, r]) => `${k} ${r.party} ${r.date} ${r.amount} ${r.source || ""} ${r.label || ""}`);
  out.nakit = [...akis(na.rows), ...akis(na.overdue?.items || na.overdue?.rows || na.overdue)].sort();
  const du = await must("takvim", api.get("/api/workspace/dues"));
  out.takvim = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])].map(i => [JSON.stringify(i).match(/"(Y[0-9A]) /)?.[1], i]).filter(([k]) => k)
    .map(([k, i]) => `${k} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.label || i.title || ""} ${i.kind || i.type || ""}`).sort();
  const gt = await must("geciken", api.get("/api/workspace/report-center/geciken-taksitler"));
  out.geciken = (gt.rows || []).filter(r => /^Y[0-9A]/.test(String(r[0] ?? "") + String(r[1] ?? ""))).map(r => r.join(" | "));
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
