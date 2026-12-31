// DENEME (yalnız claude/ajan-258-motor dalı): Firefox'ta giriş sayfasının "load" olayı bazen gelmiyor; sunucu bütün istekleri yanıtlamış. Sayfa gerçekten takılı mı, hangi dosyayı bekliyor, kullanıcı girebiliyor mu?
import http from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!";
// Sunucunun gördüğü: tarayıcı aracının olayı gelmese de sayfanın kendisi açıldıysa canlı bağlantısını (/api/events) kurmuştur.
let istek = []; const asil = http.Server.prototype.emit;
http.Server.prototype.emit = function emit(ad, ...a) { if (ad === "request") istek.push(a[0].url); return asil.call(this, ad, ...a); };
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
  const t = Date.now(); let load = 0; page.on("load", () => (load ||= Date.now() - t)); istek = [];
  let hata = ""; const g = page.goto(`${BASE}/`, { waitUntil: "commit", timeout: 5000 }).catch(e => { hata = String(e.message).split("\n")[0]; });
  while (!load && Date.now() - t < 5200) await new Promise(r => setTimeout(r, 50));
  await g; await new Promise(r => setTimeout(r, 700));
  console.log(`DENEY ${ad}: araç ${load ? "yüklendi dedi" : `olay görmedi (${hata || "load yok"})`} · sunucu ${istek.length} istek gördü, canlı bağlantı ${istek.some(u => u.startsWith("/api/events")) ? "KURULDU" : "yok"}, son dosya ${istek.at(-1)?.slice(0, 45)}`);
  return Boolean(load);
};
const giris = async page => { await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); await page.click('#hof-auth button[type="submit"]'); await page.waitForSelector("#hof-side-settings", { timeout: 10000 }); };
let eksik = 0; let toplam = 0;
// Gerçek kullanıcının tarayıcısı: tek profil, sekme sekme.
const motor = (await import("playwright"))[motorAdi];
const profil = await motor.launchPersistentContext(path.join(root, "profil"), { ...ayar, args: motorAdi === "chromium" ? ["--no-sandbox"] : [] });
for (let i = 1; i <= 8; i += 1) { const p = await profil.newPage(); toplam += 1; if (!(await ac(`aynı profil, sekme ${i}${i > 1 ? " (oturum açık)" : ""}`, p))) eksik += 1; if (i === 1) { await giris(p); } else await p.waitForSelector("#hof-side-settings", { timeout: 10000 }).then(() => null, () => console.log("   ana ekran gelmedi")); if (i % 2 === 0) await p.close(); }
await profil.close();
const browser = await tarayiciAc();
for (let i = 1; i <= 7; i += 1) { const b = await browser.newContext(ayar); const p = await b.newPage(); toplam += 1; if (!(await ac(`ayrı oturum ${i} (giriş yapılmaz)`, p))) eksik += 1; await b.close().catch(() => null); }
await browser.close().catch(() => null);
console.log(`motor ${motorAdi} bitti · load gelmeyen ${eksik} / ${toplam}`);
process.exit(0);
