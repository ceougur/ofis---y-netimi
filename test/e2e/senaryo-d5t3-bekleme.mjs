// 2.5.2 D5 TUR 3 — EKRAN: İKİ ŞİRKET AYNI ANDA — başka şirketin devir işi sürerken 001'in Yıl Sonu Devri'si ve 503 'Şirket Bakımda' (tasarım d5t3-tasarim.md §1, §4, §6).
// Ön koşul betikle ZORLA kurulur (ders 20): 002'nin Devri Yenile'si Bitir'de takasın ortasında DURDURULUR (__devirUygulamaTest.takasOl = "kapat" — süreç ölümü benzetimi; iş yeniden
// başlatmaya kadar 'running', tek devir kilidi tutulur, 002 bakımda).
// Akış: 001 ve 002 devirli → 002 Yıl Sonu Devri: Devri Yenile AÇIK ('hazir') → 002 Yenile + Bitir takasta durur → 001 Yıl Sonu Devri: Devri Yenile PASİF + 'Devri Yenile: <neden>.' + dört alanlı
//   neden, oturuma dönüş YOK ('engel' — başka şirketin işi) → 001 Yönetim › Yedekler › Yedek Al (ortak katman yazması) → 503: pencerede Türkçe cümle (iç kod / İngilizce / boş yok),
//   yedek SAYISI değişmez → bu sırada 001'in sıradan yazması (cari aç) 200 ve veri tabanında var → program yeniden başlar (002 önceki çiftinde) → aynı Yedek Al başarılı, yedek sayısı +1.
// Sayılar veri tabanından / API'den (ders 3); sahte saat (ders 13); lisans servisi yok (ders 30); en üstteki pencere (ders 39).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - 'engel'de is alanını dönüşe çeviren kod: 001'de 'Oturuma Dön' YOK beklenir (iş 002'nin).
//   - 503'ü ham kodla / İngilizceyle gösteren kod: form hatası ve pencere metninde 'maintenance' / 'Service Unavailable' / boş YOK; sunucunun Türkçe cümlesi AYNEN.
//   - Bakım kapısını 001'in sıradan yazmasına da uygulayan (ya da istemcide her yazmayı engelleyen) kod: takas sırasında 001'e cari açma 200 ve veri tabanında 1 kayıt beklenir.
//   - Reddi 'başarılı' sayan kod: 503'te yedek sayısı AYNI, takastan sonra +1 (iki ayrı sayı).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t3-bekleme.mjs   (EKRAN_DIR=<klasör>; DEPO=<eski kod kopyası>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { basicScenario, takas, at } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, read, yenileBaslat, yenileBekle } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const hooks = (await imp("server/routes/devir.mjs")).__devirUygulamaTest;

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5t3-bekleme");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const TZ = process.env.TZ || "";
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const R = "sirket-001";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5t3-bekleme-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    await app.close();
    restarts += 1;
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const apiOf = target => {
  const call = async (method, url, body) => {
    for (let i = 0; ; i += 1) {
      try {
        return await target.evaluate(
          async ([method, url, body]) => {
            const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
            const json = await res.json().catch(() => null);
            return { status: res.status, code: json?.code || "", data: json && "ok" in json ? (json.data ?? json) : json };
          },
          [method, url, body],
        );
      } catch (error) {
        if (i > 60) throw error;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  };
  return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body) };
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const text = (target, sel) => target.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const KOD = /yenile:|devir:|bakim-kapisi|\bmaintenance\b|Service Unavailable|undefined|\bnull\b|NaN|\[object|\b(?:Error|error|failed|not found|Internal)\b/;
const temiz = value => Boolean(String(value || "").trim()) && !KOD.test(String(value));
const alintila = (yer, value) => console.log(`CUMLE ${JSON.stringify({ tz: TZ, yer, metin: value })}`);
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};
const page = await context.newPage();
page.setDefaultTimeout(30000);
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`) });
const yedekSayisi = async api => {
  const data = await must("yedekler", api.get("/api/admin/backups"));
  // Yanıt dizi (backupView); 001'in elle yedeği adından: destekofis-001-…-manuel.sqlite.
  const list = Array.isArray(data) ? data : data.backups || data.items || [];
  return list.filter(item => /destekofis-001-.*-manuel\.sqlite/.test(item.name || item.file || JSON.stringify(item))).length;
};
try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const api = apiOf(page);
  // ---------- Veri: 001 devri (yeniden başlar), 002 devri ----------
  await basicScenario(api);
  await takas(api);
  for (let i = 0; restarts < 1 && i < 600; i += 1) await new Promise(resolve => setTimeout(resolve, 100));
  ok(restarts === 1, `001 devri: program yeniden başladı (${restarts})`);
  const co = (await must("002", api.post("/api/companies", { name: "Yarış Şirketi" }))).company.id;
  await basicScenario(api, co);
  const done = await takas(api, { company: co });
  ok(done.job.state === "done", `002 devri tamam (${done.job.state})`);

  // ---------- 002: 'hazir' → düğme açık ----------
  await must("seçim 002", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)) && !(await page.$("#adm-devir [data-devir-yenile-neden]")), "002 hazır: Devri Yenile açık, neden yok");
  await shot("01-002-hazir");

  // ---------- 002'nin Bitir'i takasın ortasında durur (ön koşul betikle) ----------
  const job = await yenileBaslat(api, co);
  Object.assign(hooks, { takasOl: "kapat" });
  ok((await api.post(`/api/admin/devir/yenile/${job.id}/bitir`, {})).status === 200, "002 Bitir başladı");
  const held = await yenileBekle(api, job.id, item => item.asama === "yenile-takas-kapat" || item.state !== "running");
  ok(held.state === "running" && held.asama === "yenile-takas-kapat", `002 takasın ortasında durdu (${held.state} ${held.asama})`);

  // ---------- 001: 'engel' → düğme pasif + neden; oturuma dönüş yok ----------
  await must("seçim 001", api.post("/api/companies/select", { id: R }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  const durum = (await must("arşivler", api.get("/api/admin/devir/archives"))).archives.find(item => item.companyId === R && String(item.year) === YIL);
  ok(durum?.yenile?.durum === "engel" && durum.yenile.mumkun === false, `sunucu: 001 engel (${JSON.stringify({ durum: durum?.yenile?.durum, is: durum?.yenile?.is || "" })})`);
  ok(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled), "001 engel: Devri Yenile PASİF");
  const neden = await text(page, "#adm-devir [data-devir-yenile-neden]");
  alintila("engel-neden", neden);
  ok(neden === `Devri Yenile: ${String(durum.yenile.neden.baslik).replace(/[.!]+$/, "")}.` && temiz(neden), `neden: ${neden}`);
  const kart = await text(page, "#adm-devir [data-devir-yenile-neden-kutu] [data-devir-neden]");
  alintila("engel-kart", kart);
  ok(kart.includes("Ne Oldu") && kart.includes("Ne Yapmalı") && temiz(kart), `dört alanlı neden: ${kart.slice(0, 180)}`);
  ok(!(await page.$("#adm-devir [data-devir-yenile-izle]")), "engel: oturuma dönüş YOK (iş başka şirketin)");
  await shot("02-001-engel");

  // ---------- 001: Yedek Al (ortak katman yazması) → 503, Türkçe; yedek sayısı aynı ----------
  const yedekOnce = await yedekSayisi(api);
  await fresh(page, `${BASE}/admin.html#backups`);
  await page.waitForSelector("#adm-backup-now");
  await page.click("#adm-backup-now");
  await page.waitForSelector(`${TOP} form select[name=scope]`);
  await page.selectOption(`${TOP} form select[name=scope]`, "one");
  await page.keyboard.press("Tab");
  await page.click(`${TOP} form button[type=submit]`);
  await page.waitForFunction(sel => (document.querySelector(sel)?.textContent || "").trim().length > 0, `${TOP} .hof-form-error`, { timeout: 30000 });
  const formHata = await text(page, `${TOP} .hof-form-error`);
  alintila("yedek-al-503-form", formHata);
  ok(temiz(formHata) && formHata.includes("bu sırada kayıt girilemez") && formHata.includes("Birkaç dakika sonra yeniden deneyin"), `Yedek Al formunda Türkçe bakım cümlesi: ${formHata}`);
  await shot("03-yedek-al-503-form");
  await page.click(`${TOP} [data-cancel]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible select[name=scope]"), null, { timeout: 10000 });
  await page.waitForTimeout(500); // kapanma geçişi bitsin (ekran görüntüsü bakım penceresini göstersin)
  ok((await yedekSayisi(api)) === yedekOnce, `503: yedek sayısı aynı (${yedekOnce})`);
  // Pencere açık değilken aynı istek: bakım penceresi (başlık + dört alan).
  const dogrudan = await page.evaluate(() => HOF.api("/api/admin/backups", { method: "POST", body: { scope: "one", companyId: "sirket-001" } }).then(() => ({ status: 200 }), error => ({ status: error.status, message: error.message })));
  ok(dogrudan.status === 503 && temiz(dogrudan.message), `istek 503 ve iletisi Türkçe (${dogrudan.status}: ${dogrudan.message})`);
  await page.waitForSelector(`${TOP} [data-devir-bakim]`);
  const baslik = await text(page, `${TOP} .hof-modal-title`);
  const govde = await text(page, `${TOP} [data-devir-bakim]`);
  alintila("bakim-penceresi", `${baslik} | ${govde}`);
  ok(baslik === "Şirket Bakımda" && govde.includes("Ne Oldu") && govde.includes("Ne Yapmalı") && govde.includes("Nereye") && temiz(govde), `bakım penceresi: ${baslik} | ${govde.slice(0, 200)}`);
  await page.waitForTimeout(400);
  await shot("04-bakim-penceresi");
  await page.keyboard.press("Escape");
  ok((await yedekSayisi(api)) === yedekOnce, "ikinci 503: yedek sayısı yine aynı");
  // 001'in sıradan yazması bakım kapısına takılmaz (002 bakımda, 001 değil).
  const cari = await api.post("/api/workspace/accounts", { name: "Takas Sırasında Cari", type: "customer" });
  ok(cari.status === 200, `takas sırasında 001'e cari açma 200 (${cari.status})`);
  ok(Number(read(app.config.dbPath, "SELECT COUNT(*) AS n FROM accounts WHERE name = 'Takas Sırasında Cari'")[0].n) === 1, "veri tabanında 1 kayıt");

  // ---------- Takastan sonra (yeniden başlatma): aynı Yedek Al başarılı ----------
  Object.assign(hooks, { takasOl: "" });
  await app.close();
  restarts += 1;
  await open();
  const s002 = (await must("arşivler", api.get("/api/admin/devir/archives"))).archives.find(item => item.companyId === co && String(item.year) === YIL);
  ok(s002?.yenile?.durum === "hazir", `yeniden açılış: 002 yeniden hazır (${s002?.yenile?.durum})`);
  await fresh(page, `${BASE}/admin.html#backups`);
  await page.waitForSelector("#adm-backup-now");
  await page.click("#adm-backup-now");
  await page.waitForSelector(`${TOP} form select[name=scope]`);
  await page.selectOption(`${TOP} form select[name=scope]`, "one");
  await page.click(`${TOP} form button[type=submit]`);
  await page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /Yedek alındı/.test(node.textContent)), null, { timeout: 60000 });
  const toast = await page.$$eval(".hof-toast", list => list.map(node => node.textContent.replace(/\s+/g, " ").trim()).find(value => /Yedek alındı/.test(value)) || "");
  alintila("yedek-al-basarili", toast);
  ok((await yedekSayisi(api)) === yedekOnce + 1, `takastan sonra yedek sayısı +1 (${yedekOnce} → ${await yedekSayisi(api)})`);
  await shot("05-yedek-al-basarili");
  await must("seçim 001", api.post("/api/companies/select", { id: R }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)), "takastan sonra 001: Devri Yenile yeniden açık");
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
  void at;
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  Object.assign(hooks, { takasOl: "" });
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t3-bekleme: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
