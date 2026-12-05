// dk-a611 sonda 3 (üretim): v2.4.9'un GERÇEK koduyla (ROOT) — 03.12.2026'da Excel'den taksit kartı yüklenir (Kayıt Tarihi 15.06.2026, Toplam 2.400, Ödenen 600),
// sonra Dönem Kilidi 30.11.2026'ya konur (yükleme günü kilidin SONRASINDA, Kayıt Tarihi içinde). Veri dosyası OUT'a kopyalanır.
// Kullanım: ROOT=<v2.4.9 kodu> OUT=<sqlite yolu> node p3-uret.mjs
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const ROOT = process.env.ROOT;
const { boot, must } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const root = mkdtempSync(path.join(tmpdir(), "dk-a611-p3u-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: { time: "2026-12-03T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const api = side.api;
await api.post("/api/workspace/bank/setup/dismiss", {});
const imp = await must("Excel kartı", api.post("/api/workspace/plans/import", {
  matrix: [["Ad Soyad", "Toplam", "Taksit Sayısı", "İlk Vade", "Ödenen", "Kayıt Tarihi"], ["Haziran Öğrencisi", "2400", "4", "15.07.2026", "600", "15.06.2026"]],
  headerAt: 0, roles: { 0: "name", 1: "total", 2: "count", 3: "firstDue", 4: "paid", 5: "registered" }, fileName: "kartlar.xlsx", linkRecords: false,
}));
console.log(JSON.stringify({ import: { created: imp.created ?? imp.report?.created ?? null } }));
const plans = side.app.store.all("SELECT id, registered_on, import_id, account_id, total FROM plans");
const entries = side.app.store.all("SELECT plan_id, kind, amount, date, opening FROM plan_entries");
console.log(JSON.stringify({ plans, entries }));
const lock = await side.api.put("/api/admin/period-lock", { lockedUntil: "2026-11-30" });
console.log(JSON.stringify({ lock: lock.status, data: lock.data }));
const integ = await must("Mutabakat", api.get("/api/workspace/ledger/integrity"));
console.log(JSON.stringify({ mutabakat249: integ.ok, kirmizi: integ.checks.filter(c => !c.ok).map(c => c.code) }));
await side.server.close();
copyFileSync(path.join(dataDir, "destekofis.sqlite"), process.env.OUT);
process.exit(0);
