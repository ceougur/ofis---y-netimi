// EKSİ KASA YÜRÜYÜŞÜ (ana oturum; 2.5.4 EH-5): Kasa'sı 31 Aralık'ta EKSİ olan ilk şirkette (001; program yeniden açılır) Yıl Sonu Devri, hepsi EKRANDAN.
// Kullanım: gunluk.sh <ağaç> <etiket> eksi-kasa-254.mjs
// BEKLENEN (elle): 10.12 Tahsilat 200, Ödeme 900 (program sorar, 'Yine de Kaydet') → Kasa −700 · 05.01 devir durmaz, 'Eksi Kasa' bilgisini yazar → Kasa −700 · 06.01 Tahsilat 1.000 → 300.
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = path.resolve(process.env.DEPO);
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const { saat: akan } = await imp("test/fixtures/para-254-ortak.mjs");
const OUT = path.resolve(process.env.EKRAN_DIR);
fs.mkdirSync(OUT, { recursive: true });
const DUR = Number(process.env.DUR || 99);
const PASS = "Prova-Admin-2026!";
const saat = akan("2026-12-01");
const kok = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "eksi-kasa-254-"));
const ac = () => createApp({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), logLevel: "warn", scheduleBackups: false, now: saat.now, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0".repeat(64) } });
// Servis yöneticisi benzetimi: program yeniden başlatma isteyince kapanır, 3 sn sonra aynı klasörlerle aynı kapıda açılır.
let app = null;
let kapi = 0;
let yenidenAcilis = 0;
const programiAc = async () => {
  app = ac();
  app.onRestartRequest(async () => { yenidenAcilis += 1; await app.close(); await new Promise(r => setTimeout(r, 3000)); await programiAc(); });
  ({ port: kapi } = await app.listen(kapi, "127.0.0.1"));
};
await programiAc();
const BASE = `http://127.0.0.1:${kapi}`;
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const hatalar = [];
page.on("pageerror", e => hatalar.push(e.message));
let gecti = 0;
let kaldi = 0;
let no = 0;
const ok = (c, l) => { if (c) gecti += 1; else kaldi += 1; console.log(`  ${c ? "✓" : "✗"} ${l}`); return Boolean(c); };
const uyu = ms => new Promise(r => setTimeout(r, ms));
const shot = async (ad, tam = false) => { no += 1; await uyu(400); await page.screenshot({ path: path.join(OUT, `${String(no).padStart(2, "0")}-${ad}.png`), fullPage: tam }); };
const duz = s => String(s || "").replace(/\s+/g, " ").trim();
const metin = async sel => duz(await page.$eval(sel, n => n.innerText).catch(() => ""));
const gun = async g => { saat.gun(g); await context.clock.setFixedTime(saat.now()); };
const ust = () => page.locator(TOP);
const kapat = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) { await page.keyboard.press("Escape"); await uyu(350); }
  if (await page.$(MODAL)) throw new Error(`pencere kapanmadı: ${(await metin(TOP)).slice(0, 200)}`);
};
const menu = async (eylem, bekle) => { await kapat(); await page.click(`#hof-sidecard [data-action="${eylem}"]`); await page.waitForSelector(`${TOP} ${bekle}`); await uyu(700); };
const yaz = async (sel, deger) => { await page.click(sel, { clickCount: 3 }); await page.keyboard.type(String(deger), { delay: 35 }); };
const giris = async () => {
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-auth input[name=username], #hof-sidecard, #hof-start");
  if (await page.$("#hof-auth input[name=username]")) {
    await page.fill("#hof-auth input[name=username]", "admin");
    await page.fill("#hof-auth input[name=password]", PASS);
    await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  }
  await page.waitForSelector("#hof-start, #hof-sidecard", { timeout: 60000 });
};
const adim = async (n, ad, is) => {
  if (n > DUR) return;
  console.log(`\n■ ${n} ${ad}`);
  await is();
};
try {
  const kasa = async () => { await menu("cash", ".hof-cash-table, [data-add]"); await uyu(600); return metin(TOP); };
  const hareket = async (yon, tutar, aciklama) => {
    await kasa();
    await page.click(`${TOP} [data-add="${yon}"]`);
    await page.waitForSelector(`${TOP} form [name="amount"]`); await uyu(400);
    await yaz(`${TOP} form [name="amount"]`, tutar);
    await page.click(`${TOP} form [name="description"]`); await page.keyboard.type(aciklama, { delay: 25 });
    await page.click(`${TOP} form button[type="submit"]`); await uyu(1200);
    let soru = "";
    if (await page.$(`${TOP} [data-answer="yes"]`)) { soru = await metin(TOP); await shot(`soru-${yon}`); await page.click(`${TOP} [data-answer="yes"]`); await uyu(1200); }
    return soru;
  };
  const yonetim = async (ek = "") => { await page.goto("about:blank"); await page.goto(`${BASE}/admin.html${ek}`); await page.waitForSelector("#adm-period-status", { state: "attached", timeout: 60000 }); if (!ek) await page.click('.adm-tabs [data-tab="system"]'); await uyu(2500); };
  const DEV = "#adm-devir";
  await adim(1, "10.12.2026: Kasa eksiye düşer (program sorar)", async () => {
    await gun("2026-12-10"); await giris(); await uyu(1500); await kapat();
    const s1 = await hareket("in", 200, "Danışmanlık");
    ok(s1 === "", "artı harekette soru yok");
    const s2 = await hareket("out", 900, "Kira");
    ok(/Kasa Eksiye Düşecek/.test(s2) && /700,00/.test(s2), `ödemede soru: ${s2.slice(0, 260)}`);
    const k = await kasa();
    ok(/[-−]\s?₺?\s?700,00/.test(k), `Kasa −700: ${k.slice(0, 420)}`);
    await shot("kasa-aralik");
  });
  await adim(2, "05.01.2027: Yıl Sonu Devri, bütün adımlar ekrandan", async () => {
    await gun("2027-01-05"); await giris(); await uyu(1200); await kapat();
    await yonetim("#devir");
    await page.waitForSelector(`${DEV} [data-devir-basla]`);
    await page.click(`${DEV} [data-devir-basla]`);
    for (const a of [1, 2, 3, 4]) {
      await page.waitForSelector(`${DEV} [data-devir-sihirbaz][data-adim="${a}"] [data-devir-ileri]:not([disabled])`, { timeout: 90000 });
      await uyu(700);
      if (a === 2) {
        const durduran = await page.$$(`${DEV} [data-devir-neden="durdurur"]`);
        const uyarilar = await page.$$eval(`${DEV} [data-devir-neden]:not([data-devir-neden="durdurur"])`, l => l.map(n => n.innerText.replace(/\s+/g, " ").trim()));
        ok(durduran.length === 0, `devri durduran neden yok (${durduran.length})`);
        ok(uyarilar.some(u => /Kasa/.test(u) && /eksi/i.test(u) && /700,00/.test(u)), `'Eksi Kasa' bilgisi: ${uyarilar.join(" || ").slice(0, 1100)}`);
        await shot("on-denetim", true);
      }
      if (a === 4) { console.log("    ön izleme:", (await metin(`${DEV} [data-devir-sihirbaz]`)).slice(0, 1200)); await shot("on-izleme", true); }
      await page.click(`${DEV} [data-devir-ileri]`);
    }
    await page.waitForSelector(`${DEV} [data-devir-sihirbaz][data-adim="5"]`); await uyu(700);
    await page.click(`${DEV} [data-devir-sihirbaz][data-adim="5"] [data-devir-ileri]`);
    await page.waitForSelector(`${DEV} [data-devir-sonuc]`, { timeout: 240000 }); await uyu(900);
    const r = await metin(`${DEV} [data-devir-sonuc]`);
    ok(/2026 yılı 31\.12\.2026 tarihinde devredildi/.test(r), `sonuç: ${r.slice(0, 400)}`);
    ok(yenidenAcilis === 1, `program bir kez yeniden açıldı (${yenidenAcilis})`);
    await shot("devir-sonuc");
  });
  await adim(3, "06.01.2027: yeni yılın kasası, tahsilat, Açılış Bakiyesi penceresi, Mutabakat Testi", async () => {
    await gun("2027-01-06"); await uyu(3000); await giris(); await uyu(1500); await kapat();
    const k1 = await kasa();
    ok(/[-−]\s?₺?\s?700,00 Nakit Kasa/.test(k1), `yeni yıl −700 ile açılır: ${k1.slice(0, 420)}`);
    await shot("kasa-ocak");
    const s = await hareket("in", 1000, "Tahsilat");
    ok(s === "", `tahsilatta soru yok ${s.slice(0, 200)}`);
    const k2 = await kasa();
    ok(/₺\s?300,00 Nakit Kasa/.test(k2), `Kasa 300: ${k2.slice(0, 420)}`);
    await shot("kasa-ocak-tahsilat");
    const acilis = page.locator(TOP).getByRole("button", { name: "Açılış Bakiyesi", exact: true });
    if (await acilis.count()) { await acilis.click(); await uyu(1200); console.log("    Açılış Bakiyesi penceresi:", (await metin(TOP)).slice(0, 700)); await shot("acilis-bakiyesi"); }
    await yonetim();
    await page.waitForFunction(() => (document.querySelector("#adm-integrity-status")?.textContent || "").trim().length > 5, null, { timeout: 60000 }).catch(() => {});
    await uyu(2500);
    const m = await metin("#adm-integrity-status");
    ok(/tutarlı|sorun yok|uyumlu|farksız/i.test(m), `Mutabakat Testi: ${m.slice(0, 500)}`);
  });
} catch (e) {
  kaldi += 1;
  console.log("  ✗ beklenmeyen hata:", (e?.stack || String(e)).slice(0, 900));
  await shot("hata").catch(() => {});
  console.log("    ekranda:", (await metin(TOP)).slice(0, 700));
} finally {
  if (hatalar.length) { kaldi += 1; console.log("  ✗ sayfa hatası:", hatalar.join(" | ").slice(0, 500)); }
  await browser.close().catch(() => {});
  await app.close().catch(() => {});
}
console.log(`eksi-kasa-254: ${gecti} denetim geçti, ${kaldi} başarısız`);
process.exit(kaldi ? 1 : 0);
