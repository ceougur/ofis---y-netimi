// 2.5.3 P3b EKRANDAN — Dönem Kilidi kartı (Yönetim › Sistem › Dönem Kilidi ve Mutabakat): B 186 (a) ret yazısı ile Kilidi Kaldır nedeni tek paragraf; B 186 (b) Mutabakat 'Bilgi'
// satırı fişin DÜZELTTİĞİ günle; B 190 (d) başka türde hata gelince eski ret yazısı kalmaz; B 232 / B 186 (c) tarih kutusu komşularıyla aynı boy (ders 57: hesaplanmış stil).
// Beklenen girdi metninden (kodu görmeden): fişin düzelttiği gün 31.12.2025, şimdiki kilit 31.01.2026 (FARKLI AY — ders 59: şimdiki kilidi yazan kod kırmızı); tarih kutusu 46 px →
// komşuları 40–44 px, yazı 13–14 px. Gerçek tıklama, insan hızı (ders 12); her adımda veri tabanı (kilit — ders 3). Veri: programın ürettiği v2.4.9 fikstürü (surum-2.4.9-s127).
// Saat sahte ve sabit (ders 13, 22); lisans servisi yok (ders 30); pencere seçicisi yok (bildirim işaretlenerek — ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur
// (taban t253-p2-brl: Bilgi satırında 31.01.2026, iki paragraf, eski ret yazısı kalır, kutu 46 px → kırmızı).
// Çalıştırma: node test/e2e/senaryo-kilit-iletileri-253.mjs   (CI listesine eklenecek — P3b raporu)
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

const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-kilit-iletileri-253");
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
let shotNo = 0;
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
  }
};
const human = () => page.waitForTimeout(250);
const norm = text => String(text || "").replace(/\s+/g, " ").trim();
const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const visibleText = sel => page.evaluate(s => {
  const node = document.querySelector(s);
  return node && !node.hidden && node.offsetParent ? node.textContent : "";
}, sel);
async function openSystem() {
  await page.goto(`${BASE}/admin.html#system`, { waitUntil: "load" });
  await page.click('.adm-tabs [data-tab="system"]');
  await page.waitForSelector("#adm-period-clear", { state: "attached", timeout: 60000 });
  await page.waitForFunction(() => !/Yükleniyor/.test(document.querySelector("#adm-period-status")?.textContent || ""), null, { timeout: 30000 });
  await page.waitForFunction(() => /Mutabakat/.test(document.querySelector("#adm-integrity-status")?.textContent || ""), null, { timeout: 60000 });
  await human();
}
/** Kilitle (ekrandan): bildirim beklenir. Dönüş: bildirimin metni ve türü. */
async function lockFromScreen(day) {
  await page.waitForFunction(() => !document.querySelector("#adm-period-save")?.disabled, null, { timeout: 120000 });
  await page.fill("#adm-period-date", day);
  await human();
  await page.evaluate(() => document.querySelectorAll(".hof-toast").forEach(el => el.setAttribute("data-p3b-eski", "1")));
  await page.click("#adm-period-save");
  await page.waitForSelector(".hof-toast:not([data-p3b-eski])", { state: "attached", timeout: 60000 });
  const toast = page.locator(".hof-toast:not([data-p3b-eski])").last();
  const text = norm(await toast.textContent());
  const cls = (await toast.getAttribute("class")) || "";
  await app.ledger.snapshots.runPending();
  await page.waitForFunction(() => !document.querySelector("#adm-period-save")?.disabled, null, { timeout: 120000 });
  await human();
  return { text, error: /error/.test(cls) };
}
const styleOf = sel => page.evaluate(s => {
  const node = document.querySelector(s);
  const c = getComputedStyle(node);
  return { h: Math.round(node.getBoundingClientRect().height * 10) / 10, fs: parseFloat(c.fontSize), ff: c.fontFamily, fw: c.fontWeight, border: `${c.borderTopWidth} ${c.borderTopStyle} ${c.borderTopColor}`, radius: c.borderTopLeftRadius };
}, sel);

