// 2.5.2 BKT-1 — Cari ekranı EKRANDAN: kullanıcının 30.11.2026 iki bildirimi + WhatsApp DÜŞÜK-1 + Grup Özeti klavyesi (yalnız istemci; para / defter değişmez).
// KULLANICI 30.11.2026 07:29 UTC (AYNEN): "TARİH PENCERESİNE TARİH GİRİŞİ YAPILAMIYOR SORUN VAR, YILI YAZARKEN BAŞA ATLIYOR. TAKVİMDEN SEÇME DOĞRU ÇALIŞIYOR."
// KULLANICI 30.11.2026 07:35 UTC (AYNEN): "yazı sitili ve punto büyüklüğüde farklı …" — DERS 57.
//   A Tarih Aralığı'na GERÇEK KLAVYEYLE (tuş başı ~120 ms, Tab; ders 12): 15.06.2026 → 15.06.2026, sonra 01.01.2025 → 31.12.2025. Son değerler doğru, odak kutuda,
//     liste o aralıkla yüklenir (Tahsilat sütunu = veri tabanı), ara yıllı (0002 …) istek 0, yükleme isteği ≤ 1 / yazılan tarih.
//   B Nasıl bozulur listesi (docs/devir/2.5.2-DEVAM/bkt1-tasarim.md §1): ara yılda Enter (istek yok), Backspace (yarım tarih — istek yok), bitiş < başlangıç (neden yazılır,
//     istek yok), yazım sürerken başka bilgisayardan kayıt (canlı yenileme) — yazım bozulmaz, takvimden seçimin eşdeğeri (tek "change", tam değer — yerel takvim
//     penceresi başsız tarayıcıda açılmaz), dönem seçicisi değişince Tarih Aralığı kutuları kalkıp geri gelir.
//   C Stil (DERS 57): süzgeç satırı + Tahsilat Dönemi satırındaki bütün görünür kutu / seçicilerin yazı ailesi, punto, kalınlık, yükseklik, çerçeve AYNI (Liste ve Grup
//     Özeti; 1440 ve 390 px). Ekran görüntüleri EKRAN_DIR.
//   D WhatsApp DÜŞÜK-1 (BAŞ MİMAR KARARI 28.11 03:35): Grup Özeti'nde "Bu Dönemde Ödeme Yapanlar" kaldırılıp Liste'ye geçilince liste yanıtı (yapay 3 sn gecikme —
//     ders 20) gelene kadar 'Tümüne WhatsApp' görünmez, "hepsini seç" pasif; o anda gönderim isteği (all: true) GİTMEZ. Yanıt gelince düğme döner.
//   E Grup Özeti ▸ (UI/UX 2.5.1 DÜŞÜK): Enter alt grupları açar (Liste'ye geçmez), Space kapatır, odak düğmede kalır.
// Sahte saat 20.06.2026 (sunucu + sayfa; ders 13); lisans servisi yok (ders 30); pencere seçicisi en üstteki görünür pencere (ders 39); tarayıcı süreci tr_TR
// (tarih kutusunun gün.ay.yıl sırası). Çalıştırma: node test/e2e/senaryo-bkt1-cari-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>). Çıkış: kalan > 0 → 1.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
// Ortak stil denetimi her zaman BU kopyadan (eski koda yalnız yeni test dosyaları girer — ders 51).
const { controlStyles } = await import(pathToFileURL(path.join(HERE, "stil-uyum.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-06-20T10:00:00+03:00";
const TODAY = "2026-06-20";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-bkt1-cari-"));
const shots = process.env.EKRAN_DIR || "";
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "c3d4e5f60718293a4b5c6d7e8f617283" } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const api = createClient(BASE);
await api.login("admin", PASS);
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};
const ACCAPI = "/api/workspace/accounts";
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const group = async (name, parentId = "") => (await must(`grup ${name}`, api.post("/api/workspace/plans/groups", { name, ...(parentId ? { parentId } : {}) }))).id;
const GA = await group("A Grubu");
const GA1 = await group("1. Sınıf", GA);
const GA2 = await group("2. Sınıf", GA);
const GB = await group("B Grubu");
const cari = async (name, extra = {}) => (await must(`cari ${name}`, api.post(ACCAPI, { name, type: "customer", registeredOn: "2025-01-01", phone: `0532 252 ${String(Math.floor(Math.random() * 90) + 10)} ${String(Math.floor(Math.random() * 90) + 10)}`, ...extra }))).id;
const collect = (id, amount, date) => must(`tahsilat ${amount} ${date}`, api.post(`${ACCAPI}/${id}/entries`, { kind: "in", amount: String(amount), date, method: "cash", similarOk: true, note: "Tahsilat" }));
const debt = (id, amount, date) => must(`borç ${amount}`, api.post(`${ACCAPI}/${id}/entries`, { kind: "debt", amount: String(amount), date, note: "Borç" }));
const AHMET = await cari("Ahmet Ödeyen", { groupId: GA, subgroupId: GA1 });
const AYLA = await cari("Ayla Ödeyen", { groupId: GA, subgroupId: GA2 });
const BORA = await cari("Bora Ödemeyen", { groupId: GB });
const DENIZ = await cari("Deniz Bugün");
await debt(AHMET, 2000, "2025-01-05");
await debt(AYLA, 2000, "2025-01-05");
await debt(BORA, 1000, "2025-01-05");
await debt(DENIZ, 500, "2025-01-05");
await collect(AHMET, 400, "2025-03-10");
await collect(AHMET, 250, "2026-06-15");
await collect(AYLA, 600, "2025-11-20");
await collect(DENIZ, 150, TODAY);
// Veri tabanından (ekrandan bağımsız): carinin aralıktaki nakit tahsilatı (bu veride tahsilatın tek yolu).
const dbCollected = (id, from, to) => app.store.get("SELECT COALESCE(SUM(amount), 0) AS s FROM account_entries WHERE account_id = ? AND kind = 'in' AND date BETWEEN ? AND ?", id, from, to).s;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const listRequests = [];
page.on("request", request => {
  const url = new URL(request.url());
  if (url.pathname === ACCAPI && request.method() === "GET") listRequests.push(decodeURIComponent(url.search));
});
let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const MODAL = ".hof-modal-backdrop.is-visible";
const ACC = `${MODAL} [data-accounts]`;
const FROM = `${ACC} input[data-period-from]`;
const TO = `${ACC} input[data-period-to]`;
const pause = ms => page.waitForTimeout(ms);
let shotNo = 0;
const shot = async name => {
  shotNo += 1;
  if (shots) await page.screenshot({ path: path.join(shots, `${String(shotNo).padStart(2, "0")}-${name}.png`) }).catch(() => null);
};
const typeHuman = async text => {
  for (const ch of text) {
    await page.keyboard.type(ch);
    await pause(120);
  }
};
// Kullanıcı gibi Tab: Chromium'da yıl bölümünden çıkan ilk Tab kutunun içinde (takvim düğmesi) kalabiliyor — hedef kutuya varana dek en çok 3 kez, insan hızında.
const tabTo = async sel => {
  for (let i = 0; i < 3 && !(await page.evaluate(target => document.activeElement?.matches?.(target), sel)); i += 1) {
    await page.keyboard.press("Tab");
    await pause(150);
  }
};
// Kutunun gün bölümüne kullanıcı gibi tıklanır (tr-TR: gg.aa.yyyy).
const clickDay = async sel => {
  // 2.5.2 BM-CI-3: rapor açılır açılmaz gelen arka plan yenilemesi odaksız süzgeç çubuğunu yeniden çizebilir (CI #1156); yeri bir kez okuyup
  // fareyle tıklamak eski kutuya düşüyordu. Locator tıklaması kutu değişirse yeniden bulup dener (ders 39); gün bölümüne tıklanır.
  const node = page.locator(sel).first();
  await node.waitFor({ state: "visible" });
  const height = await node.evaluate(el => el.getBoundingClientRect().height);
  await node.click({ position: { x: 14, y: height / 2 } });
};
const state = () =>
  page.evaluate(([from, to]) => ({ from: document.querySelector(from)?.value ?? null, to: document.querySelector(to)?.value ?? null, active: document.activeElement?.matches?.(from) ? "başlangıç" : document.activeElement?.matches?.(to) ? "bitiş" : document.activeElement?.tagName || "yok", hint: document.querySelector("[data-period-pending]")?.textContent.trim() || "" }), [FROM, TO]);
const zeroYear = list => list.filter(search => /(^|[^\d])0\d{3}-\d{2}-\d{2}/.test(search));
const rangeLoads = (list, from, to) => list.filter(search => search.includes("period=range") && search.includes(`from=${from}`) && search.includes(`to=${to}`));
const collectedOnScreen = () =>
  page.$$eval(`${ACC} tr[data-account]`, rows => Object.fromEntries(rows.map(row => [row.dataset.account, row.querySelector("td[data-collected] b, td[data-collected] span")?.textContent.trim() || ""])));
const money = text => Number(String(text || "").replace(/[^\d,-]/g, "").replace(",", ".")) || 0;
const waitList = () => page.waitForFunction(sel => !document.querySelector(`${sel} .hof-plans-list .hof-empty, ${sel} .hof-plans-list [data-list-pending]`) || document.querySelector(`${sel} tr[data-account]`), ACC).catch(() => null);

try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.click('#hof-sidecard [data-action="accounts"]');
  await page.waitForSelector(`${ACC} tr[data-account="${AHMET}"]`);

  console.log("C) Stil — süzgeç satırı ile Tahsilat Dönemi satırı aynı yazı ailesi / punto / yükseklik / çerçeve (DERS 57)");
  await page.selectOption(`${ACC} select[data-period]`, "range");
  await page.waitForSelector(FROM);
  for (const [vw, vh] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await pause(400);
    const styles = await controlStyles(page, [`${ACC} .hof-acc-filters`, `${ACC} .hof-acc-period`]);
    const periodControls = styles.rows.filter(row => row.where.endsWith(".hof-acc-period"));
    ok(periodControls.length === 3 && styles.diffs.length === 0, `${vw} px Liste: ${styles.rows.length} denetim (dönem satırında ${periodControls.length}), farklı ${styles.diffs.length}${styles.diffs.length ? ` — ${JSON.stringify(styles.diffs).slice(0, 600)}` : ""}`);
    if (styles.diffs.length) console.log(styles.text.replace(/^/gm, "      "));
    await page.$eval(`${ACC} .hof-acc-period`, node => node.scrollIntoView({ block: "center" }));
    await shot(`stil-liste-${vw}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  console.log("A) Tarih Aralığı'na gerçek klavyeyle yazım (tuş başı 120 ms + Tab)");
  listRequests.length = 0;
  await clickDay(FROM);
  await typeHuman("15062026");
  await tabTo(TO);
  await pause(300);
  let s = await state();
  ok(s.from === "2026-06-15" && s.active === "bitiş", `başlangıç 15.06.2026 yazıldı, Tab ile bitişe geçildi: değer ${s.from}, odak ${s.active}`);
  ok(/bitiş günlerini seçin/.test(s.hint), `bitiş boşken neden yazılı: "${s.hint.slice(0, 80)}"`);
  await typeHuman("15062026");
  await pause(1500);
  s = await state();
  ok(s.from === "2026-06-15" && s.to === "2026-06-15" && s.active === "bitiş", `bitiş 15.06.2026: değerler ${s.from} – ${s.to}, odak ${s.active}`);
  await waitList();
  let onScreen = await collectedOnScreen();
  ok(money(onScreen[AHMET]) === dbCollected(AHMET, "2026-06-15", "2026-06-15") && money(onScreen[AHMET]) === 250, `15.06.2026 Ahmet Tahsilat ekranda ${onScreen[AHMET]} = veri tabanı ${dbCollected(AHMET, "2026-06-15", "2026-06-15")} (beklenen 250)`);
  ok(zeroYear(listRequests).length === 0, `ara yıllı (0002 …) liste isteği 0 (görülen ${zeroYear(listRequests).length}${zeroYear(listRequests).length ? `: ${zeroYear(listRequests)[0].slice(0, 120)}` : ""})`);
  ok(rangeLoads(listRequests, "2026-06-15", "2026-06-15").length === 1 && listRequests.length <= 1, `iki tarih için liste isteği ${listRequests.length} (≤ 1; aralıkla yükleme ${rangeLoads(listRequests, "2026-06-15", "2026-06-15").length})`);
  await shot("a-15-06-2026");

  // Dolu kutuların üstüne yazım: her bölümde değer tam olur — istek tarih başına en çok bir (son tuştan 700 ms sonra).
  listRequests.length = 0;
  await clickDay(FROM);
  await typeHuman("01012025");
  await tabTo(TO);
  await pause(300);
  await typeHuman("31122025");
  await pause(1500);
  s = await state();
  ok(s.from === "2025-01-01" && s.to === "2025-12-31" && s.active === "bitiş", `01.01.2025 → 31.12.2025 (dolu kutunun üstüne): ${s.from} – ${s.to}, odak ${s.active}`);
  await waitList();
  onScreen = await collectedOnScreen();
  const want = { [AHMET]: dbCollected(AHMET, "2025-01-01", "2025-12-31"), [AYLA]: dbCollected(AYLA, "2025-01-01", "2025-12-31"), [DENIZ]: dbCollected(DENIZ, "2025-01-01", "2025-12-31") };
  ok(money(onScreen[AHMET]) === want[AHMET] && want[AHMET] === 400 && money(onScreen[AYLA]) === want[AYLA] && want[AYLA] === 600 && money(onScreen[DENIZ]) === 0, `2025 Tahsilat ekranda Ahmet ${onScreen[AHMET]} / Ayla ${onScreen[AYLA]} / Deniz ${onScreen[DENIZ]} = veri tabanı ${want[AHMET]} / ${want[AYLA]} / ${want[DENIZ]} (beklenen 400 / 600 / 0)`);
  const kpi = await page.$eval(`${ACC} [data-collected-kpi], ${ACC} .hof-plans-kpis`, node => node.textContent.replace(/\s+/g, " ")).catch(() => "");
  ok(/1\.000,00/.test(kpi), `Tahsilat kartı toplamı 1.000,00 (${kpi.slice(0, 160)})`);
  ok(zeroYear(listRequests).length === 0 && listRequests.length <= 2, `dört bölüm yazımında ara yıllı istek ${zeroYear(listRequests).length}, liste isteği ${listRequests.length} (≤ 2 — iki tarih)`);
  await shot("a-2025-yili");

  console.log("B) Nasıl bozulur: ara yılda Enter, Backspace, bitiş < başlangıç, canlı yenileme, takvim eşdeğeri, seçici değişimi");
  listRequests.length = 0;
  await clickDay(TO);
  await typeHuman("311220");
  await page.keyboard.press("Enter");
  await pause(1200);
  s = await state();
  ok(listRequests.length === 0, `ara yılda (0002-12-31 …) Enter: istek ${listRequests.length} (beklenen 0), kutu ${s.to}`);
  await typeHuman("25");
  await pause(1500);
  s = await state();
  ok(s.to === "2025-12-31" && s.active === "bitiş" && listRequests.length <= 1 && zeroYear(listRequests).length === 0, `yazım sürdü → ${s.to}, odak ${s.active}, istek ${listRequests.length}, ara yıllı ${zeroYear(listRequests).length}`);
  listRequests.length = 0;
  await page.keyboard.press("Backspace");
  await pause(1200);
  s = await state();
  ok(listRequests.length === 0 && s.active === "bitiş", `Backspace (yarım tarih): istek ${listRequests.length}, odak ${s.active}, kutu "${s.to}"`);
  await typeHuman("2025");
  await pause(1500);
  s = await state();
  ok(s.to === "2025-12-31", `yıl yeniden yazıldı: ${s.to}`);
  // Yavaş yazım (tuş başı ~900 ms; bekleme süresinden uzun): ara yıllar (0002, 0020, 0202) yine uygulanmaz, sunucuya ara yıllı istek gitmez; son yıl uygulanır.
  // Başlangıç kutusunda denenir: ara yıllı başlangıç (0002-…) ≤ bitiş olduğundan uygulansaydı liste isterdi.
  listRequests.length = 0;
  await clickDay(FROM);
  for (const ch of "01012025") {
    await page.keyboard.type(ch);
    await pause(900);
  }
  await pause(900);
  s = await state();
  ok(s.from === "2025-01-01" && s.to === "2025-12-31" && zeroYear(listRequests).length === 0 && listRequests.length <= 1, `yavaş yazım (900 ms / tuş): ${s.from} – ${s.to}, ara yıllı istek ${zeroYear(listRequests).length}, liste isteği ${listRequests.length}`);
  // Bitiş < başlangıç: neden yazılır, istek gitmez.
  listRequests.length = 0;
  await clickDay(FROM);
  await typeHuman("01012026");
  await pause(1500);
  s = await state();
  ok(s.from === "2026-01-01" && /sonra olamaz/.test(s.hint) && listRequests.length === 0, `bitiş < başlangıç: neden "${s.hint.slice(0, 70)}", istek ${listRequests.length}`);
  // Yazım sürerken başka bilgisayardan kayıt (canlı yenileme): kutu kurulmaz, yazılan kaybolmaz.
  listRequests.length = 0;
  await clickDay(FROM);
  await typeHuman("0101");
  await collect(BORA, 75, "2025-07-07");
  await pause(900);
  await typeHuman("2025");
  await pause(1500);
  s = await state();
  ok(s.from === "2025-01-01" && s.active === "başlangıç" && zeroYear(listRequests).length === 0, `yazarken canlı yenileme: başlangıç ${s.from}, odak ${s.active}, ara yıllı istek ${zeroYear(listRequests).length}`);
  await waitList();
  onScreen = await collectedOnScreen();
  ok(money(onScreen[BORA]) === dbCollected(BORA, "2025-01-01", "2025-12-31") && money(onScreen[BORA]) === 75, `canlı kayıt listede: Bora ${onScreen[BORA]} = veri tabanı ${dbCollected(BORA, "2025-01-01", "2025-12-31")}`);
  // Takvimden seçimin eşdeğeri: tek "change", tam değer → bir yükleme.
  listRequests.length = 0;
  await page.locator(FROM).fill("2025-03-01");
  // Takvimden seçim bekletilmez (tuş yok → hemen; yazımın 700 ms beklemesi yalnız klavyede).
  await pause(300);
  const early = listRequests.length;
  await pause(1200);
  ok(early === 1, `takvim eşdeğeri bekletilmeden yüklendi: 300 ms içinde istek ${early} (beklenen 1)`);
  s = await state();
  onScreen = await collectedOnScreen();
  ok(s.from === "2025-03-01" && rangeLoads(listRequests, "2025-03-01", "2025-12-31").length === 1 && listRequests.length === 1 && money(onScreen[AHMET]) === dbCollected(AHMET, "2025-03-01", "2025-12-31"), `takvim eşdeğeri (fill 2025-03-01): istek ${listRequests.length}, Ahmet ${onScreen[AHMET]} = ${dbCollected(AHMET, "2025-03-01", "2025-12-31")}`);
  // Seçici değişimi: Bugün → kutular kalkar; Tarih Aralığı → kutular değerleriyle geri gelir.
  await page.selectOption(`${ACC} select[data-period]`, "today");
  await pause(800);
  ok(!(await page.$(FROM)), "Bugün seçilince Tarih Aralığı kutuları kalktı");
  await page.selectOption(`${ACC} select[data-period]`, "range");
  await pause(800);
  s = await state();
  ok(s.from === "2025-03-01" && s.to === "2025-12-31", `Tarih Aralığı'na dönünce kutular ${s.from} – ${s.to}`);

  console.log("B2) 2.5.2 BKT-2 (yaşayan mutantlar M21, M36, M38): kutudan çıkınca ve Enter'da HEMEN uygulanır (700 ms beklemeden); ipucu yerinde güncellenir");
  await page.waitForSelector(FROM);
  // M21: başlangıç yazılır, son tuştan hemen sonra bitiş kutusuna tıklanır (kutudan çıkış) → 300 ms içinde tek, doğru istek (bekleme 700 ms'ye kalsaydı 0).
  listRequests.length = 0;
  await clickDay(FROM);
  await typeHuman("01042025");
  await clickDay(TO);
  await pause(200);
  const outEarly = rangeLoads(listRequests, "2025-04-01", "2025-12-31").length;
  await pause(1200);
  s = await state();
  ok(outEarly === 1 && listRequests.length === 1 && s.from === "2025-04-01" && s.active === "bitiş", `M21 kutudan çıkış: ~300 ms içinde aralıkla istek ${outEarly} (beklenen 1), toplam istek ${listRequests.length}, başlangıç ${s.from}, odak ${s.active}`);
  await waitList();
  onScreen = await collectedOnScreen();
  ok(money(onScreen[AYLA]) === dbCollected(AYLA, "2025-04-01", "2025-12-31") && money(onScreen[AYLA]) === 600 && money(onScreen[AHMET]) === 0, `01.04–31.12.2025: Ayla ${onScreen[AYLA]} (beklenen 600), Ahmet ${onScreen[AHMET]} (beklenen 0)`);
  // M36: bitiş yazılır, son tuştan hemen sonra Enter → 300 ms içinde tek, doğru istek.
  listRequests.length = 0;
  await clickDay(TO);
  await typeHuman("30112025");
  await page.keyboard.press("Enter");
  await pause(200);
  const enterEarly = rangeLoads(listRequests, "2025-04-01", "2025-11-30").length;
  await pause(1200);
  s = await state();
  ok(enterEarly === 1 && listRequests.length === 1 && s.to === "2025-11-30" && s.active === "bitiş", `M36 Enter: ~300 ms içinde aralıkla istek ${enterEarly} (beklenen 1), toplam ${listRequests.length}, bitiş ${s.to}, odak ${s.active}`);
  await waitList();
  onScreen = await collectedOnScreen();
  ok(money(onScreen[AYLA]) === dbCollected(AYLA, "2025-04-01", "2025-11-30") && money(onScreen[AYLA]) === 600, `01.04–30.11.2025: Ayla ${onScreen[AYLA]} (beklenen 600)`);
  // M38: bitiş boşaltılır → ipucu "günlerini seçin"; odak bitişteyken bitiş < başlangıç yazılıp Enter → AYNI ipucu yerinde "sonra olamaz"a döner, istek yok.
  listRequests.length = 0;
  await page.locator(TO).fill("");
  await pause(600);
  s = await state();
  ok(s.to === "" && /günlerini seçin/.test(s.hint) && s.active === "bitiş", `bitiş boşaltıldı: ipucu "${s.hint.slice(0, 60)}", odak ${s.active}`);
  await clickDay(TO);
  await typeHuman("01012025");
  await page.keyboard.press("Enter");
  await pause(400);
  s = await state();
  ok(s.to === "2025-01-01" && /^Başlangıç tarihi bitiş tarihinden sonra olamaz\./.test(s.hint) && s.active === "bitiş" && listRequests.length === 0, `M38: bitiş < başlangıç + Enter → ipucu "${s.hint.slice(0, 70)}", odak ${s.active}, istek ${listRequests.length}`);
  await shot("b2-ipucu-sonra-olamaz");
  // Geri: 31.12.2025 (sonraki adımlar Tarih Aralığı'ndan bağımsız).
  await clickDay(TO);
  await typeHuman("31122025");
  await page.keyboard.press("Enter");
  await pause(800);
  s = await state();
  ok(s.to === "2025-12-31" && !s.hint, `bitiş 31.12.2025: ipucu kalktı ("${s.hint}")`);

  console.log("D) WhatsApp DÜŞÜK-1 — Grup Özeti'nde 'Bu Dönemde Ödeme Yapanlar' kaldırılıp Liste'ye geçilince, yanıt gelene kadar 'Tümüne WhatsApp' yok");
  await page.selectOption(`${ACC} select[data-period]`, "today");
  await pause(600);
  await page.check(`${ACC} input[data-paid]`);
  await waitList();
  await pause(800);
  const paidRows = await page.$$eval(`${ACC} tr[data-account]`, rows => rows.length);
  ok(paidRows === 1, `Bugün + ödeyenler: listede ${paidRows} cari (Deniz)`);
  await page.click(`${ACC} [data-display="groups"]`);
  await page.waitForSelector(`${ACC} table[data-groups]`);
  await page.uncheck(`${ACC} input[data-paid]`);
  await pause(1200);
  const posts = [];
  const onPost = request => {
    if (request.method() === "POST" && request.url().includes("/api/workspace/whatsapp/targets")) posts.push(request.postData() || "");
  };
  page.on("request", onPost);
  // Liste yanıtı yapay olarak 3 sn geciktirilir (ders 20: ön koşul zorla kurulur).
  const slow = async route => {
    await new Promise(resolve => setTimeout(resolve, 3000));
    await route.continue().catch(() => null);
  };
  await page.route(url => url.pathname === ACCAPI, slow);
  await page.click(`${ACC} [data-display="list"]`);
  await pause(400);
  const during = await page.evaluate(sel => ({ all: [...document.querySelectorAll(`${sel} [data-act="waStatement"], ${sel} [data-act="waMessage"]`)].filter(node => /Tümüne/.test(node.textContent)).length, head: document.querySelector(`${sel} input[data-select-all]`)?.disabled ?? null, rows: document.querySelectorAll(`${sel} tr[data-account]`).length }), ACC);
  await shot("d-yukleniyor");
  ok(during.all === 0, `yanıt gelene kadar 'Tümüne WhatsApp' düğmesi ${during.all} (beklenen 0; ekranda eski ${during.rows} satır)`);
  ok(during.head !== false, `yanıt gelene kadar "süzgeçteki hepsini seç" kutusu pasif (disabled=${during.head})`);
  // Eski davranışta görünen düğmeye o anda tıklanır (kullanıcı gibi); yenide düğme yok → istek gitmemeli.
  const stale = await page.$(`${ACC} [data-act="waStatement"]`);
  if (stale && /Tümüne/.test(await stale.textContent())) await stale.click().catch(() => null);
  await pause(800);
  ok(!posts.some(body => /"all":true/.test(body)), `o anda gönderim (targets) isteği all:true ${posts.filter(body => /"all":true/.test(body)).length} (beklenen 0)`);
  await page.unroute(url => url.pathname === ACCAPI, slow);
  await page.waitForFunction(sel => document.querySelectorAll(`${sel} tr[data-account]`).length >= 4, ACC, { timeout: 15000 }).catch(() => null);
  await pause(800);
  for (let i = 0; i < 3 && (await page.$(`${MODAL}:not(:has([data-accounts]))`)); i += 1) {
    await page.keyboard.press("Escape");
    await pause(300);
  }
  const after = await page.evaluate(sel => ({ all: [...document.querySelectorAll(`${sel} [data-act="waStatement"], ${sel} [data-act="waMessage"]`)].filter(node => /Tümüne/.test(node.textContent)).length, rows: document.querySelectorAll(`${sel} tr[data-account]`).length, head: document.querySelector(`${sel} input[data-select-all]`)?.disabled ?? null }), ACC);
  ok(after.all === 2 && after.rows === 4 && after.head === false, `yanıt gelince ${after.rows} cari, 'Tümüne WhatsApp' ${after.all} düğme, hepsini seç etkin (disabled=${after.head})`);
  page.off("request", onPost);

  console.log("E) Grup Özeti ▸ — Enter alt grupları açar, Space kapatır, odak düğmede");
  await page.click(`${ACC} [data-display="groups"]`);
  await page.waitForSelector(`${ACC} [data-group-toggle="${GA}"]`);
  await page.focus(`${ACC} [data-group-toggle="${GA}"]`);
  const toggle = () =>
    page.evaluate(([sel, id]) => ({ display: document.querySelector(`${sel} table[data-groups]`) ? "groups" : "list", expanded: document.querySelector(`${sel} [data-group-toggle="${id}"]`)?.getAttribute("aria-expanded") ?? null, subShown: [...document.querySelectorAll(`${sel} tr.hof-acc-subrow[data-group-row="${id}"]`)].filter(row => !row.hidden).length, focus: document.activeElement?.matches?.(`[data-group-toggle="${id}"]`) ? "düğme" : document.activeElement?.tagName || "yok" }), [ACC, GA]);
  // Önce Space (açar), sonra Space (kapatır), sonra Enter (açar) — her adımda odak düğmede.
  await page.keyboard.press("Space");
  await pause(700);
  let t = await toggle();
  ok(t.display === "groups" && t.expanded === "true" && t.subShown === 2 && t.focus === "düğme", `Space: görünüm ${t.display}, açık ${t.expanded}, görünen alt grup ${t.subShown}, odak ${t.focus}`);
  if (t.focus !== "düğme") await page.focus(`${ACC} [data-group-toggle="${GA}"]`).catch(() => null);
  await page.keyboard.press("Space");
  await pause(700);
  t = await toggle();
  ok(t.display === "groups" && t.expanded === "false" && t.subShown === 0 && t.focus === "düğme", `ikinci Space: görünüm ${t.display}, açık ${t.expanded}, görünen alt grup ${t.subShown}, odak ${t.focus}`);
  if (t.focus !== "düğme") await page.focus(`${ACC} [data-group-toggle="${GA}"]`).catch(() => null);
  await page.keyboard.press("Enter");
  await pause(700);
  t = await toggle();
  ok(t.display === "groups" && t.expanded === "true" && t.subShown === 2 && t.focus === "düğme", `Enter: görünüm ${t.display} (Liste'ye geçmedi), açık ${t.expanded}, görünen alt grup ${t.subShown}, odak ${t.focus}`);
  await shot("e-grup-enter");
  if (t.display !== "groups") {
    await page.click(`${ACC} [data-display="groups"]`);
    await page.waitForSelector(`${ACC} [data-group-toggle="${GA}"]`);
    if ((await page.getAttribute(`${ACC} [data-group-toggle="${GA}"]`, "aria-expanded")) !== "true") await page.click(`${ACC} [data-group-toggle="${GA}"]`);
    await pause(500);
  }
  // Alt grup satırında Enter bugünkü gibi Liste'ye geçer.
  await page.focus(`${ACC} tr.hof-acc-subrow[data-subgroup-row="${GA1}"]`);
  await page.keyboard.press("Enter");
  await page.waitForFunction(sel => document.querySelectorAll(`${sel} tr[data-account]`).length === 1, ACC).catch(() => null);
  const listed = await page.$$eval(`${ACC} tr[data-account]`, rows => rows.map(row => row.dataset.account));
  ok(listed.length === 1 && listed[0] === AHMET, `alt grup satırında Enter → Liste (1. Sınıf): ${listed.length} cari`);
  // Grup Özeti stili (aynı satırlar).
  await page.click(`${ACC} [data-display="groups"]`);
  await page.waitForSelector(`${ACC} table[data-groups]`);
  await page.selectOption(`${ACC} select[data-period]`, "range");
  await pause(600);
  for (const [vw, vh] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await pause(400);
    const styles = await controlStyles(page, [`${ACC} .hof-acc-filters`, `${ACC} .hof-acc-period`]);
    ok(styles.rows.filter(row => row.where.endsWith(".hof-acc-period")).length === 3 && styles.diffs.length === 0, `${vw} px Grup Özeti: ${styles.rows.length} denetim, farklı ${styles.diffs.length}${styles.diffs.length ? ` — ${JSON.stringify(styles.diffs).slice(0, 400)}` : ""}`);
    await page.$eval(`${ACC} .hof-acc-period`, node => node.scrollIntoView({ block: "center" }));
    await shot(`stil-grup-${vw}`);
  }
  ok(errors.length === 0, `sayfa hatası yok (${errors.length}${errors.length ? `: ${errors.slice(0, 2).join(" | ")}` : ""})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen hata: ${String(error.stack || error).split("\n").slice(0, 3).join(" | ")}`);
  await shot("hata");
} finally {
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  rmSync(root, { recursive: true, force: true });
}
console.log(`\n${passed} geçti, ${failed} kaldı`);
process.exit(failed ? 1 : 0);
