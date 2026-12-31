// DENEME (yalnız claude/ajan-258-motor dalı): aynı tarayıcıda ikinci oturum / ikinci sekme / programı kapatıp yeniden açma. İlk turda Firefox'ta ikinci bağlamın page.goto'su 30 sn'de bitmedi;
// sunucuya hangi istek geldi, hangisi yanıtsız kaldı ve gerçek kullanıcının yaptığı işte (sekme, yeniden açma) de oluyor mu?
import http from "node:http";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/app.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";

const PASS = "Prova-Admin-2026!";
let t0 = Date.now(); let gunluk = []; const acik = new Map(); let baglanti = 0; let no = 0;
const s = () => `${((Date.now() - t0) / 1000).toFixed(2)}s`;
const asil = http.Server.prototype.emit;
http.Server.prototype.emit = function emit(ad, ...a) {
  if (ad === "connection") { baglanti += 1; a[0].once("close", () => { baglanti -= 1; }); }
  if (ad === "request") {
    const [req, res] = a; const k = ++no; acik.set(k, `${req.method} ${req.url.slice(0, 60)}`); gunluk.push(`${s()} → ${acik.get(k)}`);
    res.once("close", () => { if (!res.writableFinished) gunluk.push(`${s()} yarıda kapandı ${acik.get(k)}`); acik.delete(k); });
  }
  return asil.call(this, ad, ...a);
};
const root = mkdtempSync(path.join(tmpdir(), "destekofis-ff-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false } });
const { port } = await app.listen(0, "127.0.0.1"); const BASE = `http://127.0.0.1:${port}`;
const ayar = { viewport: { width: 1440, height: 1000 }, locale: "tr-TR" };
const adim = async (ad, is) => {
  gunluk = []; t0 = Date.now(); let sonuc = "tamam";
  try { await is(); } catch (error) { sonuc = `HATA ${String(error.message || error).split("\n")[0]}`; }
  console.log(`DENEY ${ad}: ${sonuc} · ${s()} · istek ${gunluk.filter(x => x.includes("→")).length} · açık bağlantı ${baglanti} · yanıtsız: ${[...acik.values()].join(" ; ") || "yok"}`);
  if (sonuc !== "tamam") console.log(`   son istekler: ${gunluk.slice(-12).join(" | ")}`);
};
const git = page => page.goto(`${BASE}/`, { timeout: 12000 });
const giris = async page => { await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); await Promise.all([page.waitForEvent("load", { timeout: 12000 }), page.click('#hof-auth button[type="submit"]')]); };
const ana = async page => { await page.waitForSelector("#hof-side-settings", { timeout: 12000 }); await page.waitForTimeout(600); };

const browser = await tarayiciAc();
for (let i = 1; i <= 4; i += 1) await adim(`aynı tarayıcı, ${i}. ayrı oturum (öncekiler kapalı)`, async () => { const b = await browser.newContext(ayar); const p = await b.newPage(); try { await git(p); await giris(p); await ana(p); } finally { await b.close(); } });
const b1 = await browser.newContext(ayar); const sekmeler = [];
for (let i = 1; i <= 5; i += 1) await adim(`aynı oturum, ${i}. sekme (öbürleri açık)`, async () => { const p = await b1.newPage(); sekmeler.push(p); await git(p); if (i === 1) await giris(p); await ana(p); });
await adim("aynı oturum, sekmeler kapandı, yeni sekme", async () => { for (const p of sekmeler) await p.close(); const p = await b1.newPage(); await git(p); await ana(p); for (let i = 0; i < 3; i += 1) { await p.reload({ timeout: 12000 }); await ana(p); } });
await b1.close(); await browser.close();
// Gerçek kullanıcı: aynı profil, tarayıcı kapanıp yeniden açılır (dosyalar önbellekte).
const motor = (await import("playwright"))[motorAdi]; const profil = path.join(root, "profil");
for (let i = 1; i <= 3; i += 1) await adim(`tarayıcı kapanıp yeniden açıldı ${i}`, async () => { const b = await motor.launchPersistentContext(profil, { ...ayar, args: motorAdi === "chromium" ? ["--no-sandbox"] : [] }); try { const p = b.pages()[0] || await b.newPage(); await git(p); if (await p.$("#hof-auth input[name=username]")) await giris(p); await ana(p); await p.reload({ timeout: 12000 }); await ana(p); } finally { await b.close(); } });
console.log(`motor ${motorAdi} bitti`);
process.exit(0);
