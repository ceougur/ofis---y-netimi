// DENEME (yalnız claude/ajan-258-motor dalı): WebKit sayfa yenilenirken (pagehide'dan SONRA, yeni belge başlamadan) neden dönüyor? Meşgul iş parçacığının adı, bellek, ve hangi durum bunu önlüyor.
import { execSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { okulServisiXlsx } from "../fixtures/okul-servisi-ornek.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!"; const modal = ".hof-modal-backdrop.is-visible"; const bekle = ms => new Promise(r => setTimeout(r, ms));
const kos = async (ad, { once, git = p => p.reload({ timeout: 9000 }), dugme = "[data-general]", env, olc } = {}) => {
  const t0 = Date.now(); const s = () => `${((Date.now() - t0) / 1000).toFixed(1)}s`;
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-kapanis-")); const excel = path.join(root, "ornek.xlsx"); writeFileSync(excel, okulServisiXlsx());
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
  const { port } = await app.listen(0, "127.0.0.1"); const BASE = `http://127.0.0.1:${port}`;
  const browser = await tarayiciAc(env ? { env: { ...process.env, ...env } } : {}); const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" })).newPage();
  let sonuc = "";
  try {
    await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS);
    await Promise.all([page.waitForEvent("load", { timeout: 25000 }), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector("#hof-start .hof-drop", { timeout: 10000 });
    await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(excel); await page.waitForSelector(`${modal} .hof-mapping`, { timeout: 15000 });
    await Promise.all([page.waitForEvent("load", { timeout: 25000 }), page.click(`${modal} [data-mode="replace"]`)]);
    await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 25000 }); if (dugme) await page.click(`.hof-analysis-result ${dugme}`);
    await bekle(1200); if (once) await page.evaluate(once); await bekle(100);
    const t = Date.now(); const r = git(page, BASE).then(() => `yüklendi ${Date.now() - t} ms`, e => `TAKILDI (${String(e.message).split("\n")[0]})`);
    if (olc && motorAdi === "webkit") for (let i = 0; i < 4; i += 1) { await bekle(1500); try { const pid = execSync("ps -eo pid,pcpu,comm --sort=-pcpu | grep WebProcess | head -1").toString().trim().split(/\s+/)[0]; console.log(`   [${s()}] bellek ${Math.round(Number(execSync(`ps -o rss= -p ${pid}`)) / 1024)} MB · iş parçacıkları ${execSync(`top -H -b -n 1 -d 0.5 -p ${pid} | sed -n '8,13p' | awk '{print $9"% "$12" "$13}'`).toString().trim().replace(/\n/g, " | ")}`); } catch (e) { console.log(`   ölçülemedi ${String(e.message).slice(0, 120)}`); } }
    sonuc = await r;
  } catch (error) { sonuc = `HATA ${String(error.message || error).split("\n")[0]}`; }
  console.log(`DENEY ${ad}: ${sonuc} · ${s()}`);
  await Promise.race([browser.close().catch(() => null), bekle(3000)]); await app.close?.();
};
const secim = {
  temel: () => kos("temel (Genel Kullan, yenile)", { olc: true }),
  tikla: () => kos("analiz bitti, düğmeye basılmadı, yenile", { dugme: "" }),
  cop: () => kos("temel, çöp toplama günlüğüyle", { env: { JSC_logGC: "1" } }),
  tekcop: () => kos("temel, tek çöp toplayıcı, JIT kapalı", { env: { JSC_numberOfGCMarkers: "1", JSC_useJIT: "0" } }),
  govde: () => kos("yenilemeden önce gövde boşaltıldı", { once: () => document.body.replaceChildren() }),
  bicem: () => kos("yenilemeden önce biçem dosyaları kaldırıldı", { once: () => document.querySelectorAll("link[rel=stylesheet],style").forEach(n => n.remove()) }),
  blank: () => kos("yenileme yerine boş sayfa", { git: p => p.goto("about:blank", { timeout: 9000 }) }),
  adres: () => kos("yenileme yerine aynı adrese git", { git: (p, b) => p.goto(`${b}/`, { timeout: 9000 }) }),
};
for (const ad of (process.env.DENEYLER || Object.keys(secim).join(",")).split(",")) await secim[ad]();
console.log(`motor ${motorAdi} bitti`); process.exit(0);
