import path from "node:path"; import { pathToFileURL } from "node:url";
const [kod, dataDir] = process.argv.slice(2);
const { createApp } = await import(pathToFileURL(path.join(kod, "server/app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(kod, "test/helpers.mjs")).href);
const PASS = "Kapi-Olcum-2026!";
const app = await createApp({ dataDir, backupDir: path.join(path.dirname(dataDir), "backups"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: "2026-10-08T12:00:00+03:00", moneyStrict: false, reportWorker: false });
const { port } = await app.listen(0, "127.0.0.1");
const c = createClient(`http://127.0.0.1:${port}`);
if ((await c.login("admin", PASS)).status !== 200) throw new Error("giriş");
const out = [];
for (const [ad, url] of [
  ["Bilanço 30.09.2026", "bilanco?from=2026-09-30&to=2026-09-30"], ["Bilanço 31.08.2026", "bilanco?from=2026-08-31&to=2026-08-31"], ["Bilanço 08.10.2026", "bilanco?from=2026-10-08&to=2026-10-08"],
  ["Gelir Tablosu 2026", "gelir-tablosu?from=2026-01-01&to=2026-10-08"], ["Büyük Defter 100 (yıl)", "buyuk-defter?from=2026-01-01&to=2026-12-31&glAccount=100"],
]) {
  const t = performance.now(); const r = await c.get(`/api/workspace/report-center/${url}`); const ms = Math.round(performance.now() - t);
  const d = r.data?.data ?? r.data; out.push(`${ad}: ${ms} ms (${r.status}, ${d?.rows?.length ?? "?"} satır)`);
}
console.log(out.join(" · ")); await app.close(); process.exit(0);
