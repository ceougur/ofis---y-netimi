// dk-p345c senaryo-3 (2.5.2 ile devredilmiş dosya: MODE=uret ROOT=v2.5.2 → db; MODE=oku ROOT=yeni|eski) — dar kontrol betiği (yalnız okur / yazar: geçici test dosyaları). Kullanım:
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

const { startTestServer, loginAdmin } = await imp("test/helpers.mjs");
const { apiOf } = await imp("test/banka-210-ortak.mjs");
import { mkdirSync, copyFileSync, writeFileSync, readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const inv = (api, label, body) => must(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
const cari = async (api, name) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const hizmet = unitPrice => [{ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate: 0 }];
const ADLAR = {
  V1: "V1 Kismi Supheli Taksit",
  V2: "V2 Supheli Taksite Tahsilat",
  V3: "V3 Ayni Vadeli Iki Kart",
  V4: "V4 Iki Borc Yaz",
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
  ids.V1kart = await kart(api, "V1 kart", ids.V1, "2026-09-01", 3000, [["2026-09-20", 1000], ["2026-10-20", 1000], ["2026-11-20", 1000]]);
  await must("V1 tahsilat", api.post(`/api/workspace/plans/${ids.V1kart}/entries`, { kind: "in", amount: "500", date: "2026-09-25", method: "cash", cashForce: true }));
  ids.V2kart = await kart(api, "V2 kart", ids.V2, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  ids.V3x = await kart(api, "V3 X kart", ids.V3, "2026-09-01", 1000, [["2026-11-20", 1000]]);
  ids.V3y = await kart(api, "V3 Y kart", ids.V3, "2026-10-01", 1000, [["2026-11-20", 1000]]);
  await must("V4 Borç Yaz 1", api.post(`/api/workspace/accounts/${ids.V4}/entries`, { kind: "debt", amount: "1000", date: "2026-08-20", note: "Borç Dekontu", similarOk: true }));
  await must("V4 Borç Yaz 2", api.post(`/api/workspace/accounts/${ids.V4}/entries`, { kind: "debt", amount: "1000", date: "2026-11-20", note: "Borç Dekontu 2", similarOk: true }));
  for (const [k, t] of [["V1", 2000], ["V2", 1000], ["V3", 1000], ["V4", 1500]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  return ids;
}
async function sonra(api, ids, log) {
  const step = async (label, promise) => { const r = await promise; log.push([label, r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""]); return r.data; };
  await step("V1 bağsız 300", api.post(`/api/workspace/accounts/${ids.V1}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
  await step("V2 taksit tahsilatı 400", api.post(`/api/workspace/plans/${ids.V2kart}/entries`, { kind: "in", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
  await step("V3 Y taksit tahsilatı 300", api.post(`/api/workspace/plans/${ids.V3y}/entries`, { kind: "in", amount: "300", date: "2027-01-04", method: "cash", cashForce: true }));
  await step("V4 bağsız 300", api.post(`/api/workspace/accounts/${ids.V4}/entries`, { kind: "in", amount: "300", date: "2027-01-03", method: "cash", cashForce: true }));
}
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const tl = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Number(t) : 0; };
const adOf = s => Object.entries(ADLAR).find(([, v]) => String(s).startsWith(v))?.[0] || (String(s).match(/^(V[0-9])\b/) || [])[1];
async function oku(side, ids) {
  const api = side.api;
  const ay = await must("yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const out = { cari: {}, nakit: [], takvim: [], geciken: [], kartlar: {} };
  for (const [k, ad] of Object.entries(ADLAR)) {
    const row = ay.rows.find(r => r[0] === ad);
    const card = await must("cari", api.get(`/api/workspace/accounts/${ids[k]}`));
    out.cari[k] = { dilim: row ? SUTUN.map(h => tl(row[ay.headers.indexOf(h)])) : null, bakiye: Number(card.totals?.balance ?? card.balance), gecikmis: Number(card.totals?.overdueDebt) };
    for (const kk of [`${k}kart`, `${k}x`, `${k}y`]) if (ids[kk]) {
      const p = await must("kart", api.get(`/api/workspace/plans/${ids[kk]}`));
      const pl = p.plan || p;
      out.kartlar[kk] = { paid: pl.paid ?? pl.totals?.paid, remaining: pl.remaining ?? pl.totals?.remaining, items: (p.items || pl.items || []).map(i => `${i.dueDate} ${i.amount} ${i.paid ?? ""} ${i.remaining ?? i.left ?? ""} ${i.status ?? ""}`) };
    }
  }
  out.ozet = ay.summary;
  const na = await must("nakit", api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
  const akis = list => (list || []).map(r => [adOf(r.party), r]).filter(([k]) => k).map(([k, r]) => `${k} ${r.party} ${r.date} ${r.amount} ${r.source || ""} ${r.label || ""}`);
  out.nakit = [...akis(na.rows), ...akis(na.overdue?.items || na.overdue?.rows || na.overdue)].sort();
  const du = await must("takvim", api.get("/api/workspace/dues"));
  out.takvim = [...(du.items || []), ...(du.overdue || []), ...(du.rows || [])].map(i => [JSON.stringify(i).match(/"(V[0-9]) /)?.[1], i]).filter(([k]) => k)
    .map(([k, i]) => `${k} ${i.date || i.dueDate || ""} ${i.amount ?? ""} ${i.label || i.title || ""} ${i.kind || i.type || ""}`).sort();
  const gt = await must("geciken", api.get("/api/workspace/report-center/geciken-taksitler"));
  out.geciken = (gt.rows || []).filter(r => /^V[0-9]/.test(String(r[0] ?? "") + String(r[1] ?? ""))).map(r => r.join(" | "));
  const miz = (await hesapMizani(api, "2027-01-01", "2027-12-31")).rows;
  out.mizan = Object.fromEntries(["120", "128", "129", "100"].map(c => [c, miz[c]?.balance ?? null]));
  return out;
}
const DIR = "/root/destek-ortam/dk-p345c/v252-veri";
if (process.env.MODE === "uret") {
  mkdirSync(DIR, { recursive: true });
  const devirsiz = await boot({ now: NOW });
  const ids = await veri(devirsiz.api);
  const devirli = await devirliKur(devirsiz, { K, now: NOW });
  await must("kilit", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
  const base = path.basename(devirsiz.server.app.config.dbPath);
  for (const [ad, side] of [["devirsiz", devirsiz], ["devirli", devirli]]) side.server.app.db.exec(`VACUUM INTO '${path.join(DIR, ad + ".db")}'`);
  const parca = devirli.store.all("SELECT account_id, id, amount, due_date, date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY account_id, id");
  writeFileSync(path.join(DIR, "ids.json"), JSON.stringify({ ids, base, parca }));
  console.log(JSON.stringify({ base, parca }));
  process.exit(0);
}
const meta = JSON.parse(readFileSync(path.join(DIR, "ids.json"), "utf8"));
const ids = meta.ids;
const ac = async ad => {
  const root = mkdtempSync(path.join(tmpdir(), `v252-${ad}-`));
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  copyFileSync(path.join(DIR, ad + ".db"), path.join(dataDir, meta.base));
  const server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  return { server, api: apiOf(await loginAdmin(server)) };
};
const devirsiz = await ac("devirsiz");
const devirli = await ac("devirli");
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
console.log(JSON.stringify({ root: ROOT, tz: process.env.TZ, log, parca: meta.parca, fark, once, son }, null, 1));
for (const side of [devirli, devirsiz]) await (side.server.app?.close?.() ?? side.server.close?.())?.catch?.(() => {});
process.exit(0);
