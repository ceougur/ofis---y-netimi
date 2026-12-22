// 2.5.2 KİLİT TUR 4a — S-KLDK-1 = A ekranı (KULLANICI 03.12.2026 03:57 UTC, BM-SORU-1, AYNEN: "sorularına önerini uygula" — Kural Farkı Düzeltme Fişi varken kilidin geri alınması
// YALNIZ fişin düzelttiği günün ÖNCESİNE inişte reddedilir; o güne kadar serbest, fiş yerinde kalır, ikinci fiş açılmaz; ileti üç adımı ve fişin düzelttiği dönemi yazar).
// BULGU 1'in yolu kullanıcı gözüyle, gerçek tıklama ve insan hızında (ders 12), Yönetim › Sistem › Dönem Kilidi ve Mutabakat'tan: fiş (API) → Kilitle 31.03.2026 (ileri) → Kilidi Kaldır
// PASİF, neden yazısında fişin düzelttiği dönem (31.12.2025 ve öncesi) → Kural Farkı Düzeltme'de Ters Kaydet PASİF + neden (fiş kilitli dönemde) → Kilitle 31.01.2026 = KABUL → Kilitle
// 30.11.2025 = RET, ileti kartta kalır (31.12.2025 ve öncesi + üç adım) → Kilitle 31.12.2025 → Ters Kaydet (onay metni: fişin kendi tarihi 01.01.2026) → Kilitle 30.11.2025 = KABUL →
// Kural Farkı Düzeltme yeni fişi öneriyor (22.300,00). Her adımda veri tabanı (kilit, fiş sayısı, ters kaydın tarihi — ders 3). Yeni yazı (ret iletisi) komşu neden yazısıyla aynı
// görünümde (ders 57: hesaplanmış stil). Veri: programın ürettiği v2.4.9 fikstürü (surum-2.4.9-s127). Saat sahte ve sabit (ders 13, 22); lisans servisi yok (ders 30); pencere seçicisi
// son görünen pencere (ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur (taban t252-f-sinama1: 31.01.2026 reddedilir → kırmızı).
// Çalıştırma: node test/e2e/senaryo-kilit4a-252.mjs   (CI listesine eklenecek — kilit tur 4a raporu)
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
const { readFixture, unpackFixture } = await imp("test/guvenilirlik/fikstur.mjs");

const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-kilit4a-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const NAME = "surum-2.4.9-s127";
const meta = readFixture(NAME);
const TODAY = meta.oncesi?.today || String(meta.now || "").slice(0, 10);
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
let passiveLook = null;
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name}.png`), fullPage: true });
};
/** Pencerenin içinde kaydırılan öğenin kendi görüntüsü (tam sayfa görüntüsü pencerenin içini kesiyor). */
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
async function openSystem() {
  await page.goto(`${BASE}/admin.html#system`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="system"]');
  await page.waitForSelector("#adm-period-clear", { state: "visible", timeout: 60000 });
  await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 30000 });
  await human();
}
/** Kilitle: Son Kapalı Gün (Dahil) alanına gün yazılır, Kilitle tıklanır; bildirim beklenir; dondurma bitene kadar Kilitle'nin açılması beklenir. Dönüş: bildirimin metni ve türü. */
async function lockFromScreen(day) {
  await page.waitForFunction(() => !document.querySelector("#adm-period-save")?.disabled, null, { timeout: 120000 });
  await page.fill("#adm-period-date", day);
  await human();
  // Önceki bildirimler işaretlenir; yeni bildirim işaretsiz olandır (eski bildirim tam o anda kapanırsa sayı artmaz — İstanbul koşusunda görüldü).
  await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(el => el.setAttribute("data-k4a-eski", "1")));
  await page.click("#adm-period-save");
  await page.waitForSelector(".hof-toast:not([data-k4a-eski])", { state: "attached", timeout: 60000 });
  const toast = page.locator(".hof-toast:not([data-k4a-eski])").last();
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

