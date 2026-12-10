// 2.5.2 DEVİR KOD TURU B — (a) 'SIRAYLA MAHSUP ET' EKRANDAN (S-D4A8-2 = C, S-D4A11-1 = A; görev metni docs/devir/2.5.2-DEVAM/ktb-istem.txt (a)).
// Raporlar → Tüm Raporlar → KDV Özeti → KDV Mahsup Fişi Oluştur penceresinde 'Sırayla Mahsup Et': geçen yılın (2026; bugün 05.01.2027 — sahte saat, sunucu ve sayfa, ders 13)
// mahsubu yapılmamış üç ayı (Mart devreden, Nisan devredenli, Haziran iadeli) ONAY penceresinden sonra sırayla mahsup eder; SONUÇ penceresi; Vazgeç hiçbir şey yazmaz; ekranda
// başka yılın ayı seçiliyken düğme pasif ve nedeni yazılı; DERS 57: düğme aynı satırdaki komşularıyla (Kapat, Mahsup Fişini Oluştur) aynı yazı ailesi / punto / yükseklik / çerçeve
// (hesaplanmış stil). Gerçek tıklama (ders 12); pencere seçicisi en üstteki görünür pencere (ders 39); lisans servisi yok (ders 30). Veri programın API'sinden; sayılar veri tabanından.
//   KÂHİN (elle, KDV %20): Mart 391 200 / 191 600 → devreden 400; Nisan 391 400 / 191 100, kullanılan devreden 400 → devreden 100; Haziran 391 600 / 191 100 (satıştan iade KDV'si),
//   kullanılan devreden 100 → ödenecek 400. Kasım 2025 (önceki yıl) mahsupsuz kalır.
// Çıkış: "N geçti, M kaldı". Ekran görüntüleri EKRAN_DIR'e.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-ktb-sirayla-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f52" } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const api = createClient(BASE);
await api.login("admin", PASS);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const C = (await must("müşteri", api.post("/api/workspace/accounts", { name: "Sıra Müşterisi", type: "customer" }))).id;
const S = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Sıra Tedarikçisi", type: "supplier" }))).id;
const inv = (kind, accountId, number, issueDate, price) => must(`${kind} ${number}`, api.post("/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));
await inv("sale", C, "S-2511", "2025-11-10", 500);
await inv("sale", C, "S-03", "2026-03-10", 1000);
await inv("purchase", S, "A-03", "2026-03-15", 3000);
await inv("sale", C, "S-04", "2026-04-10", 2000);
await inv("purchase", S, "A-04", "2026-04-15", 500);
await inv("sale", C, "S-06a", "2026-06-05", 2500);
const sale = await inv("sale", C, "S-06b", "2026-06-08", 500);
const detail = await must("S-06b", api.get(`/api/workspace/invoices/${sale.id}`));
await must("S-06b iadesi", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: sale.id, issueDate: "2026-06-20", lines: [{ originLineId: (detail.invoice || detail).lines[0].id, qty: 1 }], payment: { rest: "open" }, force: true }));

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const MODAL = ".hof-modal-backdrop.is-visible";
const top = `${MODAL}:nth-last-child(1 of ${MODAL})`;
// Pencere açılış / kapanış geçişi bitsin (yarı saydam görüntü olmasın).
const shot = async name => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(process.env.EKRAN_DIR || root, `${name}.png`) }).catch(() => null);
};
const rows = () => app.store.all("SELECT month, out_minor AS o, in_minor AS i, carry_in_minor AS ci, carry_out_minor AS co, payable_minor AS p FROM vat_offsets WHERE status = 'active' ORDER BY month").map(row => ({ ...row }));
const EXPECTED = [
  { month: "2026-03", o: 20000, i: 60000, ci: 0, co: 40000, p: 0 },
  { month: "2026-04", o: 40000, i: 10000, ci: 40000, co: 10000, p: 0 },
  { month: "2026-06", o: 60000, i: 10000, ci: 10000, co: 0, p: 40000 },
];
const cells = selector => page.$$eval(selector, list => list.map(row => [...row.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim())));
const digits = text => String(text || "").replace(/[^\d,]/g, "");
/** DERS 57: eylem satırındaki düğmelerin hesaplanmış stili (yazı ailesi, punto, yükseklik, çerçeve kalınlığı). */
const buttonStyles = () =>
  page.evaluate(sel => [...document.querySelectorAll(`${sel} [data-vat-root] > .hof-actions > button`)].map(node => {
    const style = getComputedStyle(node);
    return { who: node.textContent.trim(), fontFamily: style.fontFamily, fontSize: style.fontSize, height: `${Math.round(node.getBoundingClientRect().height)}px`, borderTopWidth: style.borderTopWidth, fontWeight: style.fontWeight };
  }), top);
