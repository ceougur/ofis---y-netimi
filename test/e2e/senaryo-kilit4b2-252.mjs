// 2.5.2 KİLİT TUR 4b-2 — S-SONDA-K1 = A ekranı (KULLANICI 04.12.2026 ~10:43 UTC, AYNEN: "önerini uygula bunuda tur 11 e alabilirsen al, karar senin" — S-SONDA-K1 = A; BAŞ MİMAR KARARI:
// kodu kilit turunda): Kural Farkı Düzeltme ön izlemesi fişin TAMAMI fazlayken (kilitli dönemde düzeltilecek fark 0, etkin fiş var — BM-K4B2-0 (2)) kilit hangi günde olursa olsun yeni fiş
// ÖNERMEZ; fazla fişi adıyla ('Fiş 2026-000001') gösterip Ters Kaydet'e yönlendirir; kilitsizken de adıyla söyler. Ekran ile Mutabakat Testi AYNI yolu gösterir.
// Veri (BM-SONDA-K1): programın ürettiği v2.4.9 fikstürü → 2.5.1'in GERÇEK koduyla (etiket v2.5.1 — test/fixtures/kilit4b1-veri251.mjs) Fiş 2026-000001 (01.01.2026, 22.300,00 TL) → 2.5.1'de
// kilit kaldırılır (2.5.1 reddetmiyordu) → 2.5.2'de dört yer: kilitsiz, YENİDEN KİLİT 30.09.2025, 30.12.2025, 31.12.2025 (kilit EKRANDAN — Dönem Kilidi). Her yerde: ekranın nedeni = sunucunun
// alanı, fazla fiş adıyla + ters kaydettirir, Fişi Kaydet pasif, Mutabakat Testi aynı yol; 30.09 / 30.12'de (kilit fişin yılından geriye — S185 = A) neden 'kendi yılında ters kaydedin' (BM-SONDA-K1 (3),
// değişmez); kilitsiz ve 31.12'de 'artık fazla; yeni düzeltme fişi önerilmez … Ters Kaydet ile ters kaydedin' (S-SONDA-K1 = A). Ters Kaydet ekrandan → fark kapanır, Mutabakat temiz, ikinci fiş
// yazılmaz. Ekran görüntüleri: kanıt klasörü (CIKTI=...).
// TABAN (t252-k4b2-taban) BEKLENEN NEDENLE KIRMIZI: 31.12.2025'te ekran 22.300,00 TL'lik İKİNCİ fiş öneriyor (Fişi Kaydet onayla etkin; neden yok); kilitsiz / 30.09 / 30.12'de neden fazla
// fişi adıyla söylemiyor ("Dönem kilidi yok" / "Kilitli dönemde düzeltilecek fark yok").
// Gerçek tıklama ve insan hızı (ders 12); her adımda veri tabanı (ders 3); yeni denetim YOK (neden yazısı mevcut öğede — ders 57: hesaplanmış stil yazdırılır). Saat sahte ve sabit
// (ders 13, 22); lisans servisi yok (ders 30); pencere seçicisi son görünen pencere (ders 39).
// DEPO=<kopya> ile başka kod kopyasına karşı koşulur. Çalıştırma: node test/e2e/senaryo-kilit4b2-252.mjs (CI listesine eklenecek — kilit tur 4b-2 raporu)
import "../fixtures/surec-saati-sabah.mjs";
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
const { ESKI, ESKI_VAR, kur251, saatOf } = await imp("test/fixtures/kilit4b1-veri251.mjs");

