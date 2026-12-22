// 2.5.2 KİLİT TUR 4b-1 — S-DKK4A-1 = A ekranı (KULLANICI 03.12.2026 14:55 UTC, AYNEN: "önerini uygula," — ret iletisi, kilit kartı yazısı ve ekran ipucu TEK yerde, sunucuda, kilidin
// ŞİMDİKİ yerinden hesaplanır; ileri adım yok; 'en erken' yalnız geri yönde). Veri 2.5.1'in GERÇEK koduyla (etiket v2.5.1 — test/fixtures/kilit4b1-veri251.mjs): iki etkin Kural Farkı
// Düzeltme Fişi — F1 Fiş 2026-000001 (01.01.2026, düzelttiği 31.12.2025, 22.300,00 TL), F2 Fiş 2025-000001 (01.11.2025, düzelttiği 31.10.2025, 1.100,00 TL).
// S5 (kilit 31.03.2026): Kural Farkı ekranında F2'nin ipucu öteki etkin fişi (F1) sayar — ipucundaki ilk gün EKRANDAN okunur, o güne Kilitle = KABUL (taban: istemcinin verdiği 31.10.2025
//   → 409, DÜŞÜK-2) → F1 Ters Kaydet → ipucu artık 31.10.2025 → Kilitle → F2 Ters Kaydet (veri tabanı: iki ters kayıt fişlerin kendi tarihleriyle).
// S6 (kilit 15.10.2025, fişlerin düzelttiği günlerden önce — 2.5.1 müşteri verisinde olabilir): kartta dönem şimdiki kilitle (15.10.2025 ve öncesi), 'en erken' YOK, "daha geriye alınamaz";
//   Kilitle 30.09.2025 = RET, kartta kalan iletide ileri kilit adımı YOK (taban: "31.10.2025 yazıp Kilitle" + "en erken 31.12.2025", DÜŞÜK-1 / BM-K4A-2) → iki Ters Kaydet ekrandan →
//   Kilitle 30.09.2025 = KABUL → Kural Farkı o dönemdeki farkı yeni fişle öneriyor → Fişi Kaydet → 1–5 sınıfı fark kapanır (iki kez sayılmaz).
// Gerçek tıklama ve insan hızı (ders 12); her adımda veri tabanı (ders 3); ekran yazısı sunucunun alanıyla AYNI (istemci hesabı yok); yeni / değişen yazılar komşusuyla aynı görünümde
// (ders 57: hesaplanmış stil). Saat sahte ve sabit (ders 13, 22); lisans servisi yok (ders 30); pencere seçicisi son görünen pencere (ders 39).
// DEPO=<kopya> ile başka kod kopyasına karşı koşulur (taban t252-k4b1-taban → kırmızı). Çalıştırma: node test/e2e/senaryo-kilit4b1-252.mjs (CI listesine eklenecek — kilit tur 4b-1 raporu)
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

const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-kilit4b1-252");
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
  await page.waitForSelector("#adm-period-clear", { state: "visible", timeout: 60000 });
  await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 30000 });
  await human();
}
/** Kilitle: Son Kapalı Gün (Dahil) alanına gün yazılır, Kilitle tıklanır; yeni bildirim beklenir; dondurma bitene kadar Kilitle'nin açılması beklenir. */
async function lockFromScreen(day) {
  await page.waitForFunction(() => !document.querySelector("#adm-period-save")?.disabled, null, { timeout: 120000 });
  await page.fill("#adm-period-date", day);
  await human();
  await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(el => el.setAttribute("data-k4b1-eski", "1")));
  await page.click("#adm-period-save");
  await page.waitForSelector(".hof-toast:not([data-k4b1-eski])", { state: "attached", timeout: 60000 });
  const toast = page.locator(".hof-toast:not([data-k4b1-eski])").last();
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