const settle = () => page.waitForFunction(sel => !/Hazırlanıyor/.test(document.querySelector(`${sel} [data-vat-root]`)?.innerText || "Hazırlanıyor"), top, { timeout: 15000 });

try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  console.log("A) Raporlar → Tüm Raporlar → KDV Özeti → KDV Mahsup Fişi Oluştur: düğme görünür, Aralık 2026 seçiliyken etkin; DERS 57 stil");
  await page.click('#hof-sidecard [data-action="analytics"]');
  await page.waitForSelector(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.click(`${MODAL} .hof-rep-tab[data-tab="all"]`);
  await page.waitForSelector(`${MODAL} [data-rc-list] [data-report="kdv-ozeti"]`);
  await page.click(`${MODAL} [data-rc-list] [data-report="kdv-ozeti"]`);
  await page.waitForSelector(`${MODAL} [data-rc-action="vat-offset"]`);
  await page.click(`${MODAL} [data-rc-action="vat-offset"]`);
  await page.waitForSelector(`${top} [data-vat-sequence]`);
  await settle();
  ok((await page.inputValue(`${top} [data-vat-month]`)) === "2026-12", "ilk seçili ay Aralık 2026");
  ok(!(await page.isDisabled(`${top} [data-vat-sequence]`)), "Sırayla Mahsup Et etkin (geçen yılın ayı seçili, üç mahsupsuz ay)");
  ok((await page.textContent(`${top} [data-vat-sequence]`)).trim() === "Sırayla Mahsup Et", "düğme adı yazım düzeninde");
  ok(!(await page.$(`${top} [data-vat-sequence-why]`)), "etkinken neden yazısı yok");
  const styles = await buttonStyles();
  const seqStyle = styles.find(row => row.who === "Sırayla Mahsup Et");
  const diffs = styles.filter(row => ["fontFamily", "fontSize", "height", "borderTopWidth"].some(key => row[key] !== seqStyle?.[key]));
  ok(styles.length === 3 && seqStyle && diffs.length === 0, `DERS 57 — eylem satırı (Kapat · Sırayla Mahsup Et · Mahsup Fişini Oluştur) aynı yazı ailesi / punto / yükseklik / çerçeve: ${JSON.stringify(styles)}`);
  console.log(`    STIL ${JSON.stringify(styles)}`);
  await shot("ktb-a1-pencere-etkin");

  console.log("B) Kasım 2025 seçilince pasif ve nedeni görünür yazı");
  await page.selectOption(`${top} [data-vat-month]`, "2025-11");
  await page.waitForSelector(`${top} [data-vat-sequence-why]`);
  ok(await page.isDisabled(`${top} [data-vat-sequence]`), "pasif");
  const why = (await page.textContent(`${top} [data-vat-sequence-why]`)).trim();
  ok(why === "Sırayla Mahsup Et yalnız geçen yılın (2026) mahsubu yapılmamış aylarını mahsup eder; ekranda 2025 yılının ayı seçili. 2026 yılından bir ay seçin.", `neden: ${why}`);
  await shot("ktb-a2-pasif-baska-yil");
  await page.selectOption(`${top} [data-vat-month]`, "2026-12");
  await page.waitForFunction(sel => !document.querySelector(`${sel} [data-vat-sequence]`)?.disabled, top);

  console.log("C) Onay penceresi: üç ay ve sayıları; Vazgeç → hiçbir şey yazılmaz");
  await page.click(`${top} [data-vat-sequence]`);
  await page.waitForSelector(`${top} [data-vat-sequence-table]`);
  let body = await cells(`${top} [data-vat-sequence-table] tbody tr`);
  ok(JSON.stringify(body.map(row => row[0])) === JSON.stringify(["Mart 2026", "Nisan 2026", "Haziran 2026"]), `aylar ${JSON.stringify(body.map(row => row[0]))}`);
  ok(JSON.stringify(body.map(row => [digits(row[1]), digits(row[2]), digits(row[3]), row[4].replace(/\s*₺?[\d.]+,\d\d$/, ""), digits(row[4].replace(/^.*\)\s*/, ""))])) === JSON.stringify([["200,00", "600,00", "0,00", "Devreden (190)", "400,00"], ["400,00", "100,00", "400,00", "Devreden (190)", "100,00"], ["600,00", "100,00", "100,00", "Ödenecek (360)", "400,00"]]), `sayılar ${JSON.stringify(body)}`);
  await shot("ktb-a3-onay");
  await page.click(`${top} [data-answer="no"]`);
  await page.waitForTimeout(300);
  ok(rows().length === 0, "Vazgeç: veri tabanında mahsup fişi yok");

  console.log("D) Onay → Sırayla Mahsup Et → sonuç penceresi; veri tabanı = elle beklenen");
  await page.click(`${top} [data-vat-sequence]`);
  await page.waitForSelector(`${top} [data-vat-sequence-table]`);
  console.log('    [soru] "Sırayla Mahsup Et" onayı → Sırayla Mahsup Et (senaryo üç ayı yazar)');
  await page.click(`${top} [data-answer="yes"]`);
  await page.waitForSelector(`${top} [data-vat-sequence-intro]`, { timeout: 30000 });
  ok((await page.textContent(`${top} [data-vat-sequence-intro]`)).trim() === "3 ayın mahsup fişi yazıldı.", "sonuç: 3 ay");
  body = await cells(`${top} [data-vat-sequence-table] tbody tr`);
  ok(body.length === 3 && body[2][0] === "Haziran 2026" && digits(body[2][4]) === "360400,00", `sonuç tablosu ${JSON.stringify(body)}`);
  ok(!(await page.$(`${top} [data-vat-sequence-stop]`)), "durma iletisi yok");
  await shot("ktb-a4-sonuc");
  ok(JSON.stringify(rows()) === JSON.stringify(EXPECTED), `veri tabanı ${JSON.stringify(rows())}`);
  await page.click(`${top} [data-answer="ok"]`);
  await page.waitForSelector(`${top} [data-vat-sequence-why]`);
  ok((await page.textContent(`${top} [data-vat-sequence-why]`)).trim() === "2026 yılında mahsubu yapılmamış KDV'li ay yok.", "bitince pasif: neden yazılı");
  ok(await page.isDisabled(`${top} [data-vat-sequence]`), "bitince pasif");
  const list = await cells(`${top} .hof-tax-offsets tbody tr`);
  ok(list.length === 3 && list.every(row => row[6] === "Etkin"), `Mahsup Edilen Aylar: ${JSON.stringify(list.map(row => [row[0], row[6]]))}`);
  await shot("ktb-a5-bitti");
  ok(!rows().some(row => row.month.startsWith("2025")), "Kasım 2025'e dokunulmadı");
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
  await page.screenshot({ path: path.join(process.env.EKRAN_DIR || root, "ktb-sirayla-hata.png"), fullPage: true }).catch(() => null);
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-ktb-sirayla-mahsup-252: ${passed} geçti, ${failed} kaldı`);
  await browser.close();
  await app.close();
  if (!process.env.EKRAN_DIR) rmSync(root, { recursive: true, force: true });
  process.exitCode = failed ? 1 : 0;
}
