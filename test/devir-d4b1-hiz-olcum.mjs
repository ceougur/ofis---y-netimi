// 2.5.2 D4b TUR 1 — HIZ ÖLÇÜMÜ (kalıcı test DEĞİL; npm test'e girmez — .test.mjs değil). Ders 47, 52, 53: kopya + budama + açılış + değişmezler süresi ve ana iş parçacığının olay döngüsü
// en çok gecikmesi, ana oturumun temiz 100 bin satırlık verisinin KOPYASINDA (OKUNUR — yazılmaz). Kullanım (ölçüm kilidiyle):
//   flock -x <not defteri>/olcum.lock node test/devir-d4b1-hiz-olcum.mjs <veri kopyası klasörü (data/)> <K> <bugün>
// Kopya klasörü önce bir kez açılır (bekleyen göçler; süre ayrı yazılır), sonra uygulayıcı iş parçacığı DOĞRUDAN çağrılır (ön denetim ÖLÇÜMDE atlanır — eğitim verisi durdurabilir).
import { existsSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { startTestServer } from "./helpers.mjs";
import { runApplyWorker } from "../server/routes/devir.mjs";
import { newRunId, workDirOf, removeWorkDir } from "../server/lib/devir/apply.mjs";

const [dataDir, K = "2025-12-31", today = "2026-10-10"] = process.argv.slice(2);
if (!dataDir || !existsSync(path.join(dataDir, "destekofis.sqlite"))) throw new Error("kullanım: devir-d4b1-hiz-olcum.mjs <data klasörü> <K> <bugün>");
const load0 = (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim();
let t = performance.now();
const server = await startTestServer({ dataDir, backupDir: path.join(path.dirname(dataDir), "backups-olcum"), now: { time: `${today}T10:00:00+03:00`, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const migrateMs = Math.round(performance.now() - t);
const livePath = server.app.config.dbPath;
await server.close();
const runId = newRunId(K.slice(0, 4));
const workDir = workDirOf(dataDir, runId);
const job = { K, today, option: "borc-alacak", company: { id: "sirket-001", code: "001", name: "Ölçüm", label: "001 · Ölçüm" }, isRoot: true, arsivler: [], hazirlayan: "Ölçüm", hazirlanma: new Date().toISOString() };
const loop = monitorEventLoopDelay({ resolution: 10 });
loop.enable();
const progress = [];
t = performance.now();
let result;
let error = null;
try {
  result = JSON.parse(await runApplyWorker({ livePath, workDir, job, time: `${today}T07:00:00.000Z`, previewStamp: "", runId, user: { id: "olcum", display_name: "Ölçüm" }, companyId: "sirket-001", test: { olcumOnDenetimAtla: true } }, { onProgress: asama => progress.push([asama, Math.round(performance.now() - t)]) }));
} catch (caught) {
  error = { neden: caught.devirNeden || "", ileti: String(caught.message).slice(0, 300), ayrinti: JSON.stringify(caught.ayrinti || null).slice(0, 2000) };
}
const totalMs = Math.round(performance.now() - t);
loop.disable();
const counts = result?.tablolar?.canli || {};
const moneyRows = ["account_entries", "cash_entries", "stock_moves", "plan_entries", "invoices", "invoice_lines", "cheque_events", "fin_events", "payments"].reduce((sum, name) => sum + (counts[name]?.toplam || 0), 0);
console.log(JSON.stringify({
  K, today, yukBasta: load0, yukSonda: (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim(),
  gocMs: migrateMs, toplamMs: totalMs, asamalar: progress, isParcacigiSureleri: result?.sureler || null,
  olayDongusuEnCokMs: Math.round(loop.max / 1e6), olayDongusuP99Ms: Math.round(loop.percentile(99) / 1e6),
  paraSatiri: moneyRows, yazilan: result?.yeniYil?.yazilan || null, budamaYeniYil: result?.yeniYil?.budama || null,
  degismezler: (result?.degismezler || []).map(row => [row.kod, row.kabul ? "kabul" : "bekleyen", row.ok]), hata: error,
}, null, 1));
if (existsSync(workDir)) removeWorkDir(workDir);
process.exit(0);
