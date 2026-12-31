// DENEME (yalnız claude/ajan-258-motor dalı): Firefox'ta giriş sayfasının "load" olayı bazen gelmiyor; sunucu bütün istekleri yanıtlamış. Sayfa gerçekten takılı mı, hangi dosyayı bekliyor, kullanıcı girebiliyor mu?
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-ff2-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
const { port } = await app.listen(0, "127.0.0.1"); const BASE = `http://127.0.0.1:${port}`;
const ayar = { viewport: { width: 1440, height: 1000 }, locale: "tr-TR" };
const durum = page => page.evaluate(() => {
  const n = performance.getEntriesByType("navigation")[0]; const r = performance.getEntriesByType("resource");
  const istenen = [...document.querySelectorAll("script[src],link[rel=stylesheet],img[src]")].map(e => e.src || e.href);
  return { hal: document.readyState, load: Math.round(n?.loadEventEnd || 0), dcl: Math.round(n?.domContentLoadedEventEnd || 0), kaynak: r.length, eksik: istenen.filter(u => !r.some(x => x.name === u)).map(u => u.replace(location.origin, "")).slice(0, 8), bitmeyen: r.filter(x => !x.responseEnd).map(x => x.name.replace(location.origin, "")).slice(0, 8), form: Boolean(document.querySelector("#hof-auth input[name=username]")), odak: document.activeElement?.name || "", yazi: document.fonts?.status };
});
const ac = async (ad, page) => {
  const t = Date.now(); let load = 0; page.on("load", () => (load ||= Date.now() - t));
  await page.goto(`${BASE}/`, { waitUntil: "commit", timeout: 8000 });
  while (!load && Date.now() - t < 5000) await new Promise(r => setTimeout(r, 50));
  const d = await Promise.race([durum(page), new Promise(r => setTimeout(() => r("okunamadı"), 3000))]);
  console.log(`DENEY ${ad}: ${load ? `load ${load} ms` : "LOAD GELMEDİ"} · ${load ? "" : JSON.stringify(d)}`);
  return Boolean(load);
};
const giris = async page => { await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); await page.click('#hof-auth button[type="submit"]'); await page.waitForSelector("#hof-side-settings", { timeout: 10000 }); };
let browser = await tarayiciAc(); let eksik = 0; let toplam = 0;
for (let i = 1; i <= 8; i += 1) { const b = await browser.newContext(ayar); const p = await b.newPage(); toplam += 1; if (!(await ac(`ayrı oturum ${i} (giriş yapılmaz)`, p))) { eksik += 1; try { await giris(p); console.log("   yine de giriş yapıldı, ana ekran geldi"); } catch (e) { console.log(`   giriş HATA ${String(e.message).split("\n")[0]}`); } } await b.close(); }
await browser.close();
// Gerçek kullanıcının tarayıcısı: tek profil, sekme sekme.
const motor = (await import("playwright"))[motorAdi];
const profil = await motor.launchPersistentContext(path.join(root, "profil"), { ...ayar, args: motorAdi === "chromium" ? ["--no-sandbox"] : [] });
for (let i = 1; i <= 8; i += 1) { const p = await profil.newPage(); toplam += 1; if (!(await ac(`aynı profil, sekme ${i}${i > 1 ? " (oturum açık)" : ""}`, p))) eksik += 1; if (i === 1) { await giris(p); } else await p.waitForSelector("#hof-side-settings", { timeout: 10000 }).then(() => null, () => console.log("   ana ekran gelmedi")); if (i % 2 === 0) await p.close(); }
await profil.close();
console.log(`motor ${motorAdi} bitti · load gelmeyen ${eksik} / ${toplam}`);
process.exit(0);