try {
  await app.ledger.snapshots.runPending();
  const api = await server.login();
  ok(lockOf() === "2025-12-31", `ön koşul: kilit 31.12.2025 (${lockOf()})`);
  const view = (await api.get("/api/admin/ledger/rule-diff-correction")).data;
  const posted = await api.post("/api/admin/ledger/rule-diff-correction", { requestId: `p3b-e2e-${process.pid}-00000001`, digest: view.digest, confirm: true });
  ok(posted.status === 200 && posted.data?.voucher?.noText === "Fiş 2026-000001" && posted.data.voucher.date === "2026-01-01", `ön koşul: Kural Farkı Düzeltme Fişi ${posted.data?.voucher?.noText} ${posted.data?.voucher?.date}`);
  for (const day of ["2026-03-31", "2026-01-31"]) {
    const res = await api.put("/api/admin/period-lock", { lockedUntil: day, force: true });
    ok(res.status === 200, `ön koşul: kilit ${day} (${res.status})`);
    await app.ledger.snapshots.runPending();
  }
  ok(lockOf() === "2026-01-31", `ön koşul (veri tabanı): kilit 31.01.2026 — izinli geri alma (${lockOf()})`);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  await step("B 186 (b): Mutabakat 'Bilgi' satırı fişin düzelttiği günle (31.12.2025), şimdiki kilitle (31.01.2026) değil", async () => {
    await openSystem();
    const line = norm(await page.textContent("#adm-integrity-status"));
    console.log(`  Mutabakat: ${line}`);
    ok(line.includes("Bilgi: Kural Değişikliği Farkı (Kilitli Dönem: 31.12.2025 ve Öncesi) — Düzeltildi (Fiş 2026-000001)"), "Bilgi satırında 31.12.2025 ve Öncesi");
    ok(!line.includes("31.01.2026 ve Öncesi"), "şimdiki kilit (31.01.2026) dönem olarak yazılmıyor");
    await shotOf(page.locator("#adm-period"), "kart-bilgi-satiri");
  });

  await step("B 232 / B 186 (c) — DERS 57: tarih kutusu komşularıyla aynı boy ve yazı", async () => {
    const date = await styleOf("#adm-period-date");
    const save = await styleOf("#adm-period-save");
    const office = await styleOf("#adm-office-name");
    const select = await styleOf("#adm-negative-cash");
    console.log(`  DERS 57 TABLOSU: tarih ${JSON.stringify(date)} · Kilitle ${JSON.stringify(save)} · Ofis Adı ${JSON.stringify(office)} · Nakit Kasa seçici ${JSON.stringify(select)}`);
    ok(date.h >= 40 && date.h <= 44, `tarih kutusu yüksekliği 40–44 px (${date.h})`);
    ok(Math.abs(date.h - office.h) <= 0.5 && Math.abs(date.h - select.h) <= 0.5, `sayfanın öbür form kutularıyla aynı (${office.h} / ${select.h})`);
    ok(date.fs >= 13 && date.fs <= 14, `yazı 13–14 px (${date.fs})`);
    ok(date.ff === save.ff && date.ff === office.ff, "yazı ailesi komşularla aynı");
    ok(date.border === office.border && date.radius === office.radius, `çerçeve ve köşe öbür kutularla aynı (${date.border} ${date.radius})`);
  });

  await step("B 186 (a): Kilitle 30.11.2025 = RET → kartta TEK paragraf (ret yazısı, 'Kilidi Kaldır da aynı nedenle kullanılamıyor'); Kilidi Kaldır'ın ayrı nedeni gizli", async () => {
    const before = norm(await visibleText("#adm-period-unlock-note"));
    ok(before.startsWith("Kilidi Kaldır kullanılamıyor:"), `ret öncesi: Kilidi Kaldır nedeni görünür (${before.slice(0, 80)}…)`);
    const res = await lockFromScreen("2025-11-30");
    ok(res.error, `ret bildirimi: ${res.text.slice(0, 160)}…`);
    ok(lockOf() === "2026-01-31", `veri tabanı: kilit değişmedi (${lockOf()})`);
    const refused = norm(await visibleText("#adm-period-refused"));
    const unlock = norm(await visibleText("#adm-period-unlock-note"));
    console.log(`  ret yazısı: ${refused}`);
    ok(refused.startsWith("Kilit 30.11.2025 gününe alınamadı (Kilidi Kaldır da aynı nedenle kullanılamıyor):"), "ret yazısı tek paragrafta iki durumu söylüyor");
    ok(!unlock, "Kilidi Kaldır'ın ayrı neden paragrafı gizli");
    const paragraphs = await page.evaluate(() => [...document.querySelectorAll("#adm-period p")].filter(p => !p.hidden && p.offsetParent && /Kural Farkı Düzeltme Fiş/.test(p.textContent)).length);
    ok(paragraphs === 1, `kartta fişi anlatan görünür paragraf sayısı 1 (${paragraphs})`);
    ok(await page.locator("#adm-period-clear").isDisabled(), "Kilidi Kaldır yine pasif");
    await shotOf(page.locator("#adm-period"), "ret-tek-paragraf");
  });

  await step("B 190 (d): başka türde hata (gelecek tarih, 400) → önceki ret yazısı kartta KALMAZ; Kilidi Kaldır nedeni geri gelir", async () => {
    const future = new Date(Date.parse(`${TODAY}T00:00:00Z`) + 3 * 86400000).toISOString().slice(0, 10);
    const res = await lockFromScreen(future);
    ok(res.error && /Gelecekteki bir dönem kilitlenemez/.test(res.text), `bildirim: ${res.text}`);
    ok(lockOf() === "2026-01-31", `veri tabanı: kilit değişmedi (${lockOf()})`);
    const refused = norm(await visibleText("#adm-period-refused"));
    ok(!refused, `eski ret yazısı kalmadı (${refused.slice(0, 80)})`);
    const unlock = norm(await visibleText("#adm-period-unlock-note"));
    ok(unlock.startsWith("Kilidi Kaldır kullanılamıyor:"), "Kilidi Kaldır nedeni yeniden görünür");
    await shotOf(page.locator("#adm-period"), "baska-hata-sonrasi");
  });

  ok(!errors.length, `sayfa hatası yok (${errors.join(" | ")})`);
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
} finally {
  await browser.close().catch(() => {});
  await server.close().catch(() => {});
  fixture.cleanup();
}
console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı (çıktı ${OUT})`);
process.exit(failed ? 1 : 0);
