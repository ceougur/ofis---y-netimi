// 2.5.2 KDV-7 EKRANDAN — Raporlar → Tüm Raporlar → KDV Özeti: S-DKA-1 = öneri A (KULLANICI KARARI 28.11 17:30 UTC "bir sonraki sürümde düzeltilsin"; kayıtsız ay, sonraki etkin
// fiş azalışı zaten düştüyse adım almaz — "Temmuz 0, Ağustos 700 = fiş") Dönem Kilidi Temmuz'u kapsarken; DÜŞÜK (1) ayın son günü (31.08) 'İndirilecek KDV Azalışı Düşülecek Ay'
// notu ve Bu Yıl'da Eylül satırı; DÜŞÜK (2) 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)' satırı. Gerçek tıklama + klavye (ders 12); sahte saat (sunucu ve sayfa —
// ders 13); lisans servisi yok (ders 30); pencere seçicisi en üstteki görünür pencere (ders 39); yeni not kartı / satır komşusuyla aynı yazı (ders 57 — hesaplanmış stil).
//   KÂHİN (elle; öneri A'nın örneği ve el hesabı, KDV %20): 391 Ocak 2.000, Şubat 1.000, Mart 400, Nisan 500, Mayıs 300, Haziran 200, Ağustos 200; 191 Ocak 1.000, Şubat 500
//   (İptal Et), Mart 200, Haziran 100; Ocak–Haziran fişleri 1.000 / 500 / 200 / 500 / 300 / 100; Şubat alışı İptal Et; Temmuz atlanır; Ağustos fişi 200 + 500 = 700.
// KDV-7 TUR 2 (D) — S-KDV7-1 = B (KULLANICI KARARI 02.12.2026 14:00 UTC "önerini uygula"): V3 — Ağustos fişi (200) kesildikten SONRA Şubat alışı İptal Et; atlanan Temmuz adım almaz,
//   Ağustos 200 = fiş, azalış Eylül'de (500 = Eylül ön izlemesi). Taban (KDV-7 ucu) ekranında Temmuz 500, Ağustos 200 + 'Zincirle Uyuşmayan' notu, Eylül satırı yok.
// Çıkış: "N geçti, M kaldı". Ekran görüntüleri EKRAN_DIR'e. (CI listesine eklenecek — ci.yml'ye bu turda eklenmedi.)
import { kdvKaldir } from "../fixtures/kdv-azalt-255.mjs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);

const PASS = "Prova-Admin-2026!";
const MODAL = ".hof-modal-backdrop.is-visible";
const RESULTS = ["Önceki Dönemden Devreden KDV", "Ödenecek KDV", "Sonraki Döneme Devreden KDV"];
const digits = text => String(text || "").replace(/[^\d,]/g, "");
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const roots = [];
const apps = [];
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};

