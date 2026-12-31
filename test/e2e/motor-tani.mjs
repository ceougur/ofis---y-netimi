// DENEME (yalnız claude/ajan-258-motor dalı): masaüstü sayfası WebKit'te yeniden yüklenince neden çöküyor? Aynı veriyle, her denemede yeni bağlam; sonra sayfanın dosyaları birer birer kapatılır.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { okulServisiXlsx } from "../fixtures/okul-servisi-ornek.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-motor-"));
const excel = path.join(root, "ornek.xlsx");
writeFileSync(excel, okulServisiXlsx());
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const modal = ".hof-modal-backdrop.is-visible";
let browser = await tarayiciAc();
const giris = async page => {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
};
const dene = async (ad, is, secenek = {}) => {
  if (!browser.isConnected()) browser = await tarayiciAc();
  let coktu = "";
  const baglam = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", ...secenek });
  const page = await baglam.newPage();
  page.on("crash", () => (coktu ||= "SAYFA ÇÖKTÜ"));
  const t = Date.now();
  let hata = "";
  try { await is(page, baglam); } catch (error) { hata = String(error.message || error).split("\n")[0]; }
  console.log(`DENEY ${ad}: ${coktu || (hata ? `HATA ${hata}` : "tamam")} (${Date.now() - t} ms)`);
  await baglam.close().catch(() => null);
  return coktu || /crash/i.test(hata);
};
const ana = async page => { await page.waitForSelector("#hof-side-settings", { timeout: 15000 }); await page.waitForTimeout(700); };
await dene("boş veri: giriş, yeniden yükle ×3", async page => { await giris(page); await ana(page); for (let i = 0; i < 3; i += 1) { await page.reload(); await ana(page); } });
await dene("Excel yükle, öneriyi uygula, yeniden yükle", async page => {
  await giris(page);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(excel);
  await page.waitForSelector(`${modal} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${modal} [data-mode="replace"]`)]);
  await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 });
  await page.click(".hof-analysis-result [data-apply]");
  await page.waitForTimeout(1200);
  await page.reload();
  await page.waitForSelector(".dynamic-table tbody tr", { timeout: 20000 });
});
const dolu = async page => { await giris(page); await page.waitForSelector(".dynamic-table tbody tr", { timeout: 15000 }); await ana(page); };
const adresler = new Set();
await dene("dolu veri: giriş", async page => { page.on("request", r => { const u = new URL(r.url()); if (/\.(css|js|woff2?)$/.test(u.pathname)) adresler.add(u.pathname); }); await dolu(page); });
await dene("dolu veri: giriş (ikinci kez)", dolu);
await dene("dolu veri: giriş, yeniden yükle ×3", async page => { await dolu(page); for (let i = 0; i < 3; i += 1) { await page.reload(); await page.waitForSelector(".dynamic-table tbody tr", { timeout: 15000 }); await page.waitForTimeout(700); } });
await dene("dolu veri, hareketsiz", dolu, { reducedMotion: "reduce" });
await dene("dolu veri, dar ekran 1000", dolu, { viewport: { width: 1000, height: 800 } });
await dene("dolu veri, büyük ekran 1920", dolu, { viewport: { width: 1920, height: 1080 } });
console.log("dosyalar", [...adresler].join(" "));
if (process.env.MOTOR_BOL === "1") for (const yol of adresler) await dene(`kapalı ${yol}`, async (page, baglam) => { await baglam.route(`**${yol}*`, r => r.abort()); await giris(page); await page.waitForTimeout(2500); });
await browser.close().catch(() => null);
await app.close?.();
console.log(`motor ${motorAdi} bitti`);
process.exit(0);
