// İki veri dosyasının cari bakiyelerini PROGRAMIN kendi cari listesinden, kimlik kimlik karşılaştırır. Kullanım: node bakiye-kimlik.mjs <program kökü> <gün> <dosya A> <dosya B>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [KOK, GUN, A, B] = process.argv.slice(2);
const { createApp } = await import(pathToFileURL(path.join(KOK, "server", "app.mjs")).href);
const { createClient } = await import(pathToFileURL(path.join(KOK, "test", "helpers.mjs")).href);
const oku = async dosya => {
  const dir = mkdtempSync(path.join(process.env.TMPDIR, "bk-")); mkdirSync(path.join(dir, "data")); copyFileSync(dosya, path.join(dir, "data", "destekofis.sqlite"));
  const app = createApp({ dataDir: path.join(dir, "data"), backupDir: path.join(dir, "b"), logLevel: "silent", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: "Kapi-Olcum-2026!", HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: `${GUN}T12:00:00+03:00`, fixed: true }, moneyStrict: false });
  const { port } = await app.listen(0, "127.0.0.1"); const c = createClient(`http://127.0.0.1:${port}`);
  const g = await c.login("admin", "Kapi-Olcum-2026!"); if (g.status !== 200) throw new Error(`giriş ${g.status}`);
  const r = await c.get("/api/workspace/accounts?limit=5000"); const l = (r.data.data ?? r.data).accounts;
  await app.close(); rmSync(dir, { recursive: true, force: true });
  return new Map(l.map(a => [a.id, { ad: a.name, b: Math.round(a.balance * 100), g: Math.round((a.overdueDebt ?? a.overdue ?? 0) * 100) }]));
};
const [a, b] = [await oku(A), await oku(B)];
const fark = (k) => [...new Set([...a.keys(), ...b.keys()])].filter(id => a.get(id)?.[k] !== b.get(id)?.[k]);
for (const k of ["b", "g"]) { const f = fark(k); console.log(k === "b" ? "bakiye" : "gecikmiş", `A ${a.size} · B ${b.size} cari · farklı ${f.length}`, JSON.stringify(f.slice(0, 5).map(id => [id.slice(0, 16), a.get(id)?.[k], b.get(id)?.[k]]))); }