/** Program kurulumu (API) — veri programın kendi uçlarından. */
async function install(now, machine) {
  const root = mkdtempSync(path.join(tmpdir(), "destekofis-kdv7-"));
  roots.push(root);
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: machine } });
  apps.push(app);
  const base = `http://127.0.0.1:${(await app.listen(0, "127.0.0.1")).port}`;
  const api = createClient(base);
  await api.login("admin", PASS);
  const must = async (label, promise) => {
    const res = await promise;
    if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
    return unwrap(res);
  };
  await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
  const T = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Toptancı Kırtasiye", type: "supplier", registeredOn: "2026-01-01" }))).id;
  const M = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Ayşe Kaya", type: "customer", registeredOn: "2026-01-01" }))).id;
  let n = 0;
  const h = {
    app,
    base,
    must,
    api,
    sell: (date, net) => must(`satış ${date}`, api.post("/api/workspace/invoices", { scenario: "service_sale", accountId: M, issueDate: date, lines: [{ name: "Danışmanlık", qty: 1, unitPrice: net, vatRate: 20 }], payment: { rest: "open" } })),
    buy: async (date, net) => (await must(`alış ${date}`, api.post("/api/workspace/invoices", { kind: "purchase", scenario: "expense_purchase", accountId: T, issueDate: date, number: `TK-${(n += 1)}`, lines: [{ name: "Kırtasiye", qty: 1, unitPrice: net, vatRate: 20, expenseCode: "office" }], payment: { rest: "open" } }))).id,
    offset: async month => (await must(`${month} mahsubu`, api.post("/api/workspace/tax/vat-offset", { month }))).offset,
    // S-MMI-1 = A (2.5.5): azalış Düzenle ile (iptal belgenin ayını artık değiştirmez).
    cancel: id => must("Düzenle (KDV'siz)", kdvKaldir(api, id)),
  };
  return h;
}
/** Ortak veri (kâhin başlıktaki el hesabı). */
async function standard(h, { july = false } = {}) {
  await h.sell("2026-01-05", 10000);
  await h.buy("2026-01-10", 5000);
  await h.sell("2026-02-05", 5000);
  const sb = await h.buy("2026-02-10", 2500);
  await h.sell("2026-03-05", 2000);
  await h.buy("2026-03-10", 1000);
  await h.sell("2026-04-05", 2500);
  await h.sell("2026-05-05", 1500);
  await h.sell("2026-06-05", 1000);
  await h.buy("2026-06-10", 500);
  if (july) await h.sell("2026-07-05", 2500);
  await h.sell("2026-08-05", 1000);
  return sb;
}

const browser = await chromium.launch();
const errors = [];
let page;
const shot = name => page.screenshot({ path: path.join(process.env.EKRAN_DIR || roots[0], `${name}.png`) }).catch(() => null);
const ready = () =>
  page.waitForFunction(
    sel => {
      const main = document.querySelector(`${sel} [data-rc-main]`);
      return main && main.getAttribute("aria-busy") !== "true" && main.querySelector(".hof-rc-table, .hof-rc-summary, .hof-empty") && !/Rapor hazırlanıyor|Güncelleniyor…/.test(main.querySelector("[data-rc-busy]:not([hidden])")?.textContent || "") && !/Rapor hazırlanıyor/.test(main.innerText);
    },
    MODAL,
    { timeout: 15000 },
  );
