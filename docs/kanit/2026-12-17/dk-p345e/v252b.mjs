// dk-p345e v252b — v252a'nın iki dosyasını (2.5.2 ile devredilmiş + devirsiz eşi) incelenen kodla (yeni / eski) açar. 2027 işlemleri iki dosyada aynı; 2027 ekranları; ikinci devir (31.12.2027)
// ve 2028 ekranları (eşte Dönem Kilidi K2). Ayrıca devredilmiş dosyanın ÜÇÜNCÜ kopyasında: Devri Yenile (düzeltmesiz, Bitir) → ekran → Geri Al → durum ve cümleler.
//   ROOT=<kod> KAYNAK=<v252a çıktısı> TZ=<tz> TMPDIR=... HUKUK_LICENSE_URL=http://127.0.0.1:9 node v252b.mjs
import path from "node:path";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { must, apiOf } = await imp("test/banka-210-ortak.mjs");
const { loginAdmin, startTestServer } = await imp("test/helpers.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { yenileBekle } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { startGeriAl, waitUndo } = await imp("test/fixtures/devir-d4c1-ortak.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");
const NOW2 = { time: "2028-01-05T10:00:00+03:00", fixed: true };
const kaynak = JSON.parse(readFileSync(process.env.KAYNAK, "utf8"));
const ids = kaynak.ids;
const ADLAR = kaynak.adlar;
const ac = async (dataDir, backupDir) => {
  const root = mkdtempSync(path.join(tmpdir(), "dkp345e-v252b-"));
  const d = path.join(root, "data");
  cpSync(dataDir, d, { recursive: true });
  const b = path.join(root, "backups");
  try { cpSync(backupDir, b, { recursive: true }); } catch {}
  const server = await startTestServer({ dataDir: d, backupDir: b, now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  return { server, api: apiOf(await loginAdmin(server)) };
};
const tahsil = (api, planId, amount, date, extra = {}) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: String(amount), date, method: "cash", cashForce: true, ...extra });
const iade = (api, planId, amount, date) => api.post(`/api/workspace/plans/${planId}/entries`, { kind: "out", amount: String(amount), date, method: "cash", cashForce: true });
const itemOf = async (api, planId, due) => ((await must("kart", api.get(`/api/workspace/plans/${planId}`))).items || []).find(i => i.dueDate === due);
async function isle(api) {
  const log = [];
  const step = async (label, p) => { const r = await p; log.push([label, r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""]); return r.data; };
  await step("E1 kart 400", tahsil(api, ids.E1kart, 400, "2027-01-03"));
  await step("E2 kart 400", tahsil(api, ids.E2kart, 400, "2027-01-03"));
  await step("E3 bağlı 1. taksit 400", tahsil(api, ids.E3kart, 400, "2027-01-03", { itemId: (await itemOf(api, ids.E3kart, "2026-11-20"))?.id }));
  await step("E3 iade 400", iade(api, ids.E3kart, 400, "2027-01-04"));
  await step("E4 kart 400", tahsil(api, ids.E4kart, 400, "2027-01-03"));
  await step("E5 bağlı 2. taksit 300", tahsil(api, ids.E5kart, 300, "2027-01-03", { itemId: (await itemOf(api, ids.E5kart, "2027-01-20"))?.id }));
  await step("E5 iade 600", iade(api, ids.E5kart, 600, "2027-01-04"));
  const i6 = await itemOf(api, ids.E6kart, "2026-11-20");
  await step("E6 1. taksit 600", api.put(`/api/workspace/plans/${ids.E6kart}/items/${i6?.id}`, { dueDate: "2026-11-20", amount: "600", rowVersion: i6?.rowVersion }));
  await step("E6 yeni taksit 400 (05.12.2026)", api.post(`/api/workspace/plans/${ids.E6kart}/items`, { dueDate: "2026-12-05", amount: "400" }));
  await step("E6 kart 300", tahsil(api, ids.E6kart, 300, "2027-01-03"));
  await step("E7 bağlı 2. taksit 500", tahsil(api, ids.E7kart, 500, "2027-01-03", { itemId: (await itemOf(api, ids.E7kart, "2026-10-20"))?.id }));
  await step("E7 iade 500", iade(api, ids.E7kart, 500, "2027-01-04"));
  return log;
}
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const kurus = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Math.round(Number(t) * 100) : 0; };
const tl = v => Math.round(Number(v || 0) * 100) / 100;
async function oku(api, from) {
  const ay = await must("yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const na = await must("Nakit Akış", api.get(`/api/workspace/overview/nakit-akisi?from=${from}&to=${from.slice(0, 4)}-06-30&overdue=1`));
  const nakitSatir = [...(na.rows || []), ...(na.overdue?.items || na.overdue?.rows || (Array.isArray(na.overdue) ? na.overdue : []))];
  const yil = from.slice(0, 4);
  const miz = (await hesapMizani(api, `${yil}-01-01`, `${yil}-12-31`)).rows;
  const out = { ozet: ay.summary, mizan: Object.fromEntries(["120", "128", "129"].map(c => [c, miz[c]?.balance ?? null])), cari: {} };
  for (const [k, ad] of Object.entries(ADLAR)) {
    const row = ay.rows.find(r => r[0] === ad);
    const card = await must("cari", api.get(`/api/workspace/accounts/${ids[k]}`));
    const p = await must("kart", api.get(`/api/workspace/plans/${ids[`${k}kart`]}`));
    const pl = p.plan || p;
    out.cari[k] = { dilim: row ? SUTUN.map(h => kurus(row[ay.headers.indexOf(h)]) / 100) : null, cari: [tl(card.totals?.balance), tl(card.totals?.overdueDebt)], kart: [tl(pl.totals?.paid ?? pl.paid), tl(pl.totals?.remaining ?? pl.remaining)], taksit: (p.items || []).map(i => `${i.dueDate} ${tl(i.amount)} ${tl(i.paid)} ${tl(i.remaining)}`), nakit: nakitSatir.filter(x => String(x.party).startsWith(`${k} `)).map(x => `${x.date} ${tl(x.amount)}`).sort() };
  }
  return out;
}
const fark = (a, b) => Object.fromEntries(Object.keys(ADLAR).map(k => [k, Object.fromEntries(["dilim", "cari", "kart", "taksit", "nakit"].filter(f => JSON.stringify(a.cari[k][f]) !== JSON.stringify(b.cari[k][f])).map(f => [f, { esi: a.cari[k][f], devirli: b.cari[k][f] }]))]).filter(([, v]) => Object.keys(v).length));
const parcalar = (side, yil) => side.server.app.store.all(`SELECT account_id, id, amount, due_date FROM account_entries WHERE id LIKE 'devir-${yil}-%' AND (id LIKE '%supheli%') ORDER BY id`).map(r => [Object.entries(ids).find(([, v]) => v === r.account_id)?.[0], r.id.replace(/supheli-[^:]+/, "supheli-*").replace(/t\.[^:]+$/, "t"), r.amount, r.due_date]).sort();
async function devirYap(api, cutoff) {
  const started = await must("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff, option: "borc-alacak" }));
  let preview;
  for (let i = 0; i < 1200 && !preview; i += 1) { const job = await must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`)); if (job.state !== "running") preview = job; else await new Promise(r => setTimeout(r, 50)); }
  const go = await api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff, option: "borc-alacak", previewId: preview?.id });
  if (go.status !== 200) return { job: { state: `uygula ${go.status}`, nedenler: go.data }, preview };
  for (let i = 0; i < 6000; i += 1) { const job = (await api.get(`/api/admin/devir/uygula/${go.data.id}`)).data; if (job.state !== "running") return { job, preview }; await new Promise(r => setTimeout(r, 25)); }
  return { job: { state: "bitmedi" }, preview };
}
const sonuc = { root: ROOT, tz: process.env.TZ };
let esi = await ac(kaynak.twinData, kaynak.twinBackup);
await must("eş kilit K", esi.api.put("/api/admin/period-lock", { lockedUntil: K, force: true }));
let dev = await ac(kaynak.dataDir, kaynak.backupDir);
sonuc.log = { esi: await isle(esi.api), devirli: await isle(dev.api) };
const e27 = await oku(esi.api, "2027-01-05");
const d27 = await oku(dev.api, "2027-01-05");
sonuc.y27 = { esi: e27, devirli: d27, fark: fark(e27, d27), ozet: JSON.stringify(e27.ozet) === JSON.stringify(d27.ozet) ? "aynı" : { esi: e27.ozet, devirli: d27.ozet }, mizan: JSON.stringify(e27.mizan) === JSON.stringify(d27.mizan) ? "aynı" : { esi: e27.mizan, devirli: d27.mizan } };
// İkinci devir
const esi2 = await restart(esi, { now: NOW2 });
const dev1 = await restart(dev, { now: NOW2 });
const d2 = await devirYap(dev1.api, "2027-12-31");
sonuc.devir2 = { durum: d2.job.state, durdurur: d2.preview?.result?.onDenetim?.durdurur || [], nedenler: d2.job.nedenler || null };
const dev2 = d2.job.state === "done" ? await restart(dev1, { now: NOW2 }) : dev1;
sonuc.parca2 = parcalar(dev2, 2027);
await must("eş kilit K2", esi2.api.put("/api/admin/period-lock", { lockedUntil: "2027-12-31", force: true }));
const e28 = await oku(esi2.api, "2028-01-05");
const d28 = await oku(dev2.api, "2028-01-05");
sonuc.y28 = { esi: e28, devirli: d28, fark: fark(e28, d28), ozet: JSON.stringify(e28.ozet) === JSON.stringify(d28.ozet) ? "aynı" : { esi: e28.ozet, devirli: d28.ozet }, mizan: JSON.stringify(e28.mizan) === JSON.stringify(d28.mizan) ? "aynı" : { esi: e28.mizan, devirli: d28.mizan } };
// Üçüncü kopya: Devri Yenile (düzeltmesiz) → Geri Al.
let y = await ac(kaynak.dataDir, kaynak.backupDir);
sonuc.parcaOnce = parcalar(y, 2026);
const yOnce = await oku(y.api, "2027-01-05");
const started = await y.api.post("/api/admin/devir/yenile", { company: "sirket-001", gerekce: "Denetim", uyari: true });
sonuc.yenileBasla = [started.status, JSON.stringify(started.data).slice(0, 400)];
if (started.status === 200) {
  let job = started.data.state === "oturum" ? started.data : await yenileBekle(y.api, started.data.id, item => item.state !== "running");
  sonuc.yenileOturum = [job.state, JSON.stringify(job.nedenler || "").slice(0, 800)];
  if (job.state === "oturum") {
    const b = await y.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
    sonuc.bitir = [b.status, JSON.stringify(b.data).slice(0, 300)];
    const r = await yenileBekle(y.api, job.id);
    sonuc.yenile = { state: r.state, nedenler: r.nedenler ? JSON.stringify(r.nedenler).slice(0, 1500) : null };
    if (r.state === "done") y = await restart(y);
  }
}
sonuc.parcaYenile = parcalar(y, 2026);
const ySonra = await oku(y.api, "2027-01-05");
sonuc.yenileFark = fark(yOnce, ySonra);
const info = await y.api.get("/api/admin/devir/geri-al/on-bilgi?company=sirket-001");
sonuc.geriAlOnBilgi = [info.status, JSON.stringify(info.data?.nedenler || "").slice(0, 800), info.data?.sonrakiKayit?.toplam];
const g = await startGeriAl(y.api, { kayitSayisi: info.data?.sonrakiKayit?.toplam ?? 0 });
sonuc.geriAlBasla = [g.status, JSON.stringify(g.data).slice(0, 400)];
if (g.status === 200) { const j = await waitUndo(y.api, g.data.id); sonuc.geriAl = { state: j.state, nedenler: j.nedenler ? JSON.stringify(j.nedenler).slice(0, 800) : null }; }
console.log(JSON.stringify(sonuc, null, 1));
process.exit(0);
