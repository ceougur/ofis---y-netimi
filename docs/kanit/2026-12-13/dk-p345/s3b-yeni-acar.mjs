// s3b (P4a-c): eski kodla devredilmiş dosyayı YENİ kod açar: yaşlandırma / Mizan / Devir Raporu; sonra Devri Yenile (değişiklik yok) → parçalar ve yaşlandırma.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.ROOT);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
await imp("test/fixtures/surec-saati-sabah.mjs");
const { must, apiOf } = await imp("test/banka-210-ortak.mjs");
const { NOW } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
const { startTestServer, loginAdmin } = await imp("test/helpers.mjs");
const { restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { hesapMizani } = await imp("test/fixtures/devir-d4a9-ortak.mjs");
const { yenileBaslat } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { bitir001 } = await imp("test/fixtures/d4c3-ortak.mjs");
// (test dosyası İÇE AKTARILMAZ — node:test bloklarını koşturur; oku / dilim burada aynen yazıldı.)
const ADLAR = { T1: "İade Tedarikçisi Peşin", T2: "İade Tedarikçisi Bağsız", T3: "İade Tedarikçisi Avanslı", M1: "Açık Satış Müşterisi", M2: "Satıştan İade Müşterisi", M3: "Borç Yaz Müşterisi", D1: "Şüpheli İki Borç", D2: "Şüpheli İki Fatura", D3: "Şüpheli Üç Fatura" };
const SUTUN = ["Vadesi Gelmemiş", "1–30 Gün", "31–60 Gün", "61–90 Gün", "90+ Gün", "Faturasız Alacak (dilimlere dahil)", "Şüpheli Alacak (dilimlere dahil)", "Toplam"];
const kurus = cell => { const t = String(cell ?? "").replace(/\s*TL$/, "").replaceAll(".", "").replace(",", "."); return t ? Math.round(Number(t) * 100) : 0; };
const dilim = row => SUTUN.map(h => kurus(row?.[h]));
async function oku(side) {
  const ay = await must("Alacak Yaşlandırma", side.api.get("/api/workspace/report-center/alacak-yaslandirma"));
  const satir = {};
  for (const [key, ad] of Object.entries(ADLAR)) { const row = ay.rows.find(r => r[0] === ad); satir[key] = row ? Object.fromEntries(ay.headers.map((h, i) => [h, row[i]])) : null; }
  return { satir, ozet: ay.summary };
}
const ids = JSON.parse(process.env.IDS);
const server = await startTestServer({ dataDir: process.env.DATA, backupDir: process.env.BACKUP, now: NOW });
let side = { server, api: apiOf(await loginAdmin(server)) };
const yaz = async t => {
  const o = await oku(side, ids);
  console.log(`# ${t} DILIM`, JSON.stringify(Object.fromEntries(Object.keys(ADLAR).map(k => [k, dilim(o.satir[k]).map(v => v / 100)]))));
  console.log(`# ${t} OZET`, JSON.stringify(o.ozet));
  const rows = (await hesapMizani(side.api, "2027-01-01", "2027-12-31")).rows;
  console.log(`# ${t} MIZAN`, JSON.stringify(Object.fromEntries(["120", "128", "129"].map(c => [c, rows[c]?.balance ?? null]))));
  console.log(`# ${t} SATIRLAR`, JSON.stringify(side.server.app.store.all("SELECT id, amount, due_date FROM account_entries WHERE id LIKE 'devir-%-supheli-%' ORDER BY id").map(r => [r.id.replace(/^devir-\d{4}-supheli-/, "").slice(-6), r.amount, r.due_date])));
  const integ = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
  console.log(`# ${t} MUTABAKAT ok=${integ.ok} ${JSON.stringify(integ.failures || []).slice(0, 300)}`);
};
await yaz("YENI KOD ACTI");
const rapor = await side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026");
console.log("# RAPOR", rapor.status, JSON.stringify((rapor.data?.rapor?.rows || []).filter(r => r.includes("Şüpheli Alacak")).map(r => r.slice(1, 3).join(" | "))));
const job = await yenileBaslat(side.api, "sirket-001");
const done = await bitir001(side.api, job);
console.log(`# YENILE ${done.state} ${JSON.stringify(done.nedenler || []).slice(0, 600)}`);
side = await restart(side, { now: NOW });
await yaz("YENILE SONRASI");
const rapor2 = await side.api.get("/api/admin/devir/rapor?company=sirket-001&year=2026");
console.log("# RAPOR2", rapor2.status, JSON.stringify((rapor2.data?.rapor?.rows || []).filter(r => r.includes("Şüpheli Alacak")).map(r => r.slice(1, 3).join(" | "))));
await side.server.app.close();
process.exit(0);
