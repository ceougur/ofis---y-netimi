// DENEME: WebKit çöküşü dosya seçmeyle mi, yüklemeyle mi, araçla mı ilgili? Her satır tek değişken.
import { ayar, bekle, PASS, programAc } from "./motor-ortak.mjs";
import { readFileSync } from "node:fs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";
const modal = ".hof-modal-backdrop.is-visible";
const kos = async (ad, is, { buffer = false } = {}) => {
  ayar.coopSil = false; const { app, excel, BASE } = await programAc(); const browser = await tarayiciAc(); const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" })).newPage(); let s = ""; const adimlar = [];
  const yenile = async (nasil = () => page.reload({ timeout: 10000 })) => { const n = adimlar.length + 1; try { await nasil(); await page.waitForFunction(() => document.readyState === "complete" && window.HOF, null, { timeout: 10000 }); adimlar.push(`${n}: açıldı`); } catch (e) { adimlar.push(`${n}: ${/crash/i.test(e.message) ? "ÇÖKTÜ" : `TAKILDI ${String(e.message).split("\n")[0].slice(0, 60)}`}`); throw new Error("dur"); } };
  const dosya = buffer ? { name: "ornek.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: readFileSync(excel) } : excel;
  const sec = async () => { await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(dosya); await page.waitForSelector(`${modal} .hof-mapping`, { timeout: 15000 }); };
  const yukle = async () => { await sec(); await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click(`${modal} [data-mode="replace"]`)]); };
  try {
    await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click('#hof-auth button[type="submit"]')]); await page.waitForSelector("#hof-start .hof-drop", { timeout: 10000 });
    await is({ page, yenile, sec, yukle, BASE }); s = "tamam";
  } catch (e) { s = e.message === "dur" ? "" : `HATA ${String(e.message).split("\n")[0]}`; }
  console.log(`DENEY ${ad}: ${adimlar.join(" · ")} ${s}`); await Promise.race([browser.close().catch(() => null), bekle(2500)]); await app.close?.();
};
await kos("dosya seçildi, yüklenmedi, 3 kez yenile", async ({ sec, yenile }) => { await sec(); await yenile(); await yenile(); await yenile(); });
await kos("yüklendi, 3 kez yenile", async ({ yukle, yenile }) => { await yukle(); await yenile(); await yenile(); await yenile(); });
await kos("yüklendi, sayfanın kendisi yeniler (location.reload)", async ({ page, yukle, yenile }) => { await yukle(); await yenile(() => Promise.all([page.waitForEvent("load", { timeout: 10000 }), page.evaluate(() => { setTimeout(() => location.reload(), 50); })])); });
await kos("yüklendi (dosya bellekten verildi), yenile", async ({ yukle, yenile }) => { await yukle(); await yenile(); await yenile(); }, { buffer: true });
await kos("yüklendi, önce boş sayfa, sonra program", async ({ page, yukle, yenile, BASE }) => { await yukle(); await page.goto("about:blank"); await yenile(() => page.goto(`${BASE}/`, { timeout: 10000 })); await yenile(); });
await kos("yüklendi, 15 sn beklendi, yenile", async ({ yukle, yenile }) => { await yukle(); await bekle(15000); await yenile(); });
console.log(`motor ${motorAdi} bitti`); process.exit(0);
