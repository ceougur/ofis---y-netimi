// dk-s7 (g): eski sürümlerin GERÇEK koduyla üretilmiş depo fikstürlerinde programın KENDİ Mutabakat Testi (tam tarama) — yeni 'party:accounts-at-lock' yanlış alarm veriyor mu?
// Kullanım: ROOT=<kod kökü> NOW=<ISO> node g-tara.mjs <fikstür.sqlite[.gz]> [kilit-günü]   (kilit-günü verilirse önce programın ucuyla Dönem Kilidi konur, force)
// Çıktı: tek satır JSON — başarısız denetimlerin kodu / sayısı / örneği.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const { boot } = await import(path.join(ROOT, "test", "banka-210-ortak.mjs"));
const { removeTestDir } = await import(path.join(ROOT, "test", "helpers.mjs"));
const [src, kilit] = process.argv.slice(2);
const root = mkdtempSync(path.join(process.env.TMPDIR || "/root/destek-ortam/dk-s7/tmp", "g-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
const buf = readFileSync(src);
writeFileSync(path.join(dataDir, "destekofis.sqlite"), src.endsWith(".gz") ? gunzipSync(buf) : buf);
const out = { veri: path.basename(path.dirname(src)) + "/" + path.basename(src), kod: path.basename(ROOT), tz: process.env.TZ || "" };
let side;
try {
  side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: process.env.NOW || "2027-01-10T10:00:00+03:00", env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  const lockOf = () => side.db.prepare("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").get()?.value ?? "";
  out.kilitOnce = lockOf();
  if (kilit) {
    const r = await side.api.put("/api/admin/period-lock", { lockedUntil: kilit, force: true });
    out.kilitKoy = `${r.status}${r.status === 200 ? "" : " " + JSON.stringify(r.data).slice(0, 300)}`;
  }
  out.kilit = lockOf();
  out.cari = side.db.prepare("SELECT COUNT(*) AS n FROM accounts").get().n;
  const res = await side.api.get("/api/workspace/ledger/integrity");
  out.status = res.status;
  out.ok = res.data?.ok;
  out.bozuk = (res.data?.checks || []).filter(c => !c.ok).map(c => ({ code: c.code, count: c.count, difference: c.difference, sample: (c.sample || []).slice(0, 3) }));
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 600);
} finally {
  await side?.server.app.close().catch(() => {});
  removeTestDir(root);
}
console.log(JSON.stringify(out));
