// 2.5.1 KİLİT PAKETİ — S-KD2-3 = A ekranı (KULLANICI 27.11.2026 18:16 UTC, AYNEN: "önerlerini uygula" — Kural Değişikliği Farkı Düzeltme Fişi etkinken Dönem Kilidi'nin 'Kilidi Aç'ı
// REDDEDİLİR; program açık Türkçe iletiyle 'önce düzeltme fişini ters kaydedin' der; kalıcı ürün kararı: pasif düğmenin nedeni görünür yazı). Kullanıcı gözüyle, gerçek tıklama ve
// insan hızında (ders 12): Yönetim › Sistem › Dönem Kilidi ve Mutabakat'ta Kilidi Kaldır PASİF + neden yazısı (fiş numarası, Ters Kaydet adımı); kilidi daha erken güne almak (Kilitle)
// reddedilir, bildirim nedeni söyler, kilit değişmez (veri tabanı — ders 3); Kural Farkı Düzeltme penceresinde fiş Ters Kaydet ile geri alınınca düğme açılır, neden kalkar; Kilidi Kaldır
// → onay → kilit kalkar (veri tabanı). Veri: programın ürettiği v2.4.9 fikstürü (surum-2.4.9-s127); fiş API'den yazılır. Saat sahte ve sabit (ders 13); lisans servisi yok (ders 30);
// pencere seçicisi son görünen pencere (ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur (eski kod: düğme etkin, neden yok → kırmızı).
// Çalıştırma: node test/e2e/senaryo-kilit-kural-farki-251.mjs   (CI listesine eklenecek — kilit paketi raporu)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const { readFixture, unpackFixture } = await imp("test/guvenilirlik/fikstur.mjs");

const OUT = path.join(HERE, "artifacts", "senaryo-kilit-kural-farki-251");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const NAME = "surum-2.4.9-s127";
const meta = readFixture(NAME);
const TODAY = meta.oncesi?.today || String(meta.now || "").slice(0, 10);
const LOCK = meta.lockedUntil;
const fixture = unpackFixture(NAME);
const server = await bootVersion(CURRENT, { dataDir: fixture.dataDir, backupDir: fixture.backupDir, maxCompanies: 10, now: { time: `${TODAY}T12:00:00+03:00`, fixed: true }, integrityScan: false });
const app = server.app;
const BASE = server.base;
const browser = await chromium.launch();
const errors = [];
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
let page = null;
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`), fullPage: true });
};
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    failed += 1;
    console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
    await shot("hata").catch(() => null);
  }
};
const MODAL = ".hof-modal-backdrop.is-visible";
const top = () => page.locator(`${MODAL}:nth-last-child(1 of ${MODAL})`);
const human = () => page.waitForTimeout(250);
const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const dayText = iso => iso.split("-").reverse().join(".");
async function openSystem() {
  await page.goto(`${BASE}/admin.html#system`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="system"]');
  await page.waitForSelector("#adm-period-clear", { state: "visible", timeout: 60000 });
  await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 30000 });
  await human();
}

try {
  await app.ledger.snapshots.runPending();
  const api = await server.login();
  const view = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
  const posted = await api.post("/api/admin/ledger/rule-diff-correction", { requestId: `kkd-e2e-${process.pid}-00000001`, digest: view.digest, confirm: true });
  const voucher = posted.data?.voucher;
  ok(posted.status === 200 && voucher?.noText, `ön koşul: Kural Farkı Düzeltme Fişi yazıldı (${voucher?.noText})`);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  await step("Etkin fiş varken Kilidi Kaldır PASİF; nedeni düğmenin yanında görünür yazı (fiş numarası, Ters Kaydet adımı, gidilecek yer)", async () => {
    await openSystem();
    ok(await page.locator("#adm-period-clear").isDisabled(), "Kilidi Kaldır pasif");
    const note = page.locator("#adm-period-unlock-note");
    ok(await note.isVisible(), "neden yazısı görünür");
    const text = (await note.textContent()).replace(/\s+/g, " ").trim();
    console.log(`  neden: ${text}`);
    ok(text.startsWith("Kilidi Kaldır kullanılamıyor:"), "yazı nedenin başlığıyla");
    ok(text.includes(voucher.noText) && text.includes("Ters Kaydet") && text.includes("Kural Farkı Düzeltme Fişi") && text.includes(`${dayText(LOCK)} ve öncesi`), "fiş numarası, kilitli dönem, Ters Kaydet adımı ve ekran adı yazıda");
    await shot("kilidi-kaldir-pasif-neden");
  });

  await step("Kilidi daha erken güne almak (Kilitle) reddedilir: bildirim nedeni söyler, kilit değişmez (veri tabanı)", async () => {
    const earlier = `${LOCK.slice(0, 4)}-06-30`;
    await page.fill("#adm-period-date", earlier);
    await human();
    await page.click("#adm-period-save");
    const toast = page.locator(".hof-toast", { hasText: "Ters Kaydet" }).last();
    await toast.waitFor({ timeout: 30000 });
    const text = (await toast.textContent()).replace(/\s+/g, " ").trim();
    console.log(`  bildirim: ${text}`);
    ok(text.includes(`${dayText(earlier)} gününe alınırsa`) && text.includes(voucher.noText), "bildirimde yeni gün ve fiş numarası");
    ok(lockOf() === LOCK, `kilit değişmedi (${lockOf()})`);
    await shot("geriye-alma-reddi");
  });

  await step("Kural Farkı Düzeltme'de fiş Ters Kaydet ile geri alınır → Kilidi Kaldır açılır, neden kalkar", async () => {
    await openSystem();
    await page.click("#adm-rule-diff-open");
    const button = top().locator(`[data-rule-diff-reverse="${voucher.id}"]`);
    await button.waitFor({ timeout: 60000 });
    await human();
    await shot("kural-farki-penceresi");
    await button.click();
    await human();
    await top().locator('[data-answer="yes"]').click();
    await page.locator(".hof-toast", { hasText: "ters kaydedildi" }).last().waitFor({ timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector("#adm-period-clear")?.disabled, null, { timeout: 30000 });
    await human();
    ok(!(await page.locator("#adm-period-clear").isDisabled()), "Kilidi Kaldır etkin");
    ok(!(await page.locator("#adm-period-unlock-note").isVisible()), "neden yazısı kalktı");
    ok(app.store.get("SELECT COUNT(*) AS n FROM ledger_vouchers WHERE reversal_of = ?", voucher.id).n === 1, "veri tabanı: fiş ters kaydedildi");
    await shot("ters-kayit-sonrasi");
  });

  await step("Kilidi Kaldır → onay → kilit kalkar (veri tabanı)", async () => {
    await page.click("#adm-period-clear");
    await human();
    await top().locator('[data-answer="yes"]').click();
    await page.locator(".hof-toast", { hasText: "Dönem kilidi kaldırıldı." }).last().waitFor({ timeout: 30000 });
    ok(lockOf() === "", `kilit kalktı (${JSON.stringify(lockOf())})`);
    await shot("kilit-kaldirildi");
  });
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.join(" | ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await browser.close().catch(() => null);
  await server.close().catch(() => null);
  fixture.cleanup();
}
console.log(`\n${failed ? "BAŞARISIZ" : "TAMAM"}: ${passed} denetim geçti, ${failed} başarısız.`);
console.log(`\n# tests ${passed + failed}\n# pass ${passed}\n# fail ${failed}`);
process.exitCode = failed ? 1 : 0;
