// para-1 ÖLÇÜM KAPISI (iş emri 3.0) — ortak açılış ve okuma. Veri: temiz-100k (1.484 cari, 126 bin satır); saat 10.01.2027 sabit; lisans / tarama / analiz işleri kapalı (olc-p345-254.mjs ile aynı seçenekler).
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { monitorEventLoopDelay } from "node:perf_hooks";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
export const PASS = "Kapi-Olcum-2026!"; // temiz-100k'yı üreten aracın SABİT test parolası
export const K = "2026-12-31", CO = "sirket-001";
export const yuk = () => readFileSync("/proc/loadavg", "utf8").trim().split(" ").slice(0, 3).join(" ");
export const govde = r => (r.data && typeof r.data === "object" && r.data.ok === true && "data" in r.data ? r.data.data : r.data);
export const orta = l => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
export const loop = monitorEventLoopDelay({ resolution: 5 });
loop.enable();
export async function ac(root, dir) {
  const { createApp } = await import(pathToFileURL(path.join(root, "server", "app.mjs")).href);
  const { createClient } = await import(pathToFileURL(path.join(root, "test", "helpers.mjs")).href);
  loop.reset();
  const s = performance.now();
  const app = createApp({
    dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
    env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
    startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: { time: "2027-01-10T12:00:00+03:00", fixed: true }, moneyStrict: false,
  });
  const { port } = await app.listen(0, "127.0.0.1");
  const client = createClient(`http://127.0.0.1:${port}`);
  if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
  return { app, client, ms: Math.round(performance.now() - s), dongu: Math.round(loop.max / 1e6) };
}
export async function bekle(client, url, limitMs = 1_800_000) {
  const son = Date.now() + limitMs;
  let x;
  while (Date.now() < son) {
    x = govde(await client.get(url));
    if (x?.state && x.state !== "running") return x;
    await new Promise(r => setTimeout(r, 200));
  }
  return { ...x, state: "zaman-asimi" };
}
