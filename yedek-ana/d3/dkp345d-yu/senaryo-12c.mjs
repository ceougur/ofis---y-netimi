// dk-p345d senaryo-12c — (12b + İKİNCİ DEVRİN UYGULANMASI ve 2028 Alacak Yaşlandırma) 2.5.2 ile devredilmiş dosyanın KOPYASINI incelenen kodla (yeni / eski) açar; 2027'de karta tahsilat, bağlı tahsilat + iade; ekranlar + ikinci devir ön izlemesi.
//   ROOT=<kod> KAYNAK=<12a çıktısı> TZ=<tz> TMPDIR=... HUKUK_LICENSE_URL=http://127.0.0.1:9 node senaryo-12b.mjs
import path from "node:path";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { must } = await imp("test/banka-210-ortak.mjs");
const { apiOf } = await imp("test/banka-210-ortak.mjs");
const { loginAdmin, startTestServer } = await imp("test/helpers.mjs");
const { NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { planOf } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
const { restart, waitJob } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { previewOf } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const kaynak = JSON.parse(readFileSync(process.env.KAYNAK, "utf8"));
const ids = kaynak.ids;
const root = mkdtempSync(path.join(tmpdir(), "dkp345d-252-"));
const dataDir = path.join(root, "data");
const backupDir = path.join(root, "backups");
cpSync(kaynak.dataDir, dataDir, { recursive: true });
cpSync(kaynak.backupDir, backupDir, { recursive: true });
let server = await startTestServer({ dataDir, backupDir, now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
let api = apiOf(await loginAdmin(server));
const log = [];
const step = async (label, promise) => { const r = await promise; log.push([label, r.status, r.status >= 300 ? JSON.stringify(r.data).slice(0, 300) : ""]); return r.data; };
const item1 = async planId => ((await must("kart", api.get(`/api/workspace/plans/${planId}`))).items || []).find(i => i.dueDate === "2026-11-20")?.id;
await step("E1 kart tahsilatı 400", api.post(`/api/workspace/plans/${ids.E1kart}/entries`, { kind: "in", amount: "400", date: "2027-01-03", method: "cash", cashForce: true }));
await step("E2 kart tahsilatı 400", api.post(`/api/workspace/plans/${ids.E2kart}/entries`, { kind: "in", amount: "400", date: "2027-01-03", method: "cash", cashForce: true }));
await step("E3 bağlı 1. taksit 400", api.post(`/api/workspace/plans/${ids.E3kart}/entries`, { kind: "in", amount: "400", date: "2027-01-03", method: "cash", cashForce: true, itemId: await item1(ids.E3kart) }));
await step("E3 iade 400", api.post(`/api/workspace/plans/${ids.E3kart}/entries`, { kind: "out", amount: "400", date: "2027-01-04", method: "cash", cashForce: true }));
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const tl = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Number(t) : 0; };
const ay = await must("yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
const ekran = {};
for (const k of ["E1", "E2", "E3"]) {
  const row = ay.rows.find(r => String(r[0]).startsWith(k + " "));
  const card = await must("cari", api.get(`/api/workspace/accounts/${ids[k]}`));
  const p = await must("kart", api.get(`/api/workspace/plans/${ids[`${k}kart`]}`));
  const pl = p.plan || p;
  ekran[k] = { dilim: row ? SUTUN.map(h => tl(row[ay.headers.indexOf(h)])) : null, bakiye: Number(card.totals?.balance), gecikmis: Number(card.totals?.overdueDebt), kart: `${pl.paid ?? pl.totals?.paid} / ${pl.remaining ?? pl.totals?.remaining}`, taksit: (p.items || []).map(i => `${i.dueDate} ${i.paid} ${i.remaining}`) };
}
const na = await must("nakit", api.get("/api/workspace/overview/nakit-akisi?from=2027-01-05&to=2027-06-30&overdue=1"));
const nakit = [...(na.rows || []), ...(na.overdue?.items || na.overdue?.rows || [])].filter(r => /^E\d/.test(String(r.party))).map(r => `${r.party} ${r.date} ${r.amount} ${r.source} ${r.label}`).sort();
const satir = server.app.store.all("SELECT account_id, id, amount, due_date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id").map(r => [Object.entries(ids).find(([, v]) => v === r.account_id)?.[0], r.id.replace(/supheli-[^:]+/, "supheli-*"), r.amount, r.due_date]);
// İkinci devrin ön izlemesi (05.01.2028).
const later = await restart({ server, api }, { now: { time: "2028-01-05T10:00:00+03:00", fixed: true } });
let ikinci;
try {
  const plan = await planOf(later.api, { cutoff: "2027-12-31" });
  ikinci = { sorunlar: plan.sorunlar || [], supheli: (plan.newYear?.supheli || []).map(r => ({ cari: Object.entries(ids).find(([, v]) => v === r.cari)?.[0], kalan: r.kalanMinor, parcalar: (r.parcalar || []).map(p => `${p.kimlik.replace(/supheli-[^:]+/, "supheli-*").replace(/item-[0-9a-f-]+/, "<taksit>")} ${p.minor} ${p.vade}`) })) };
} catch (error) {
  ikinci = { hata: String(error.message || error).slice(0, 800) };
}
let uygula = null, ekran2028 = null, satir2028 = null, ay2028 = null, side3 = later;
try {
  const pv = await previewOf(later.api, { cutoff: "2027-12-31" });
  const st = await later.api.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2027-12-31", option: "borc-alacak", previewId: pv.id });
  const job = st.status === 200 ? await waitJob(later.api, st.data.id) : null;
  uygula = { preview: pv.state, onDenetim: JSON.stringify(pv.result?.onDenetim?.durdurur || []).slice(0, 600), status: st.status, state: job?.state, nedenler: job?.nedenler ? JSON.stringify(job.nedenler).slice(0, 800) : null };
  if (job?.state === "done") {
    side3 = await restart(later, { now: { time: "2028-01-05T10:00:00+03:00", fixed: true } });
    const a2 = await must("yaşlandırma 2028", side3.api.get("/api/workspace/report-center/alacak-yaslandirma"));
    ay2028 = a2.summary;
    ekran2028 = {};
    for (const k of ["E1", "E2", "E3"]) {
      const row = a2.rows.find(r => String(r[0]).startsWith(k + " "));
      const card = await must("cari", side3.api.get(`/api/workspace/accounts/${ids[k]}`));
      ekran2028[k] = { dilim: row ? SUTUN.map(h => tl(row[a2.headers.indexOf(h)])) : null, bakiye: Number(card.totals?.balance), gecikmis: Number(card.totals?.overdueDebt) };
    }
    satir2028 = side3.server.app.store.all("SELECT account_id, id, amount, due_date FROM account_entries WHERE id LIKE 'devir-2027-%' AND account_id IN (SELECT value FROM json_each(?)) ORDER BY id", JSON.stringify([ids.E1, ids.E2, ids.E3])).map(r => [Object.entries(ids).find(([, v]) => v === r.account_id)?.[0], r.id.replace(/supheli-[^:]+/, "supheli-*").replace(/kalem-([a-z]+):.*/, "kalem-$1:*"), r.amount, r.due_date]);
  }
} catch (error) {
  uygula = { hata: String(error.message || error).slice(0, 800) };
}
console.log(JSON.stringify({ root: ROOT, tz: process.env.TZ, log, satir, ekran, ay: ay.summary, nakit, ikinci, uygula, ekran2028, ay2028, satir2028 }, null, 1));
await side3.server.app.close().catch(() => {});
process.exit(0);
