// dk-d2 (k)(1) + (k)(2): Devri Yenile'nin kuru koşu denetimleri.
// KIP=kontrol        : boz=yenile-kasa, ön koşul yok → beklenen: yenile durur (yenile-mutabakat).
// KIP=onceden-kirmizi: Yenile'den önce canlı yeni yılda AYNI ADLI denetim kırmızı (ham SQL, sunucu kapalıyken) → boz=yenile-kasa → Yenile 'done' mı?
// KIP=mutant         : ROOT bir mutant kopya (renewNewYear yazımından sonra cari açılışı + fişi TUTARLI +1) → Mutabakat yeşil kalır mı, Yenile 'done' mı, arşiv kapanışı ≠ açılış?
// Çıktı: JSON (stdout).
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
const ROOT = process.env.ROOT;
const KIP = process.env.KIP || "kontrol";
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const { K, NOW, boot, restart, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { liveOf, dataDirOf, must } = await imp("test/fixtures/devir-d4c1-ortak.mjs");
const { YIL, acilislar, bitir, duzeltmeler, yenileBaslat, yenileVerisi } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { archiveFileOf } = await imp("server/lib/devir/archives.mjs");
const routes = await imp("server/routes/devir.mjs");
const { removeTestDir } = await imp("test/helpers.mjs");
const out = { KIP, ROOT };
const reds = async (api, company) => {
  const r = await api.get(`/api/workspace/ledger/integrity?hofCompany=${company}`);
  const checks = r.data?.checks || r.data?.result?.checks || [];
  return { status: r.status, kirmizi: checks.filter(c => c.ok === false).map(c => `${c.name} [fark ${c.difference ?? ""} adet ${c.count ?? ""}]`) };
};
const q = (file, sql) => {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return db.prepare(sql).all().map(r => ({ ...r })); } finally { db.close(); }
};
let side;
const roots = [];
try {
  side = await boot({ now: NOW });
  roots.push(side.server.root);
  const company = (await must("002", side.api.post("/api/companies", { name: "Yenile Şirketi" }))).company.id;
  const ids = await yenileVerisi(side.api, company);
  const done = await takas(side.api, { company });
  out.devir = done.job.state;
  out.kirmiziDevirSonrasi = await reds(side.api, company);
  if (process.env.ONKOSUL) {
    const live = liveOf(side, company);
    side = await restart(side, {
      whileClosed: () => {
        const db = new DatabaseSync(live);
        try {
          out.onKosulDegisen = Number(db.prepare(process.env.ONKOSUL === "kurus" ? "UPDATE account_entries SET amount = amount + 0.004 WHERE rowid = (SELECT MAX(rowid) FROM account_entries WHERE devir_run = '')" : "UPDATE cash_entries SET amount = amount + 5 WHERE devir_run <> ''").run().changes);
        } finally { db.close(); }
      },
    });
    out.kirmiziYenileOncesi = await reds(side.api, company);
  }
  const live = liveOf(side, company);
  out.acilisOnce = acilislar(live).kasa;
  const job = await yenileBaslat(side.api, company);
  await duzeltmeler(side.api, company, ids, job);
  if (process.env.BOZ) routes.__devirUygulamaTest.boz = process.env.BOZ;
  const result = await bitir(side.api, job);
  routes.__devirUygulamaTest.boz = "";
  out.nedenTam = JSON.stringify(result.nedenler || []).slice(0, 3000);
  out.yenile = { state: result.state, nedenler: (result.nedenler || []).map(n => `${n.kod}: ${n.neOldu || ""}`.slice(0, 300)), mutabakat: result.sonuc?.yenile?.mutabakat || result.yenile?.mutabakat || null };
  out.kirmiziYenileSonrasi = await reds(side.api, company);
  out.acilisSonra = acilislar(live);
  // Arşiv kapanışı ↔ yeni yıl açılışı (cari bakiyeleri, kasa).
  const arsiv = archiveFileOf(dataDirOf(side, company), YIL);
  out.arsivCari = q(arsiv, `SELECT a.name AS cari, ROUND(SUM(CASE WHEN e.kind IN ('debt','out_refund') THEN e.amount WHEN e.kind IN ('in','credit') THEN -e.amount ELSE 0 END),2) AS bakiye FROM account_entries e JOIN accounts a ON a.id = e.account_id GROUP BY a.name ORDER BY a.name`);
  out.arsivKasa = q(arsiv, "SELECT ROUND(SUM(CASE WHEN kind='in' THEN amount ELSE -amount END),2) AS kasa FROM cash_entries")[0];
  out.arsivKasaK = q(arsiv, `SELECT ROUND(SUM(CASE WHEN kind='in' THEN amount ELSE -amount END),2) AS kasa, COUNT(*) AS n FROM cash_entries WHERE date <= '${K}'`)[0];
  out.arsivKasaSonra = q(arsiv, `SELECT kind, ROUND(amount,2) AS tutar, date, description FROM cash_entries WHERE date > '${K}'`);
  out.yeniKasaAcilis = q(live, "SELECT ROUND(SUM(CASE WHEN kind='in' THEN amount ELSE -amount END),2) AS kasa FROM cash_entries WHERE devir_run <> ''")[0];
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 1500);
} finally {
  try { await side?.server?.app?.close(); } catch {}
  for (const dir of roots) try { removeTestDir(dir); } catch {}
}
console.log(JSON.stringify(out, null, 1));
process.exit(0);
