// 2.5.2 KTA-2 — EKRAN: iki yeni / değişen iletinin kullanıcının gördüğü yerde okunması (DEVİR NEDEN DURDU; ders 57 — ekrana dokunan her değişiklikte ekran görüntüsü).
//   (f) 'Devir Denetimi Tutmadı' (BM-D4A5-1 (3) (b)): Yönetim › Yıl Sonu Devri › Ön İzleme › Denetle — yeni yılın kopyası TEST KANCASIYLA bozulur (__devirUygulamaTest.boz = "kasa":
//       yeni yılın devir kasa satırına +1,00 TL; ön koşul betikle ZORLA — ders 20). Beklenen: dört alanlı neden; Ne Oldu kullanıcı cümlesiyle (teknik değişmez adı YOK), fark 'Yeni yılda
//       100 Kasa (Nakit): beklenen … 1,00 TL fazlası'; canlı Mutabakat yeşil → 'bu bir program hatasıdır' + Devir Raporu'nu destek ekibine iletin.
//   (g) devirli cari silme (S-KTAH-2 = A): devir yapılır (kanca boş), 2026'da hareketi olup bakiyesi sıfır devreden cari 2027'de 'Sil' → sunucu 409 → 'Cari Silinemez' penceresi
//       devrin cümlesiyle ('2026 yılında kaydı var'); veri tabanında cari silinmedi. Devirsiz eşi (aynı cari devirden önce) de silinmezdi — sayı tek (hareket sayısı).
// Sayılar veri tabanından / API'den (ders 3); sahte saat 05.01.2027 (ders 13); lisans servisi yok (ders 30); en üstteki pencere (ders 39).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - İletide teknik değişmez adını gösteren kod ('Hesap Bazında Devirli = Devirsiz', 'Mutabakat Testi (Yeni Yıl)'): metinde aranır, YOK beklenir.
//   - Farkı yer söylemeden yazan kod: 'Yeni yılda 100 Kasa' beklenir (arşiv / yeni yıl ayrımı).
//   - Hareket sayımında arşivi okumayan kod: devirli caride Sil 200 döner, cari silinir — 409 + veri tabanında silinmemiş beklenir.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-kta2-ileti-252.mjs   (EKRAN_DIR=<klasör>; DEPO=<eski kod kopyası>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const hooks = (await imp("server/routes/devir.mjs")).__devirUygulamaTest;

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-kta2-ileti-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const NOW = { time: NOW_ISO, fixed: true };
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-kta2-ileti-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false, integrityScan: false };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    restarts += 1;
    await app.close();
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;
const readDb = (sql, ...args) => {
  const db = new DatabaseSync(app.config.dbPath, { readOnly: true });
  try {
    return db.prepare(sql).all(...args);
  } finally {
    db.close();
  }
};

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const page = await context.newPage();
page.setDefaultTimeout(30000);
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
const api = (method, url, body) =>
  page.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, code: json?.code || "", data: json && "ok" in json ? (json.data ?? json) : json };
    },
    [method, url, body],
  );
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
const text = sel => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const TEKNIK = /Hesap Bazında Devirli|Mutabakat Testi \(Yeni Yıl\)|Arşivde Kesim Gününden|Tek Borç Sırasına Bağlı|degismez|devir-account-delete|account-has-movements|undefined|\bnull\b|NaN|\[object/;
const alintila = (yer, value) => console.log(`CUMLE ${JSON.stringify({ tz: process.env.TZ || "", yer, metin: value })}`);

const toPreview = async () => {
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-basla]");
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  const stops = await page.$$eval('#adm-devir [data-devir-nedenler="durdurur"] [data-devir-neden]', nodes => nodes.map(node => node.innerText.replace(/\s+/g, " ").slice(0, 200)));
  ok(stops.length === 0, `Ön Denetim temiz (durduran: ${stops.join(" · ") || "yok"})`);
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  await page.focus('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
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

  // Veri (KDV'siz — devri durduran KDV nedeni olmasın): kasa açılışı, müşteri borcu + tahsilatı; 'Sıfırlanan Cari' 2026'da 400 borç + 400 tahsilat (bakiye 0).
  await must("kasa açılışı", api("POST", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  const c = (await must("müşteri", api("POST", "/api/workspace/accounts", { name: "Deniz Yapı", type: "customer" }))).id;
  await must("borç", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "1000", date: "2026-12-10", note: "Aralık borcu" }));
  await must("tahsilat", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "500", date: "2026-12-20", method: "cash", cashForce: true }));
  const z = (await must("sıfırlanan", api("POST", "/api/workspace/accounts", { name: "Sıfırlanan Cari", type: "customer" }))).id;
  await must("borç z", api("POST", `/api/workspace/accounts/${z}/entries`, { kind: "debt", amount: "400", date: "2026-11-10", note: "Kasım borcu" }));
  await must("tahsilat z", api("POST", `/api/workspace/accounts/${z}/entries`, { kind: "in", amount: "400", date: "2026-11-20", method: "cash", cashForce: true }));

  // ---------- (f) Denetle: yeni yılın kopyası bozulur → 'Devir Denetimi Tutmadı' ----------
  await toPreview();
  Object.assign(hooks, { boz: "kasa" });
  await page.click("#adm-devir [data-devir-dene]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector("#adm-devir [data-devir-dene-sonuc]", { timeout: 120000 });
  Object.assign(hooks, { boz: "" });
  const sonuc = await text("#adm-devir [data-devir-dene-sonuc]");
  alintila("devir-denetimi-tutmadi", sonuc);
  ok(/Devir Denetimi Tutmadı/.test(sonuc), "başlık 'Devir Denetimi Tutmadı'");
  ok(sonuc.includes("Ne Oldu") && sonuc.includes("Ne Yapmalı") && sonuc.includes("Nereye"), "dört alanlı neden kartı");
  ok(/Yeni yılda 100 Kasa/.test(sonuc), "fark yeriyle ('Yeni yılda 100 Kasa')");
  ok(/son denetimden geçmedi/.test(sonuc) && /program hatasıdır/.test(sonuc) && /destek ekibine/.test(sonuc), "kullanıcı cümlesi: canlı yeşil → program hatası, Devir Raporu'nu destek ekibine iletin");
  ok(!TEKNIK.test(sonuc), `teknik ad / iç kod yok (${(sonuc.match(TEKNIK) || [""])[0]})`);
  ok(readDb("SELECT COUNT(*) AS n FROM cash_entries WHERE devir_run <> ''")[0].n === 0, "canlı dosya değişmedi (devir satırı yok)");
  await page.$eval("#adm-devir [data-devir-dene-sonuc]", node => node.scrollIntoView({ block: "start" }));
  await shot("01-devir-denetimi-tutmadi");

  // ---------- Devir (kanca boş): aynı Ön İzleme'de yeniden Denetle ----------
  await page.waitForSelector("#adm-devir [data-devir-dene]");
  await page.click("#adm-devir [data-devir-dene]");
  await page.click(`${TOP} [data-answer="yes"]`);
  await page.waitForSelector("#adm-devir [data-devir-dene-sonuc]", { timeout: 120000 });
  ok(/Denetim Tamam/.test(await text("#adm-devir [data-devir-dene-sonuc]")), "kanca boşken Denetle: 'Denetim Tamam'");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sonuc="tamam"]', { timeout: 240000 });
  ok(restarts === 1, `devir tamam, program bir kez yeniden başladı (${restarts})`);

  // ---------- (g) devirli caride Sil → 'Cari Silinemez' (devrin cümlesi) ----------
  ok(readDb("SELECT COUNT(*) AS n FROM account_entries WHERE account_id = ?", z)[0].n === 0, "Sıfırlanan Cari'nin yeni yılda satırı yok (bakiye 0 devretti)");
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const accWin = ".hof-accounts-modal";
  await page.evaluate(id => window.HOF.accounts.open(id), z);
  await page.waitForSelector(`${accWin} [data-act="delete"]`);
  await page.waitForTimeout(400);
  const silPasif = await page.$eval(`${accWin} [data-act="delete"]`, node => node.disabled);
  console.log(`  [ekran] Sil düğmesi ${silPasif ? "PASİF" : "açık"}; neden: “${await text(`${accWin} [data-delete-block]`)}”`);
  if (!silPasif) {
    await page.click(`${accWin} [data-act="delete"]`);
    await page.waitForSelector(`${TOP} [data-answer="yes"]`);
    await page.click(`${TOP} [data-answer="yes"]`);
    const blocked = await page.waitForFunction(sel => [...document.querySelectorAll(sel)].some(node => /Silinemez|Silinmez/.test(node.textContent)), MODAL, { timeout: 8000 }).then(() => true).catch(() => false);
    const pencere = blocked ? `${await text(`${TOP} .hof-modal-title`)} | ${await text(`${TOP} .hof-modal-text`)}` : "";
    alintila("devirli-cari-sil", pencere);
    ok(blocked && /2026 yılında kaydı var/.test(pencere) && !TEKNIK.test(pencere), `pencere devrin cümlesiyle: “${pencere.slice(0, 300)}”`);
    await page.waitForTimeout(300);
    await shot("02-devirli-cari-silinmez");
  } else {
    const neden = await text(`${accWin} [data-delete-block]`);
    alintila("devirli-cari-sil-pasif", neden);
    ok(/2026 yılında kaydı var/.test(neden) && /Pasife Al/.test(neden) && !TEKNIK.test(neden), `Sil pasif, nedeni devrin cümlesiyle: “${neden.slice(0, 200)}”`);
    await page.$eval(`${accWin} [data-delete-block]`, node => node.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    await shot("02-devirli-cari-sil-pasif");
  }
  ok(readDb("SELECT deleted_at AS d FROM accounts WHERE id = ?", z)[0].d === null, "veri tabanı: Sıfırlanan Cari silinmedi");
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-kta2-ileti-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