const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-kilit4b2-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
if (!ESKI_VAR) {
  console.log(`✗ ${ESKI} etiketi yok — senaryo 2.5.1'in gerçek koduyla üretilmiş veri ister (git fetch --tags).`);
  console.log("\n# tests 1\n# pass 0\n# fail 1");
  process.exit(1);
}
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
let app = null;
let server = null;
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`), fullPage: true });
};
const shotOf = async (locator, name) => {
  shotNo += 1;
  await locator.scrollIntoViewIfNeeded();
  await locator.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`) });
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
const norm = text => String(text || "").replace(/\s+/g, " ").trim();
const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const fisCount = () => app.store.get("SELECT COUNT(*) AS n FROM ledger_vouchers WHERE type = 'rule-diff-correction'").n;
const reversalOf = id => app.store.get("SELECT date FROM ledger_vouchers WHERE reversal_of = ?", id)?.date || "";
const TL = minor => (minor / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const class15 = entries => {
  const out = new Map();
  for (const entry of entries) for (const line of entry.lines) if (/^[1-5]/.test(line.account)) out.set(line.account, (out.get(line.account) || 0) + line.debit - line.credit);
  return out;
};
/** 1–5 sınıfı: baştan (güncel kural, fişsiz) − karma (donmuş + canlı + fişler). */
const gap = () => {
  const karma = class15(app.ledger.book({}));
  const fresh = class15(app.ledger.build().filter(entry => !String(entry.id).startsWith("voucher")));
  const out = {};
  for (const key of new Set([...karma.keys(), ...fresh.keys()])) if ((fresh.get(key) || 0) - (karma.get(key) || 0)) out[key] = (fresh.get(key) || 0) - (karma.get(key) || 0);
  return out;
};
const firstLockDay = text => {
  const match = /alanına (\d{2})\.(\d{2})\.(\d{4}) yazıp Kilitle'yi seçin/.exec(text);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
};
const look = locator => locator.evaluate(el => {
  const cs = getComputedStyle(el);
  const box = el.getBoundingClientRect();
  return { font: [cs.fontFamily, cs.fontSize, cs.fontWeight].join(" | "), border: `${cs.borderTopWidth} ${cs.borderTopStyle}`, height: Math.round(box.height), whiteSpace: cs.whiteSpace };
});
const textStyle = sel => page.evaluate(s => {
  const cs = getComputedStyle(document.querySelector(s));
  return [cs.fontFamily, cs.fontSize, cs.fontWeight, cs.color, cs.lineHeight].join(" | ");
}, sel);

async function open(durum) {
  server = await bootVersion(CURRENT, { dataDir: durum.dataDir, backupDir: durum.backupDir, maxCompanies: 10, now: saatOf(durum.today), integrityScan: false });
  app = server.app;
  await app.ledger.snapshots.runPending();
  const api = await server.login();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(`${server.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  return api;
}
async function openSystem() {
  await page.goto(`${server.base}/admin.html#system`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="system"]');
  // Kilidi Kaldır kilitsiz dosyada gizli (4b-2: kilitsiz yer de koşulur) — sekmenin açıldığı her zaman görünen gün alanından okunur.
  await page.waitForSelector("#adm-period-date", { state: "visible", timeout: 60000 });
  await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 30000 });
  await human();
}
/** Kilitle: Son Kapalı Gün (Dahil) alanına gün yazılır, Kilitle tıklanır; yeni bildirim beklenir; dondurma bitene kadar Kilitle'nin açılması beklenir. */
async function lockFromScreen(day) {
  await page.waitForFunction(() => !document.querySelector("#adm-period-save")?.disabled, null, { timeout: 120000 });
  await page.fill("#adm-period-date", day);
  await human();
  await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(el => el.setAttribute("data-k4b2-eski", "1")));
  await page.click("#adm-period-save");
  await page.waitForSelector(".hof-toast:not([data-k4b2-eski])", { state: "attached", timeout: 60000 });
  const toast = page.locator(".hof-toast:not([data-k4b2-eski])").last();
  const text = norm(await toast.textContent());
  const cls = (await toast.getAttribute("class")) || "";
  await app.ledger.snapshots.runPending();
  await page.waitForFunction(() => !document.querySelector("#adm-period-save")?.disabled, null, { timeout: 120000 });
  await human();
  return { text, error: /error/.test(cls) };
}
async function openRuleDiff() {
  await page.click("#adm-rule-diff-open");
  await top().locator("[data-rule-diff-save]").waitFor({ timeout: 60000 });
  await human();
}
async function closeModal() {
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"), null, { timeout: 10000 }).catch(() => null);
  await human();
}
/** Kural Farkı ekranında fişin satırı: Ters Kaydet düğmesi ve neden yazısı (varsa). */
const row = id => top().locator("[data-rule-diff-vouchers] li").filter({ has: page.locator(`[data-rule-diff-reverse="${id}"]`) });
async function reverseFromScreen(fis) {
  const button = top().locator(`[data-rule-diff-reverse="${fis.id}"]`);
  ok(!(await button.isDisabled()), `${fis.no}: Ters Kaydet etkin`);
  await button.click();
  await human();
  const message = norm(await top().locator(".hof-modal-text").textContent());
  ok(message.includes(`düzeltme fişinin kendi tarihiyle (${fis.date.split("-").reverse().join(".")})`), `onay metni fişin kendi tarihini söyler: ${message.slice(0, 120)}`);
  await top().locator('[data-answer="yes"]').click();
  await page.locator(".hof-toast", { hasText: "ters kaydedildi" }).last().waitFor({ timeout: 30000 });
  // Ters kayıttan sonra pencere kapanır, kart yenilenir (hof:rule-diff-changed).
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"), null, { timeout: 10000 });
  await human();
  ok(reversalOf(fis.id) === fis.date, `veri tabanı: ${fis.no} ters kaydı ${reversalOf(fis.id)} (fişin kendi tarihi ${fis.date})`);
}