let s5 = null;
let s6 = null;
try {
  // ---------------------------------------------------------------- S5 ----------------------------------------------------------------
  s5 = await kur251({ fisSayisi: 2, kilit: "2026-03-31" });
  const [F1, F2] = s5.fisler;
  console.log(`2.5.1 verisi (S5): ${s5.fisler.map(f => `${f.no} ${f.date} ${f.totalMinor / 100} TL`).join(" · ")}, kilit ${s5.lock}`);
  const api5 = await open(s5);
  ok(lockOf() === "2026-03-31" && fisCount() === 2, `ön koşul: kilit ${lockOf()}, ${fisCount()} düzeltme fişi`);
  await openSystem();
  let passiveLook = null;

  await step("S5 Dönem Kilidi kartı: Kilidi Kaldır pasif; en erken 31.12.2025 (şimdiki kilitten önce)", async () => {
    ok(await page.locator("#adm-period-clear").isDisabled(), "Kilidi Kaldır pasif");
    const note = norm(await page.locator("#adm-period-unlock-note").textContent());
    console.log(`  kart: ${note}`);
    const card = (await api5.get("/api/workspace/ledger/lock")).data;
    ok(note === `Kilidi Kaldır kullanılamıyor: ${card.unlock.reason}`, "kart yazısı sunucunun iletisi");
    ok(note.includes("en erken 31.12.2025 gününe geri alınabilir"), "en erken 31.12.2025 (geri yönde)");
    await shot("s5-kart-en-erken-31-12-2025");
  });

  await step("S5 Kural Farkı Düzeltme: F2'nin ipucu önce F1'i ters kaydettirir; ipucundaki ilk gün ekrandan okunur", async () => {
    await openRuleDiff();
    const view = (await api5.get("/api/admin/ledger/rule-diff-correction")).data;
    for (const fis of [F1, F2]) {
      const button = top().locator(`[data-rule-diff-reverse="${fis.id}"]`);
      ok(await button.isDisabled(), `${fis.no}: Ters Kaydet pasif (fiş kilitli dönemde)`);
      const why = norm(await row(fis.id).locator("[data-rule-diff-reverse-why]").textContent());
      const server = view.vouchers.find(v => v.id === fis.id)?.tersKayit?.neden || "(sunucu ipucu vermiyor)";
      console.log(`  ${fis.no} ipucu: ${why}`);
      ok(why === norm(server), `${fis.no}: ekrandaki ipucu sunucunun alanı (istemci hesabı yok)`);
    }
    const why2 = norm(await row(F2.id).locator("[data-rule-diff-reverse-why]").textContent());
    ok(why2.includes("Önce daha geç günü düzelten Fiş 2026-000001 ters kaydedilmeli"), "F2 ipucu: önce Fiş 2026-000001 ters kaydedilmeli");
    ok(firstLockDay(why2) === "2025-12-31", `F2 ipucunun ilk kilit günü 31.12.2025 (ekrandan: ${firstLockDay(why2)})`);
    ok(norm(await top().locator("[data-rule-diff-vouchers]").textContent()).includes("(31.10.2025 ve öncesini düzeltiyor)"), "listede F2'nin düzelttiği dönem");
    passiveLook = await look(top().locator(`[data-rule-diff-reverse="${F2.id}"]`));
    await shotOf(top().locator("[data-rule-diff-vouchers]"), "s5-kural-farki-ipucu-iki-fis");
    await closeModal();
  });

  await step("S5 Adım 1: F2 ipucunun ilk günü (ekrandan) → Kilitle → KABUL", async () => {
    await openRuleDiff();
    const day = firstLockDay(norm(await row(F2.id).locator("[data-rule-diff-reverse-why]").textContent()));
    await closeModal();
    const res = await lockFromScreen(day);
    ok(!res.error, `Kilitle ${day} KABUL — bildirim: ${res.text.slice(0, 200)}`);
    ok(lockOf() === day, `veri tabanı: kilit ${lockOf()}`);
    await shot("s5-adim1-kilit-ipucu-gunu");
  });

  await step("S5 Adım 2: F1 Ters Kaydet (etkin); F2'nin ipucu artık 31.10.2025", async () => {
    await openRuleDiff();
    await reverseFromScreen(F1);
    await openRuleDiff();
    const why2 = norm(await row(F2.id).locator("[data-rule-diff-reverse-why]").textContent());
    console.log(`  F2 ipucu: ${why2}`);
    ok(firstLockDay(why2) === "2025-10-31" && !why2.includes("daha geç günü"), "F2 ipucu: önce 31.10.2025'e kilitle (öteki etkin fiş kalmadı)");
    await shotOf(top().locator("[data-rule-diff-vouchers]"), "s5-adim2-f1-ters-f2-ipucu");
    await closeModal();
  });

  await step("S5 Adım 3: Kilitle 31.10.2025 → KABUL → F2 Ters Kaydet (etkin; pasif ve etkin hâli aynı görünüm — ders 57)", async () => {
    const res = await lockFromScreen("2025-10-31");
    ok(!res.error && res.text.includes("31.10.2025 ve öncesi kilitlendi."), `bildirim: ${res.text}`);
    ok(lockOf() === "2025-10-31", `veri tabanı: kilit ${lockOf()}`);
    await openRuleDiff();
    const activeLook = await look(top().locator(`[data-rule-diff-reverse="${F2.id}"]`));
    ok(passiveLook && JSON.stringify(passiveLook) === JSON.stringify(activeLook), `Ters Kaydet pasif ve etkin hâlde aynı yazı / punto / yükseklik / çerçeve (${JSON.stringify(activeLook)})`);
    await reverseFromScreen(F2);
    await closeModal();
    await page.waitForFunction(() => !document.querySelector("#adm-period-clear")?.disabled, null, { timeout: 30000 });
    ok(!(await page.locator("#adm-period-clear").isDisabled()), "Kilidi Kaldır etkin (etkin fiş kalmadı)");
  });
  ok(errors.length === 0, `S5 sayfa hatası yok${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  await page.context().close();
  await server.close().catch(() => null);
  server = null;

  // ---------------------------------------------------------------- S6 ----------------------------------------------------------------
  s6 = await kur251({ fisSayisi: 2, kilit: "2025-10-15" });
  const [G1, G2] = s6.fisler;
  console.log(`\n2.5.1 verisi (S6): ${s6.fisler.map(f => `${f.no} ${f.date} ${f.totalMinor / 100} TL`).join(" · ")}, kilit ${s6.lock}`);
  const api6 = await open(s6);
  ok(lockOf() === "2025-10-15" && fisCount() === 2, `ön koşul: kilit ${lockOf()}, ${fisCount()} düzeltme fişi`);
  await openSystem();

  await step("S6 Dönem Kilidi kartı: dönem şimdiki kilitle (15.10.2025 ve öncesi); 'en erken' yok; daha geriye alınamaz; ileri kilit adımı yok", async () => {
    const note = norm(await page.locator("#adm-period-unlock-note").textContent());
    console.log(`  kart: ${note}`);
    ok(note.includes("kilitli dönemin (15.10.2025 ve öncesi)") && !note.includes("31.12.2025 ve öncesi"), "dönem şimdiki kilitle anlatılır");
    ok(!note.includes("en erken"), "'en erken' cümlesi yok (31.12.2025 şimdiki kilitten ileride)");
    ok(note.includes("Fişler yerinde kalırken kilit şimdiki gününden (15.10.2025) daha geriye alınamaz"), "daha geriye alınamaz cümlesi");
    ok(!/yazıp Kilitle'yi seçin \(fişin düzelttiği gün/.test(note), "kilidi ileri aldıran adım yok");
    await shot("s6-kart-donem-simdiki-kilit");
  });

  await step("S6 Kilitle 30.09.2025 → RET; kartta kalan iletide iki Ters Kaydet + hedef, ileri adım ve 'en erken' yok", async () => {
    const res = await lockFromScreen("2025-09-30");
    ok(res.error, `bildirim hata türünde: ${res.text.slice(0, 160)}…`);
    ok(lockOf() === "2025-10-15", `veri tabanı: kilit değişmedi (${lockOf()})`);
    const text = norm(await page.locator("#adm-period-refused").textContent());
    console.log(`  ret: ${text}`);
    // 2.5.3 P3b (CI #1183): Kilidi Kaldır da aynı nedenle kapalıyken ret yazısı bunu tek paragrafta söyler.
    ok(text.startsWith("Kilit 30.09.2025 gününe alınamadı (Kilidi Kaldır da aynı nedenle kullanılamıyor):"), "yazı reddedilen günle başlar");
    ok(!text.includes("31.10.2025 yazıp Kilitle") && !text.includes("en erken"), "ileri kilit adımı ve 'en erken 31.12.2025' yok (DÜŞÜK-1)");
    ok(text.includes("(1) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2026-000001 için Ters Kaydet") && text.includes("(2) Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2025-000001 için Ters Kaydet") && text.includes("(3) Sonra Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.09.2025"), "adımlar: F1 Ters Kaydet → F2 Ters Kaydet → 30.09.2025");
    const [a, b] = [await textStyle("#adm-period-refused"), await textStyle("#adm-period-unlock-note")];
    ok(a === b, `ret yazısı ile neden yazısı aynı stil (${a})`);
    await shot("s6-ret-30-09-2025-ileti");
  });

  await step("S6 iletinin adımları ekrandan: iki Ters Kaydet (etkin; fişler kilitli dönemde değil) → Kilitle 30.09.2025 KABUL → yeni fiş önerisi → Fişi Kaydet → fark bir kez", async () => {
    await openRuleDiff();
    ok((await top().locator("[data-rule-diff-reverse-why]").count()) === 0, "ipucu yok (iki fiş de kilitli dönemin dışında)");
    await reverseFromScreen(G1);
    await openRuleDiff();
    await reverseFromScreen(G2);
    await closeModal();
    const res = await lockFromScreen("2025-09-30");
    ok(!res.error && res.text.includes("30.09.2025 ve öncesi kilitlendi."), `bildirim: ${res.text}`);
    ok(lockOf() === "2025-09-30", `veri tabanı: kilit ${lockOf()}`);
    await openRuleDiff();
    const total = norm(await top().locator("[data-rule-diff-lines] .hof-total").textContent());
    console.log(`  toplam satırı: ${total}`);
    const offer = (await api6.get("/api/admin/ledger/rule-diff-correction")).data;
    ok(!offer.disabled && offer.totalMinor > 0 && total.includes(TL(offer.totalMinor)), `program 30.09.2025 dönemindeki farkı yeni fişle öneriyor (${TL(offer.totalMinor)} TL; ekran = sunucu)`);
    ok(fisCount() === 2, `veri tabanı: yeni fiş henüz yazılmadı (${fisCount()})`);
    const before = gap();
    ok(Object.keys(before).length > 0, `fiş yazılmadan önce 1–5 sınıfı fark bir kez görünür: ${JSON.stringify(before)}`);
    await shot("s6-adimlar-sonra-yeni-fis-onerisi");
    await top().locator("[data-rule-diff-confirm]").check();
    await human();
    await top().locator("[data-rule-diff-save]").click();
    await page.locator(".hof-toast", { hasText: "kural farkı ilk açık güne alındı" }).last().waitFor({ timeout: 30000 });
    await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible"), null, { timeout: 15000 }).catch(() => null);
    await human();
    ok(fisCount() === 3, `veri tabanı: yeni fiş yazıldı (${fisCount()})`);
    ok(Object.keys(gap()).length === 0, `yeni fişten sonra fark kapandı — iki kez sayılmadı (${JSON.stringify(gap())})`);
    await closeModal();
  });
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.join(" | ")}` : ""}`);
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await browser.close().catch(() => null);
  if (server) await server.close().catch(() => null);
  s5?.cleanup();
  s6?.cleanup();
}
console.log(`\n${failed ? "BAŞARISIZ" : "TAMAM"}: ${passed} denetim geçti, ${failed} başarısız.`);
console.log(`\n# tests ${passed + failed}\n# pass ${passed}\n# fail ${failed}`);
process.exitCode = failed ? 1 : 0;