try {
  await app.ledger.snapshots.runPending();
  const api = await server.login();
  ok(lockOf() === "2025-12-31", `ön koşul: kilit 31.12.2025 (${lockOf()})`);
  const view = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
  const posted = await api.post("/api/admin/ledger/rule-diff-correction", { requestId: `k4a-e2e-${process.pid}-00000001`, digest: view.digest, confirm: true });
  const voucher = posted.data?.voucher;
  ok(posted.status === 200 && voucher?.noText === "Fiş 2026-000001" && voucher.date === "2026-01-01", `ön koşul: Kural Farkı Düzeltme Fişi ${voucher?.noText} ${voucher?.date} (${(view.totalMinor || 0) / 100} TL)`);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  await step("Kilitle 31.03.2026 (ileri) → kabul; Kilidi Kaldır PASİF, neden yazısında fişin DÜZELTTİĞİ dönem (31.12.2025 ve öncesi) ve en erken gün", async () => {
    await openSystem();
    const res = await lockFromScreen("2026-03-31");
    ok(!res.error && res.text.includes("31.03.2026 ve öncesi kilitlendi."), `bildirim: ${res.text}`);
    ok(lockOf() === "2026-03-31", `veri tabanı: kilit ${lockOf()}`);
    await openSystem();
    ok(await page.locator("#adm-period-clear").isDisabled(), "Kilidi Kaldır pasif");
    const note = norm(await page.locator("#adm-period-unlock-note").textContent());
    console.log(`  neden: ${note}`);
    ok(note.includes("kilitli dönemin (31.12.2025 ve öncesi)") && !note.includes("31.03.2026 ve öncesi"), "dönem fişin düzelttiği gün (şimdiki kilit değil)");
    ok(note.includes("en erken 31.12.2025 gününe geri alınabilir"), "en erken gün yazıda");
    ok(note.includes("alanına 31.12.2025 yazıp Kilitle'yi seçin") && note.includes("Ters Kaydet") && note.includes("Kilidi Kaldır'ı seçin"), "üç adım yazıda");
    await shot("kilidi-kaldir-pasif-neden-31-03-2026");
  });

  await step("Kural Farkı Düzeltme: fiş kilitli dönemde → Ters Kaydet PASİF, nedeni görünür (önce kilidi 31.12.2025'e alın)", async () => {
    await openRuleDiff();
    const button = top().locator(`[data-rule-diff-reverse="${voucher.id}"]`);
    ok(await button.isDisabled(), "Ters Kaydet pasif");
    const why = norm(await top().locator("[data-rule-diff-reverse-why]").textContent());
    console.log(`  neden: ${why}`);
    ok(why.includes("31.03.2026 ve öncesi kilitli") && why.includes("(01.01.2026)") && why.includes("alanına 31.12.2025 yazıp Kilitle'yi seçin"), "neden: kilitli dönem, fişin tarihi ve önce alınacak gün");
    ok(norm(await top().locator("[data-rule-diff-vouchers]").textContent()).includes("(31.12.2025 ve öncesini düzeltiyor)"), "listede fişin düzelttiği dönem");
    // Ders 57: pasif düğme etkin hâliyle aynı görünür (yazı / punto / yükseklik / çerçeve) — aşağıda etkin hâliyle karşılaştırılır.
    passiveLook = await button.evaluate(el => {
      const cs = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return { font: [cs.fontFamily, cs.fontSize, cs.fontWeight].join(" | "), border: `${cs.borderTopWidth} ${cs.borderTopStyle}`, height: Math.round(box.height), whiteSpace: cs.whiteSpace };
    });
    console.log(`  pasif düğme: ${JSON.stringify(passiveLook)}`);
    await shotOf(top().locator("[data-rule-diff-vouchers]"), "ters-kaydet-pasif-neden-liste");
    await closeModal();
  });

  await step("Kilitle 31.01.2026 (fişin düzelttiği günden sonra) → KABUL; fiş yerinde, ikinci fiş yok", async () => {
    const res = await lockFromScreen("2026-01-31");
    ok(!res.error && res.text.includes("31.01.2026 ve öncesi kilitlendi."), `bildirim: ${res.text}`);
    ok(lockOf() === "2026-01-31", `veri tabanı: kilit ${lockOf()}`);
    ok(fisCount() === 1, `veri tabanı: düzeltme fişi sayısı ${fisCount()}`);
    await shot("geri-alma-31-01-2026-kabul");
  });

  await step("Kilitle 30.11.2025 (düzelttiği günün öncesi) → RET; ileti kartta kalır (31.12.2025 ve öncesi + üç adım), kilit değişmez", async () => {
    const res = await lockFromScreen("2025-11-30");
    ok(res.error, `bildirim hata türünde: ${res.text.slice(0, 160)}…`);
    ok(lockOf() === "2026-01-31", `veri tabanı: kilit değişmedi (${lockOf()})`);
    const refused = page.locator("#adm-period-refused");
    ok(await refused.isVisible(), "ret iletisi kartta görünür yazı");
    const text = norm(await refused.textContent());
    console.log(`  ileti: ${text}`);
    // 2.5.3 P3b (CI #1182): Kilidi Kaldır da aynı nedenle kapalıyken ret yazısı bunu tek paragrafta söyler.
    ok(text.startsWith("Kilit 30.11.2025 gününe alınamadı (Kilidi Kaldır da aynı nedenle kullanılamıyor):"), "yazı reddedilen günle başlar");
    ok(text.includes("kilitli dönemin (31.12.2025 ve öncesi)") && text.includes("(1) Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.12.2025") && text.includes("(2)") && text.includes("Ters Kaydet") && text.includes("(3) Sonra Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2025"), "dönem ve üç adım");
    // Ders 57: yeni yazı komşu neden yazısıyla (Kilidi Kaldır kullanılamıyor) aynı görünümde — hesaplanmış stil.
    const style = sel => page.evaluate(s => {
      const cs = getComputedStyle(document.querySelector(s));
      return [cs.fontFamily, cs.fontSize, cs.fontWeight, cs.color, cs.lineHeight].join(" | ");
    }, sel);
    const [a, b] = [await style("#adm-period-refused"), await style("#adm-period-unlock-note")];
    ok(a === b, `ret yazısı ile neden yazısı aynı stil (${a} / ${b})`);
    await shot("geri-alma-30-11-2025-ret-ileti");
  });

  await step("Adım 1: Kilitle 31.12.2025 (fişin düzelttiği gün) → KABUL; ret yazısı kalkar", async () => {
    const res = await lockFromScreen("2025-12-31");
    ok(!res.error && res.text.includes("31.12.2025 ve öncesi kilitlendi."), `bildirim: ${res.text}`);
    ok(lockOf() === "2025-12-31", `veri tabanı: kilit ${lockOf()}`);
    ok(!(await page.locator("#adm-period-refused").isVisible()), "ret yazısı kalktı");
  });

  await step("Adım 2: Kural Farkı Düzeltme → Ters Kaydet (etkin; onay metni fişin kendi tarihi 01.01.2026) → ters kayıt 01.01.2026 (veri tabanı)", async () => {
    await openRuleDiff();
    const button = top().locator(`[data-rule-diff-reverse="${voucher.id}"]`);
    ok(!(await button.isDisabled()), "Ters Kaydet etkin");
    ok((await top().locator("[data-rule-diff-reverse-why]").count()) === 0, "neden yazısı yok");
    await shotOf(top().locator("[data-rule-diff-vouchers]"), "ters-kaydet-etkin-liste");
    const activeLook = await button.evaluate(el => {
      const cs = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return { font: [cs.fontFamily, cs.fontSize, cs.fontWeight].join(" | "), border: `${cs.borderTopWidth} ${cs.borderTopStyle}`, height: Math.round(box.height), whiteSpace: cs.whiteSpace };
    });
    console.log(`  etkin düğme: ${JSON.stringify(activeLook)}`);
    ok(passiveLook && JSON.stringify(passiveLook) === JSON.stringify(activeLook), "Ters Kaydet pasif ve etkin hâlde aynı yazı / punto / yükseklik / çerçeve (ders 57)");
    await button.click();
    await human();
    const message = norm(await top().locator(".hof-modal-text").textContent());
    console.log(`  onay: ${message}`);
    ok(message.includes("düzeltme fişinin kendi tarihiyle (01.01.2026)") && !message.includes("bugünün tarihiyle"), "onay metni fişin kendi tarihini söyler");
    await shot("ters-kaydet-onay");
    await top().locator('[data-answer="yes"]').click();
    await page.locator(".hof-toast", { hasText: "ters kaydedildi" }).last().waitFor({ timeout: 30000 });
    const rev = app.store.get("SELECT date FROM ledger_vouchers WHERE reversal_of = ?", voucher.id);
    ok(rev?.date === "2026-01-01", `veri tabanı: ters kayıt tarihi ${rev?.date}`);
    await page.waitForFunction(() => !document.querySelector("#adm-period-clear")?.disabled, null, { timeout: 30000 });
    ok(!(await page.locator("#adm-period-clear").isDisabled()), "Kilidi Kaldır etkin");
  });

  await step("Adım 3: Kilitle 30.11.2025 → KABUL; Kural Farkı Düzeltme farkı yeni fişle öneriyor (22.300,00)", async () => {
    const res = await lockFromScreen("2025-11-30");
    ok(!res.error && res.text.includes("30.11.2025 ve öncesi kilitlendi."), `bildirim: ${res.text}`);
    ok(lockOf() === "2025-11-30", `veri tabanı: kilit ${lockOf()}`);
    await openRuleDiff();
    const total = norm(await top().locator("[data-rule-diff-lines] .hof-total").textContent());
    console.log(`  toplam satırı: ${total}`);
    ok(total.includes("22.300,00"), "önerilen fişin toplamı 22.300,00");
    ok(norm(await top().locator(".hof-modal-text").first().textContent()).includes("01.12.2025"), "fiş tarihi (ilk açık gün) 01.12.2025");
    ok(fisCount() === 1, `veri tabanı: yeni fiş henüz yazılmadı (${fisCount()})`);
    await shot("yeni-fis-onerisi");
    await closeModal();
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