const integrityHint = async api => ((await api.get("/api/workspace/ledger/integrity")).data?.checks || []).find(check => check.code === "ledger:rule-diff") || null;
const YERLER = [["kilitsiz", ""], ["kilit 30.09.2025", "2025-09-30"], ["kilit 30.12.2025", "2025-12-30"], ["kilit 31.12.2025", "2025-12-31"]];
let durum = null;
try {
  for (const [yer, L] of YERLER) {
    durum = await kur251({ fisSayisi: 1, kilit: "" });
    const [F1] = durum.fisler;
    console.log(`\n2.5.1 verisi (${yer}): ${F1.no} ${F1.date} ${F1.totalMinor / 100} TL; 2.5.1'de kilit kaldırılmış${L ? `; 2.5.2'de ekrandan ${L.split("-").reverse().join(".")} gününe kilitlenir` : ""}`);
    const api = await open(durum);
    const slug = yer.replace(/[^0-9a-zçğıöşü]+/gi, "-").toLowerCase();
    ok(lockOf() === "" && fisCount() === 1, `ön koşul (2.5.1 verisi): kilit ${lockOf() || "yok"}, ${fisCount()} düzeltme fişi`);
    await openSystem();
    if (L) {
      const kilit = await lockFromScreen(L);
      console.log(`  Kilitle bildirimi: ${kilit.text}`);
      ok(!kilit.error && lockOf() === L, `ekrandan kilit ${L.split("-").reverse().join(".")} (veri tabanı: ${lockOf()})`);
    }
    const ownYear = ["2025-09-30", "2025-12-30"].includes(L);
    await step(`${yer}: Kural Farkı Düzeltme ikinci fiş ÖNERMEZ; fazla fişi adıyla söyler ve Ters Kaydet'e yönlendirir (ekran = Mutabakat Testi)`, async () => {
      await openRuleDiff();
      const view = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
      // Taban 31.12.2025'te neden yazısı YOK (ikinci fiş önerir) — kısa bekleme; yokluk denetimde görünür (ders 38: kırmızının nedeni okunur).
      const reason = norm(await top().locator("[data-rule-diff-reason]").textContent({ timeout: 5000 }).catch(() => "(neden yazısı yok)"));
      console.log(`  ekran: ${reason}`);
      ok(view.disabled === true && view.lines.length === 0 && view.totalMinor === 0, `sunucu: yeni fiş önerilmez (kod ${view.code}, satır ${view.lines.length}, toplam ${view.totalMinor})`);
      ok(reason.startsWith(norm(view.reason)), "ekrandaki neden sunucunun alanı (istemci hesabı yok)");
      ok(ownYear
        ? reason.includes(`(${F1.no}) kilitli dönemin farkından fazla`) && reason.includes("kendi yılında ters kaydedin") && view.code === "rule-diff-own-year"
        : reason.includes(`${F1.no}) artık fazla; yeni düzeltme fişi önerilmez`) && reason.includes("Ters Kaydet ile ters kaydedin") && view.code === "rule-diff-over",
        `neden fazla fişi adıyla söyler ve ters kaydettirir (${F1.no}; ${view.code}${ownYear ? " — kilit fişin yılından geriye, değişmez" : " — S-SONDA-K1 = A"})`);
      ok(await top().locator("[data-rule-diff-save]").isDisabled(), "Fişi Kaydet pasif");
      ok(!(await top().locator(`[data-rule-diff-reverse="${F1.id}"]`).isDisabled()), `${F1.no}: Ters Kaydet etkin (fiş kilitli dönemde değil — ${F1.date})`);
      const mutabakat = await integrityHint(api);
      console.log(`  Mutabakat Testi: ${mutabakat?.hint || mutabakat?.message || "(yok)"}`);
      ok(Boolean(mutabakat) && String(mutabakat.hint || "").includes(F1.no) && /ters kaydedin/.test(String(mutabakat.hint || "")) && !/ön izlemedeki fişi kaydedin/.test(String(mutabakat.hint || "")), "Mutabakat Testi aynı yolu söyler (fazla fiş adıyla, Ters Kaydet; yeni fiş değil)");
      const style = await look(top().locator("[data-rule-diff-reason]"));
      console.log(`  ders 57 — neden yazısı (mevcut öğe, yeni denetim yok): ${JSON.stringify(style)}`);
      await shotOf(top().locator(".hof-modal").last(), `${slug}-kural-farki-fazla-fis`);
    });
    await step(`${yer}: Ters Kaydet ekrandan → fark kapanır, Mutabakat temiz, ikinci fiş yok`, async () => {
      await reverseFromScreen({ id: F1.id, no: F1.no, date: F1.date });
      ok(fisCount() === 1, `veri tabanı: yeni fiş yazılmadı (${fisCount()} düzeltme fişi — yalnız F1 ve ters kaydı)`);
      ok(Object.keys(gap()).length === 0, `1–5 sınıfı fark yok (${JSON.stringify(gap())})`);
      ok(!(await integrityHint(api)), "Mutabakat Testi'nde kural farkı uyarısı yok");
      await openRuleDiff();
      const after = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
      // Taban 31.12.2025'te neden yazısı YOK (ikinci fiş önerir) — kısa bekleme; yokluk denetimde görünür (ders 38: kırmızının nedeni okunur).
      const reason = norm(await top().locator("[data-rule-diff-reason]").textContent({ timeout: 5000 }).catch(() => "(neden yazısı yok)"));
      console.log(`  ters kayıttan sonra ekran: ${reason}`);
      ok(after.disabled === true && after.totalMinor === 0 && after.code === (L ? "rule-diff-nothing" : "rule-diff-no-lock"), `ters kayıttan sonra öneri yok (${after.code})`);
      await shotOf(top().locator(".hof-modal").last(), `${slug}-ters-kayittan-sonra`);
      await closeModal();
    });
    ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.join(" | ")}` : ""}`);
    await page.context().close().catch(() => null);
    await server.close().catch(() => null);
    server = null;
    durum.cleanup();
    durum = null;
  }
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await browser.close().catch(() => null);
  if (server) await server.close().catch(() => null);
  durum?.cleanup();
}
console.log(`\n${failed ? "BAŞARISIZ" : "TAMAM"}: ${passed} denetim geçti, ${failed} başarısız.`);
console.log(`\n# tests ${passed + failed}\n# pass ${passed}\n# fail ${failed}`);
process.exitCode = failed ? 1 : 0;
