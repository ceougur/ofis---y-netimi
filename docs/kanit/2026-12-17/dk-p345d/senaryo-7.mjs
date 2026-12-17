// dk-p345d senaryo-7 — yeni parça kimliğiyle (kart payı `:<n>t.<taksit>`) devrin kendisi (takas), Devir Raporu (JSON / PDF / Excel), K sonrası karta tahsilat,
// Devri Yenile (Aralık düzeltmesiyle) ve Geri Al: devir durmadan geçiyor mu, parça kimlikleri, ekran sayıları devirsiz kâhinle aynı mı.
//   ROOT=<kod kopyası> TZ=<tz> TMPDIR=... HUKUK_LICENSE_URL=http://127.0.0.1:9 node senaryo-7.mjs > çıktı.json
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { boot, must } = await imp("test/banka-210-ortak.mjs");
const { K, NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { takas, restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { yenileBekle } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { onBilgi, startGeriAl, waitUndo } = await imp("test/fixtures/devir-d4c1-ortak.mjs");
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
const cari = async (api, name) => (await must(name, api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-01-01" }))).id;
const kart = async (api, label, accountId, registeredOn, total, items) => {
  const r = await must(label, api.post("/api/workspace/plans", { accountId, name: label, total: String(total), mode: "manual", registeredOn }));
  const id = r.id || r.plan?.id;
  for (const [dueDate, amount] of items) await must(`${label} taksit`, api.post(`/api/workspace/plans/${id}/items`, { dueDate, amount: String(amount) }));
  return id;
};
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const tl = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Number(t) : 0; };
async function veri(api, { duzeltme }) {
  const ids = {};
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
  ids.V1 = await cari(api, "V1 Kart Supheli");
  ids.V2 = await cari(api, "V2 Kart Fatura");
  ids.V1kart = await kart(api, "V1 kart", ids.V1, "2026-10-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  ids.V2kart = await kart(api, "V2 kart", ids.V2, "2026-09-01", 2000, [["2026-11-20", 1000], ["2027-01-20", 1000]]);
  await must("V2 satış", api.post("/api/workspace/invoices", { payment: { ...open, dueDate: "2026-11-20" }, force: true, cashForce: true, kind: "sale", accountId: ids.V2, issueDate: "2026-10-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }] }));
  for (const [k, t] of [["V1", 1000], ["V2", 1500]]) await must(`${k} şüpheli`, api.post(`/api/workspace/accounts/${ids[k]}/doubtful`, { amount: String(t), date: "2026-12-10", reason: "lawsuit", note: "Dava" }));
  if (duzeltme) await must("Aralık düzeltmesi (kâhin)", api.post(`/api/workspace/plans/${ids.V1kart}/entries`, { kind: "in", amount: "200", date: "2026-12-20", method: "cash", cashForce: true }));
  return ids;
}
async function oku(api, ids) {
  const ay = await must("yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const out = {};
  for (const k of ["V1", "V2"]) {
    const row = ay.rows.find(r => String(r[0]).startsWith(k + " "));
    const card = await must("cari", api.get(`/api/workspace/accounts/${ids[k]}`));
    const p = await must("kart", api.get(`/api/workspace/plans/${ids[`${k}kart`]}`));
    const pl = p.plan || p;
    out[k] = { dilim: row ? SUTUN.map(h => tl(row[ay.headers.indexOf(h)])) : null, bakiye: Number(card.totals?.balance), gecikmis: Number(card.totals?.overdueDebt), kart: `${pl.paid ?? pl.totals?.paid} / ${pl.remaining ?? pl.totals?.remaining}`, taksit: (p.items || pl.items || []).map(i => `${i.dueDate} ${i.paid} ${i.remaining}`) };
  }
  return out;
}
const pieces = (side, ids) => side.server.app.store.all("SELECT account_id, id, amount, due_date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id").map(r => [r.account_id === ids.V1 ? "V1" : "V2", r.id.replace(/supheli-[^:]+/, "supheli-*").replace(/item-[0-9a-f-]+/, "<taksit>"), r.amount, r.due_date]);
const sonuc = {};
// Kâhin: düzeltme devirden ÖNCE, devirsiz dosyada 2027 tahsilatı.
const ref = await boot({ now: NOW });
const refIds = await veri(ref.api, { duzeltme: true });
await must("kâhin 2027 tahsilat", ref.api.post(`/api/workspace/plans/${refIds.V1kart}/entries`, { kind: "in", amount: "400", date: "2027-01-03", method: "cash", cashForce: true }));
sonuc.kahin = await oku(ref.api, refIds);
// Devirli: devir (takas, yerinde) → rapor → 2027 tahsilat → Devri Yenile (Aralık düzeltmesi oturumda) → Bitir → Geri Al.
const side0 = await boot({ now: NOW });
const ids = await veri(side0.api, { duzeltme: false });
const done = await takas(side0.api, {});
let side = await restart(side0);
sonuc.devir = { state: done.job.state, nedenler: done.job.nedenler || null, onDenetim: JSON.stringify(done.preview?.result?.onDenetim || "").slice(0, 600) };
sonuc.parcaDevir = pieces(side, ids);
const rapor = await side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026");
sonuc.rapor = { status: rapor.status, supheli: JSON.stringify(rapor.data).match(/Şüpheli Alacak[^"]{0,200}/g), kalemler: JSON.stringify(rapor.data).match(/[^"]{0,120}Kalemler:[^"]{0,200}/g) };
for (const ext of ["pdf", "xlsx"]) { const r = await side.api.get(`/api/admin/devir/rapor.${ext}?company=sirket-001&year=2026`); sonuc[`rapor_${ext}`] = r.status; }
await must("2027 tahsilat", side.api.post(`/api/workspace/plans/${ids.V1kart}/entries`, { kind: "in", amount: "400", date: "2027-01-03", method: "cash", cashForce: true }));
sonuc.devirliOnce = await oku(side.api, ids);
const started = await side.api.post("/api/admin/devir/yenile", { company: "sirket-001", gerekce: "Aralık düzeltmesi", uyari: true });
sonuc.yenileBasla = [started.status, JSON.stringify(started.data).slice(0, 300)];
let job = started.data.state === "oturum" ? started.data : await yenileBekle(side.api, started.data.id, item => item.state !== "running");
sonuc.yenileOturum = [job.state, JSON.stringify(job.nedenler || "").slice(0, 600)];
if (job.state === "oturum") {
  const url = `/api/workspace/plans/${ids.V1kart}/entries?hofArchive=2026&yenile=${job.id}`;
  const d = await side.api.post(url, { kind: "in", amount: "200", date: "2026-12-20", method: "cash", cashForce: true });
  sonuc.duzeltme = [d.status, JSON.stringify(d.data).slice(0, 200)];
  const b = await side.api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {});
  sonuc.bitirBasla = [b.status, JSON.stringify(b.data).slice(0, 200)];
  const r = await yenileBekle(side.api, job.id);
  sonuc.yenile = { state: r.state, nedenler: r.nedenler ? JSON.stringify(r.nedenler).slice(0, 1500) : null };
  if (r.state === "done") side = await restart(side);
  sonuc.parcaYenile = pieces(side, ids);
  sonuc.devirliYenile = await oku(side.api, ids);
}
const info = await side.api.get("/api/admin/devir/geri-al/on-bilgi?company=sirket-001");
sonuc.geriAlOnBilgi = [info.status, JSON.stringify(info.data?.nedenler || "").slice(0, 600), info.data?.sonrakiKayit?.toplam];
const g = await startGeriAl(side.api, { kayitSayisi: info.data?.sonrakiKayit?.toplam ?? 0 });
sonuc.geriAlBasla = [g.status, JSON.stringify(g.data).slice(0, 300)];
if (g.status === 200) { const j = await waitUndo(side.api, g.data.id); sonuc.geriAl = { state: j.state, nedenler: j.nedenler ? JSON.stringify(j.nedenler).slice(0, 800) : null }; if (j.state === "done") { side = await restart(side); sonuc.geriAlSonra = await oku(side.api, ids); sonuc.parcaGeriAl = pieces(side, ids); } }
console.log(JSON.stringify({ root: ROOT, tz: process.env.TZ, sonuc }, null, 1));
for (const s of [side, ref]) await s.server.app.close().catch(() => {});
process.exit(0);