const summaryOf = () => page.evaluate(sel => Object.fromEntries([...document.querySelectorAll(`${sel} [data-rc-main] .hof-rc-summary span`)].map(span => [span.querySelector("small").textContent.trim(), span.querySelector("b").textContent.trim()])), MODAL);
const cells = selector => page.$$eval(selector, rows => rows.map(row => [...row.querySelectorAll("td")].map(td => td.textContent.trim())));
const table = async () => ({ body: await cells(`${MODAL} [data-rc-main] .hof-rc-table tbody tr`), foot: await cells(`${MODAL} [data-rc-main] .hof-rc-table tfoot tr`) });
const three = summary => RESULTS.map(label => digits(summary[label]));
async function range(from, to) {
  await page.fill(`${MODAL} [data-rc-main] [data-param="from"]`, from);
  await page.fill(`${MODAL} [data-rc-main] [data-param="to"]`, to);
  await page.focus(`${MODAL} [data-rc-main] [data-rc-run]`);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  await ready();
}
/** Tarayıcıyı programa bağlar, giriş yapar ve KDV Özeti'ni açar. */
async function open(h) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1, locale: "tr-TR" });
  await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
  page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => errors.push(error.message));
  await installPageClock(page, h.app.config.now);
  await page.goto(`${h.base}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.waitForSelector(`${MODAL} [data-rc-list] [data-report="kdv-ozeti"]`);
  await page.click(`${MODAL} [data-rc-list] [data-report="kdv-ozeti"]`);
  await ready();
}
/** Ders 57: verilen iki özet kartının (ad + değer) hesaplanmış yazı ailesi / puntosu / ağırlığı aynı mı; not kartı tam genişlikte mi. */
const cardStyle = labels =>
  page.evaluate(
    ([sel, names]) => {
      const box = document.querySelector(`${sel} [data-rc-main] .hof-rc-result`) || document.querySelector(`${sel} [data-rc-main]`);
      const spans = [...box.querySelectorAll(".hof-rc-summary span")];
      return names.map(name => {
        const span = spans.find(item => item.querySelector("small").textContent.trim() === name);
        if (!span) return null;
        const look = el => {
          const s = getComputedStyle(el);
          return [s.fontFamily, s.fontSize, s.fontWeight, s.lineHeight].join(" | ");
        };
        return { small: look(span.querySelector("small")), b: look(span.querySelector("b")), note: span.classList.contains("is-note"), full: Math.round(span.getBoundingClientRect().width) >= Math.round(span.parentElement.getBoundingClientRect().width) - 2 };
      });
    },
    [MODAL, labels],
  );
/** Ders 57: iki tablo satırının ikinci hücresinin (Belge Türü) ve tutar hücresinin hesaplanmış yazısı aynı mı. */
const rowStyle = (a, b) =>
  page.evaluate(
    ([sel, first, second]) => {
      const rows = [...document.querySelectorAll(`${sel} [data-rc-main] .hof-rc-table tbody tr`)];
      const look = text => {
        const row = rows.find(item => item.cells[1]?.textContent.trim().startsWith(text));
        if (!row) return null;
        return [1, 5].map(i => {
          const s = getComputedStyle(row.cells[i]);
          return [s.fontFamily, s.fontSize, s.fontWeight, Math.round(row.cells[i].getBoundingClientRect().height)].join(" | ");
        });
      };
      return [look(first), look(second)];
    },
    [MODAL, a, b],
  );

try {
  console.log("A) S-DKA-1: Temmuz (kayıtsız) atlanır, Ağustos mahsup; arada Şubat alışı İptal Et; Dönem Kilidi 31.07 (bugün 03.09.2026)");
  const a = await install("2026-09-03T10:00:00+03:00", "a1b2c3d4e5f60718293a4b5c6d7e8f61");
  const sb = await standard(a);
  for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]) await a.offset(m);
  await a.cancel(sb);
  const aug = await a.offset("2026-08");
  ok(aug.carryInMinor === 0 && aug.payableMinor === 70000 && aug.carryOutMinor === 0, `Ağustos fişi 0 / 700 / 0 (veri tabanı) (${JSON.stringify([aug.carryInMinor, aug.payableMinor, aug.carryOutMinor])})`);
  await a.must("Dönem Kilidi 31.07", a.api.put("/api/admin/period-lock", { lockedUntil: "2026-07-31" }));
  await open(a);
  await range("2026-07-01", "2026-08-31");
  let summary = await summaryOf();
  let t = await table();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "700,00", "0,00"]), `Temmuz–Ağustos özet 0 / 700 / 0 (${JSON.stringify(summary)})`);
  const lines = t.body.filter(row => RESULTS.includes(row[1]) || row[1].startsWith("Önceki Dönem İndirilecek")).map(row => [row[0], row[1], digits(row[5])]);
  ok(
    JSON.stringify(lines) === JSON.stringify([["Ağustos 2026", "Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)", "500,00"], ["Ağustos 2026", "Ödenecek KDV", "700,00"]]),
    `ay satırları: azalış ve 700 Ağustos'ta, Temmuz satırı yok (taban: Temmuz 500, Ağustos 200) (${JSON.stringify(lines)})`,
  );
  ok(!("Zincirle Uyuşmayan Mahsup Fişi" in summary) && !("Mahsup Edilmemiş Ay" in summary), `'Zincirle Uyuşmayan' / 'Mahsup Edilmemiş Ay' notu yok (${JSON.stringify(Object.keys(summary))})`);
  ok(/^Ağustos 2026: (₺500,00|500,00 TL) \(Şubat 2026\) /.test(summary["İndirilecek KDV Azalışı Düşülen Ay"] || ""), `azalış notu Ağustos (${summary["İndirilecek KDV Azalışı Düşülen Ay"]})`);
  await shot("kdv7-a-temmuz-agustos-kilitli");
  await range("2026-07-01", "2026-07-31");
  summary = await summaryOf();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "0,00", "0,00"]), `Temmuz tek ay 0 / 0 / 0 (taban 0 / 500 / 0) (${JSON.stringify(summary)})`);
  await shot("kdv7-a-temmuz");

  console.log("B) DÜŞÜK (1): bugün 31.08.2026, Ocak–Ağustos mahsuplu, sonra Şubat alışı İptal Et");
  const b = await install("2026-08-31T10:00:00+03:00", "a1b2c3d4e5f60718293a4b5c6d7e8f62");
  const sb2 = await standard(b, { july: true });
  for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08"]) await b.offset(m);
  await b.cancel(sb2);
  await open(b);
  await range("2026-01-01", "2026-12-31");
  summary = await summaryOf();
  t = await table();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "3800,00", "0,00"]), `Bu Yıl (31.08) Ödenecek 3.800 = 391 5.100 − 191 1.300 (taban 3.300) (${JSON.stringify(three(summary))})`);
  const sep = t.body.filter(row => row[0] === "Eylül 2026").map(row => [row[1], digits(row[5])]);
  ok(JSON.stringify(sep) === JSON.stringify([["Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)", "500,00"], ["Ödenecek KDV", "500,00"]]), `Eylül satırları (${JSON.stringify(sep)})`);
  await shot("kdv7-b-bu-yil-31-08");
  await range("1976-01-01", "2026-08-31");
  summary = await summaryOf();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "3300,00", "0,00"]), `Tüm Zamanlar (bugüne kadar) 3.300 — sayı AYNEN (${JSON.stringify(three(summary))})`);
  const later = summary["İndirilecek KDV Azalışı Düşülecek Ay"] || "";
  ok(/^Eylül 2026: (₺500,00|500,00 TL) \(Şubat 2026\) \(mahsubu kesilmiş aylardan sonra girilen/.test(later), `'İndirilecek KDV Azalışı Düşülecek Ay' notu (${later})`);
  const looks = await cardStyle(["İndirilecek KDV Azalışı Düşülecek Ay", "Mahsuptan Sonra Değişen Ay"]);
  ok(looks[0] && looks[1] && looks[0].note && looks[0].full && looks[0].small === looks[1].small && looks[0].b === looks[1].b, `ders 57: yeni not kartı komşu not kartıyla aynı yazı, tam genişlik (${JSON.stringify(looks)})`);
  await shot("kdv7-b-tum-zamanlar-31-08");

  console.log("C) DÜŞÜK (2): Haziran fişinden sonra Şubat alışı İptal Et (−500) ve Haziran'a alış KDV +300");
  const c = await install("2026-09-03T10:00:00+03:00", "a1b2c3d4e5f60718293a4b5c6d7e8f63");
  const sb3 = await standard(c);
  for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]) await c.offset(m);
  await c.cancel(sb3);
  await c.buy("2026-06-20", 1500);
  await open(c);
  await range("2026-06-01", "2026-07-31");
  summary = await summaryOf();
  t = await table();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "300,00", "0,00"]), `Haziran–Temmuz 0 / 300 / 0 (sayı AYNEN) (${JSON.stringify(three(summary))})`);
  const named = t.body.filter(row => /İndirilecek KDV (Azalışı|Farkı)/.test(row[1])).map(row => [row[0], row[1], digits(row[5])]);
  ok(
    JSON.stringify(named) === JSON.stringify([["Haziran 2026", "Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)", "300,00"], ["Temmuz 2026", "Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)", "200,00"]]),
    `satır adları: Haziran 'Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı' (taban 'Önceki Dönem …'), Temmuz AYNEN (${JSON.stringify(named)})`,
  );
  const rows = await rowStyle("Mahsup Fişi ile Bugünkü", "Önceki Dönem İndirilecek");
  ok(rows[0] && rows[1] && JSON.stringify(rows[0]) === JSON.stringify(rows[1]), `ders 57: yeni adlı satır komşu azalış satırıyla aynı yazı / yükseklik (${JSON.stringify(rows)})`);
  await shot("kdv7-c-haziran-temmuz");
  await range("2026-06-01", "2026-06-30");
  summary = await summaryOf();
  ok(digits(summary["Mahsup Fişi ile Bugünkü İndirilecek KDV Farkı (Şubat 2026)"]) === "300,00", `Haziran tek ay özet kartı adı (${JSON.stringify(Object.keys(summary))})`);
  await shot("kdv7-c-haziran");

  console.log("D) S-KDV7-1 = B (V3): Ağustos fişinden SONRA Şubat alışı İptal Et (bugün 03.09.2026)");
  const d = await install("2026-09-03T10:00:00+03:00", "a1b2c3d4e5f60718293a4b5c6d7e8f64");
  const sb4 = await standard(d);
  for (const m of ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]) await d.offset(m);
  const aug4 = await d.offset("2026-08");
  ok(aug4.carryInMinor === 0 && aug4.payableMinor === 20000 && aug4.carryOutMinor === 0, `V3 Ağustos fişi 0 / 200 / 0 (veri tabanı) (${JSON.stringify([aug4.carryInMinor, aug4.payableMinor, aug4.carryOutMinor])})`);
  await d.cancel(sb4);
  await open(d);
  await range("2026-07-01", "2026-09-30");
  summary = await summaryOf();
  t = await table();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "700,00", "0,00"]), `V3 Temmuz–Eylül özet 0 / 700 / 0 (${JSON.stringify(three(summary))})`);
  const v3 = t.body.filter(row => RESULTS.includes(row[1]) || /İndirilecek KDV (Azalışı|Farkı)/.test(row[1])).map(row => [row[0], row[1], digits(row[5])]);
  ok(
    JSON.stringify(v3) === JSON.stringify([["Ağustos 2026", "Ödenecek KDV", "200,00"], ["Eylül 2026", "Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)", "500,00"], ["Eylül 2026", "Ödenecek KDV", "500,00"]]),
    `V3 ay satırları: Temmuz satırı yok, Ağustos 200 = fiş, azalış ve 500 Eylül'de (taban: Temmuz 500, Ağustos 200, Eylül yok) (${JSON.stringify(v3)})`,
  );
  ok(!("Zincirle Uyuşmayan Mahsup Fişi" in summary) && !("Mahsup Edilmemiş Ay" in summary), `V3 'Zincirle Uyuşmayan' / 'Mahsup Edilmemiş Ay' notu yok (${JSON.stringify(Object.keys(summary))})`);
  const v3rows = await rowStyle("Önceki Dönem İndirilecek", "Ödenecek KDV");
  ok(v3rows[0] && v3rows[1] && JSON.stringify(v3rows[0]) === JSON.stringify(v3rows[1]), `ders 57: Eylül azalış satırı komşu Ödenecek KDV satırıyla aynı yazı / yükseklik (${JSON.stringify(v3rows)})`);
  await shot("kdv7t2-d-v3-temmuz-eylul");
  await range("2026-07-01", "2026-07-31");
  summary = await summaryOf();
  ok(JSON.stringify(three(summary)) === JSON.stringify(["0,00", "0,00", "0,00"]), `V3 Temmuz tek ay 0 / 0 / 0 (taban 0 / 500 / 0) (${JSON.stringify(three(summary))})`);
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
  if (page) await page.screenshot({ path: path.join(process.env.EKRAN_DIR || roots[0], "kdv7-hata.png"), fullPage: true }).catch(() => null);
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-kdv-kayitsiz-atlama-252: ${passed} geçti, ${failed} kaldı`);
  await browser.close();
  for (const app of apps) await app.close();
  if (!process.env.EKRAN_DIR) for (const root of roots) rmSync(root, { recursive: true, force: true });
  process.exitCode = failed ? 1 : 0;
}
