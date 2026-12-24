// 2.5.0 Ç5-B tur 2a EKRANDAN (dar kontrol DK-C5B Y-1, O-2, O-3; docs/erp/C5B-TYK-TASARIM.md §10): stoktan veresiye satış → taksitlendir → taksit kartı; Taksitler listesi
// sekmeleri; cari kartı Gecikmiş Borç; zil; karttan taksit tahsilatı (gerçek tıklama, insan hızında yazım — ders 12) sonrası kartın gösterdiği = yeniden açıldığında gösterdiği
// (O-2); taksitsiz kartın kalanı zilde ve gecikmişte (O-3). Kurulum programın kendi API'siyle (stok hareketi + taksitlendir yolu); bakış ve tahsilat EKRANDAN.
// Beklenen (ELLE — v2.4.9'un gerçek kodu ve karar metinleri; programdan bağımsız):
//   • satış 1.000 (−20), 2 taksit (−10, +20), kartın Kayıt Tarihi carinin Kayıt Tarihi (−400) → kart Gecikti, taksitler 500 / 500; "Geciken" sekmesinde; cari kartı Gecikmiş
//     Borç 500 (1 kalem); zilde "1. taksit" (önceden kart 'Bitti' / 0 / 0, Gecikmiş Borç 1.000, zilde "Tahsil Edilecek Borç 1.000");
//   • karttan Taksit Tahsilatı 200 (bugün) → 1. taksit 300 kalır: kart penceresi 300 / 500 gösterir, pencere kapatılıp yeniden açılınca da 300 / 500; veri tabanında 200;
//   • taksitsiz Yeni Borç kartı 1.000 (−20) → zilde "Taksitlendirilmemiş Kalan" 1.000 gecikmiş; cari kartı Gecikmiş Borç 1.000.
// Sahte saat (ders 13); lisans servisi ölü adres (ders 30); pencere seçicisi ders 39. Çalıştırma: npm run test:senaryo-tyk-tur2a-250 — çıkış "N geçti, M kaldı".
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { createApp } from "../../server/app.mjs";
import { createClient, installPageClock } from "../helpers.mjs";
import { escClose } from "./esc-kapat.mjs";
import { readBell } from "./zil-oku.mjs";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-tyk-tur2a-250");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const TODAY = "2026-10-20";
const NOW = `${TODAY}T12:00:00+03:00`;
const day = offset => {
  const at = new Date(`${TODAY}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + offset);
  return at.toISOString().slice(0, 10);
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;

let passed = 0;
let failed = 0;
const ok = (cond, what) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return unwrap(res);
};

const root = mkdtempSync(path.join(tmpdir(), "destekofis-tyk-tur2a-250-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "a1b2c3d4e5f60718293a4b5c6d7e8f51" } });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const api = createClient(BASE);
const browser = await chromium.launch();
const errors = [];
let page = null;
const shot = name => page?.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => null);
const closeAll = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await escClose(page);
    await page.waitForTimeout(250);
  }
};
const step = async (title, fn) => {
  console.log(`\n■ ${title}`);
  try {
    await fn();
  } catch (error) {
    ok(false, `adım yarıda kaldı: ${String(error?.message || error).split("\n")[0]}`);
    await shot(`hata-${title.slice(0, 2)}`);
    await closeAll().catch(() => null);
  }
};
const planRows = () => page.$$eval(`${TOP} tr[data-item]`, rows => rows.map(row => [...row.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim())));
const openCard = async planId => {
  await page.evaluate(id => window.HOF.plans.open(id), planId);
  await page.waitForSelector(`${TOP} tr[data-item]`, { timeout: 15000 });
  await page.waitForTimeout(400);
};
// Zil (Ç5-B kapanış düzeltme turu, CI #1071 'zilde: []'): panel sayfanın BELLEKTEKİ takviminden kurulur; sayfa takvimi sunucudaki değişiklikten ≥ 0,8 sn sonra, en sık 4 sn'de
// bir yeniler. Eski yardımcı paneli hemen açıp 300 ms sonra okuyordu — API ile yazımdan hemen sonra (E7, E11, E12) sayfa henüz yenilenmemişse yeni kalem panelde yoktu
// (sunucunun yanıtında VARDI; zorla: test/e2e/zil-yaris-zorla.mjs). Yeni yardımcı sayfanın takvimi sunucunun güncel sürümüne yetişene kadar bekler (test/e2e/zil-oku.mjs).
const bell = () => readBell(page, api);

try {
  console.log("\n■ Kurulum (programın API'si): ürün + alım; stoktan veresiye satış + taksitlendir; taksitsiz Yeni Borç kartı");
  await api.login("admin", PASS);
  await must("banka kurulumu", api.post("/api/workspace/bank/setup/dismiss", {}));
  const goods = await must("ürün", api.post("/api/workspace/stock", { name: "Ekran Ürün", code: "EKR-T2A", unit: "Adet", unitPrice: "10", salePrice: "100" }));
  await must("alım", api.post(`/api/workspace/stock/${goods.id}/moves`, { kind: "in", qty: "100", unitPrice: "10", pay: "none", date: day(-100) }));
  const a = await must("cari A", api.post("/api/workspace/accounts", { name: "Ekran Stok Müşteri", type: "customer", registeredOn: day(-400), phone: "0500 253 10 01" }));
  await must("satış + taksitlendir", api.post(`/api/workspace/stock/${goods.id}/moves`, { kind: "out", qty: "10", unitPrice: "100", pay: "account", method: "cash", accountId: a.id, date: day(-20), installments: { count: 2, firstDue: day(-10) } }));
  const planA = (await must("cari A kartı", api.get(`/api/workspace/accounts/${a.id}`))).plans[0].id;
  const b = await must("cari B", api.post("/api/workspace/accounts", { name: "Ekran Taksitsiz Müşteri", type: "customer", registeredOn: day(-400), phone: "0500 253 10 02" }));
  const planB = (await must("taksitsiz kart", api.post("/api/workspace/plans", { name: b.name, registeredOn: day(-20), total: "1000", accountId: b.id }))).id;
  ok(app.store.get("SELECT registered_on AS r FROM plans WHERE id = ?", planA)?.r === day(-400), "stoktan açılan kartın Kayıt Tarihi carinin Kayıt Tarihi (borçtan önce — Y-1 koşulu)");

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
  page.on("console", message => {
    if (message.type() === "error" && !/api\/auth\/me|Failed to load resource/.test(`${message.location().url} ${message.text()}`)) errors.push(`${message.text()} @ ${message.location().url}`);
  });
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open && window.HOF?.accounts?.open && window.HOF?.dues), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await closeAll();

  await step("E1 Taksitler: stoktan açılan kart 'Geciken' sekmesinde (Y-1; önceden 'Biten')", async () => {
    await page.evaluate(() => window.HOF.plans.open());
    await page.waitForSelector(`${TOP} [data-status="overdue"]`, { timeout: 15000 });
    await page.click(`${TOP} [data-status="overdue"]`);
    await page.waitForTimeout(800);
    const late = await page.$$eval(`${TOP} tr[data-plan]`, rows => rows.map(row => row.getAttribute("data-plan")));
    ok(late.includes(planA), `Geciken sekmesinde stok kartı (${late.length} kart)`);
    await page.click(`${TOP} [data-status="done"]`);
    await page.waitForTimeout(800);
    const done = await page.$$eval(`${TOP} tr[data-plan]`, rows => rows.map(row => row.getAttribute("data-plan")));
    ok(!done.includes(planA), "Biten sekmesinde değil");
    await shot("e1-taksitler-geciken");
    await closeAll();
  });

  await step("E2 Kart penceresi: taksitler 500 / 500, 1. taksit Gecikti (Y-1)", async () => {
    await openCard(planA);
    const rows = await planRows();
    ok(rows.length === 2, `iki taksit satırı (${rows.length})`);
    ok(rows[0]?.[4]?.includes("500,00") && rows[1]?.[4]?.includes("500,00"), `kalanlar 500 / 500: ${JSON.stringify(rows.map(r => r[4]))}`);
    ok(rows[0]?.[5]?.includes("Gecikti"), `1. taksit Gecikti: “${rows[0]?.[5]}”`);
    await shot("e2-kart");
  });

  await step("E3 Karttan Taksit Tahsilatı 200 (gerçek tıklama, insan hızı) → kart 300 / 500; kapatılıp yeniden açılınca aynı (O-2); veri tabanında 200", async () => {
    await page.click(`${TOP} [data-act="pay"]`);
    await page.waitForSelector(`${TOP} input[name="amount"]`, { timeout: 10000 });
    await page.click(`${TOP} input[name="amount"]`);
    await page.keyboard.press("Control+A");
    for (const ch of "200") await page.keyboard.type(ch, { delay: 60 });
    await page.keyboard.press("Tab");
    await page.click(`${TOP} button[type="submit"]`);
    await page.waitForSelector(`${TOP} input[name="amount"]`, { state: "detached", timeout: 10000 }).catch(() => null);
    await page.waitForTimeout(900);
    const after = await planRows();
    ok(after[0]?.[4]?.includes("300,00") && after[1]?.[4]?.includes("500,00"), `tahsilattan hemen sonra kart: ${JSON.stringify(after.map(r => r[4]))}`);
    const entry = app.store.get("SELECT amount, date FROM plan_entries WHERE plan_id = ? AND kind = 'in'", planA);
    ok(Number(entry?.amount) === 200 && entry?.date === TODAY, `veri tabanı: tahsilat ${JSON.stringify(entry)}`);
    await shot("e3-tahsilat-sonrasi");
    await closeAll();
    await openCard(planA);
    const again = await planRows();
    ok(JSON.stringify(again.map(r => [r[4], r[5]])) === JSON.stringify(after.map(r => [r[4], r[5]])), `yeniden açılınca aynı: ${JSON.stringify(again.map(r => [r[4], r[5]]))}`);
    await closeAll();
  });

  await step("E4 Cari kartı Gecikmiş Borç (Y-1: 300 — 1. taksitin kalanı; önceden satışın tamamı)", async () => {
    await page.evaluate(id => window.HOF.accounts.open(id), a.id);
    await page.waitForSelector(`${MODAL} [data-acc-overdue]`, { timeout: 15000 });
    const kpi = await page.$eval(`${MODAL} [data-acc-overdue]`, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(/300,00/.test(kpi) && kpi.includes("1 kalem"), `ekranda: “${kpi}”`);
    await shot("e4-cari-karti");
    await closeAll();
  });

  await step("E5 Zil: stok kartının 1. taksiti; taksitsiz kartın 'Taksitlendirilmemiş Kalan' 1.000 (O-3)", async () => {
    const items = await bell();
    const mineA = items.filter(text => text.includes("Ekran Stok Müşteri"));
    const mineB = items.filter(text => text.includes("Ekran Taksitsiz Müşteri"));
    ok(mineA.some(text => text.includes("1. taksit") && text.includes("300,00")), `zilde stok kartı: ${JSON.stringify(mineA)}`);
    ok(mineB.some(text => text.includes("Taksitlendirilmemiş Kalan") && text.includes("1.000,00")), `zilde taksitsiz kart: ${JSON.stringify(mineB)}`);
    const card = await must("cari B kartı", api.get(`/api/workspace/accounts/${b.id}`));
    ok(card.totals.overdueDebt === 1000, `cari B Gecikmiş Borç 1.000 (${card.totals.overdueDebt})`);
    const vade = await must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=late"));
    const sumB = vade.rows.filter(r => r.party === b.name).reduce((s, r) => s + r.amount, 0);
    ok(sumB === 1000, `Vade Takip (gecikmiş) taksitsiz kart 1.000 (${sumB})`);
    await shot("e5-zil");
  });

  // Ç5-B tur 2b-1 (DK-C5BT2A G-2, ORTA-2). ELLE (v2.4.9'un gerçek kodu; S91 / S93 / S96): taksitsiz 'Carinin Mevcut Borcunu Taksitlendir' kartı (Borç Yaz 1.000 −20) açılır
  // açılmaz Aktif ('Aktif' sekmesinde, 'Biten'de değil); "+ Taksit" ile 500 (−10) + 500 (+20) girilince kart Gecikti, taksitler 500 / 500, cari kartı Gecikmiş Borç 500 (1 kalem).
  // Tedarikçiye stoktan Alış İadesi 300 (−20) → Vade Takip ve zilde "Tahsil Edilecek Borç 300" (gecikmiş).
  await step("E6 Taksitsiz Mevcut Borç kartı 'Aktif' sekmesinde → + Taksit ile iki taksit (gerçek tıklama, insan hızı) → kart Gecikti 500 / 500; Gecikmiş Borç 500 (G-2)", async () => {
    const c = await must("cari C", api.post("/api/workspace/accounts", { name: "Ekran Mevcut Borç Müşteri", type: "customer", registeredOn: day(-400), phone: "0500 253 10 03" }));
    await must("Borç Yaz", api.post(`/api/workspace/accounts/${c.id}/entries`, { kind: "debt", amount: "1000", date: day(-20), method: "cash", cashForce: true }));
    const planC = (await must("taksitsiz Mevcut Borç kartı", api.post("/api/workspace/plans", { name: c.name, registeredOn: day(-20), total: "1000", accountId: c.id, coversBalance: true }))).id;
    await page.evaluate(() => window.HOF.plans.open());
    await page.waitForSelector(`${TOP} [data-status="active"]`, { timeout: 15000 });
    await page.click(`${TOP} [data-status="active"]`);
    await page.waitForTimeout(800);
    const active = await page.$$eval(`${TOP} tr[data-plan]`, rows => rows.map(row => row.getAttribute("data-plan")));
    ok(active.includes(planC), `Aktif sekmesinde taksitsiz Mevcut Borç kartı (${active.length} kart)`);
    await page.click(`${TOP} [data-status="done"]`);
    await page.waitForTimeout(800);
    const done = await page.$$eval(`${TOP} tr[data-plan]`, rows => rows.map(row => row.getAttribute("data-plan")));
    ok(!done.includes(planC), "Biten sekmesinde değil (önceden açılır açılmaz 'Bitti')");
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), planC);
    await page.waitForSelector(`${TOP} [data-act="addItem"]`, { timeout: 15000 });
    await shot("e6-taksitsiz-kart");
    for (const [due, amount] of [[day(-10), "500"], [day(20), "500"]]) {
      await page.click(`${TOP} [data-act="addItem"]`);
      await page.waitForSelector(`${TOP} input[name="dueDate"]`, { timeout: 10000 });
      await page.fill(`${TOP} input[name="dueDate"]`, due);
      await page.click(`${TOP} input[name="amount"]`);
      await page.keyboard.press("Control+A");
      for (const ch of amount) await page.keyboard.type(ch, { delay: 60 });
      await page.keyboard.press("Tab");
      await page.click(`${TOP} button[type="submit"]`);
      await page.waitForSelector(`${TOP} input[name="dueDate"]`, { state: "detached", timeout: 10000 }).catch(() => null);
      await page.waitForTimeout(800);
    }
    const rows = await planRows();
    ok(rows.length === 2 && rows[0]?.[4]?.includes("500,00") && rows[1]?.[4]?.includes("500,00"), `taksitler 500 / 500: ${JSON.stringify(rows.map(r => r[4]))}`);
    ok(rows[0]?.[5]?.includes("Gecikti"), `1. taksit Gecikti: “${rows[0]?.[5]}”`);
    const items = app.store.all("SELECT due_date AS d, amount FROM plan_items WHERE plan_id = ? ORDER BY due_date", planC);
    ok(JSON.stringify(items.map(i => [i.d, Number(i.amount)])) === JSON.stringify([[day(-10), 500], [day(20), 500]]), `veri tabanı: ${JSON.stringify(items)}`);
    await shot("e6-taksit-girildi");
    await closeAll();
    await page.evaluate(id => window.HOF.accounts.open(id), c.id);
    await page.waitForSelector(`${MODAL} [data-acc-overdue]`, { timeout: 15000 });
    const kpi = await page.$eval(`${MODAL} [data-acc-overdue]`, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(/500,00/.test(kpi) && kpi.includes("1 kalem"), `cari kartı Gecikmiş Borç: “${kpi}”`);
    await closeAll();
  });

  await step("E7 Tedarikçiye stoktan Alış İadesi 300 → Vade Takip ve zilde 'Tahsil Edilecek Borç 300' (ORTA-2)", async () => {
    const d = await must("tedarikçi", api.post("/api/workspace/accounts", { name: "Ekran İade Tedarikçi", type: "supplier", registeredOn: day(-400), phone: "0500 253 10 04" }));
    await must("alış iadesi", api.post(`/api/workspace/stock/${goods.id}/moves`, { kind: "out", reason: "preturn", qty: "3", unitPrice: "100", pay: "account", method: "cash", accountId: d.id, date: day(-20) }));
    const card = await must("tedarikçi kartı", api.get(`/api/workspace/accounts/${d.id}`));
    ok(card.totals.overdueDebt === 300, `Gecikmiş Borç 300 (${card.totals.overdueDebt})`);
    await page.evaluate(() => window.HOF.overview.openReports("vade"));
    await page.waitForSelector(`${TOP} [data-q]`, { timeout: 15000 });
    await page.click(`${TOP} [data-q]`);
    for (const ch of "İade Tedarikçi") await page.keyboard.type(ch, { delay: 40 });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    const lines = await page.$$eval(`${TOP} tr`, rows => rows.map(row => row.textContent.replace(/\s+/g, " ").trim()).filter(text => text.includes("Ekran İade Tedarikçi")));
    ok(lines.some(text => text.includes("Tahsil Edilecek Borç") && text.includes("300,00")), `Vade Takip: ${JSON.stringify(lines)}`);
    await shot("e7-vade-takip");
    await closeAll();
    const bellItems = (await bell()).filter(text => text.includes("Ekran İade Tedarikçi"));
    ok(bellItems.some(text => text.includes("Tahsil Edilecek Borç") && text.includes("300,00")), `zilde: ${JSON.stringify(bellItems)}`);
  });

  // Ç5-B tur 2b-2. ELLE (karar metinleri AYNEN; programdan bağımsız):
  //   E8 (ekran yürüyüşü 1 Y2 — BAŞ MİMAR KARARI 11.11 05:48): E5'in taksitsiz kartı (1.000, Kayıt −20) zilde gecikmiş → Taksitler'in Geciken sekmesinde, kart penceresinin
  //      Geciken kutusu ₺1.000,00 ve "0 taksit · taksitlendirilmemiş kalan ₺1.000,00", liste göstergesi taksitlendirilmemiş kalanı ayrı söyler.
  //   E9 (S110 = A): Borç Yaz 500 (−30) + stoktan satış 1.000 (−20) + 2 taksit (−10, +20) → kart satışı taşır: 500 / 500, 1. taksit Gecikti; Borç 500 ayrı; cari kartı Gecikmiş
  //      Borç 1.000 (2 kalem); Vade Takip gecikmiş 1.000; zilde "1. taksit 500" + "Tahsil Edilecek Borç 500" (önceden kart Bitti, gecikmiş 1.500).
  //   E10 (S118 = B): carinin başka karttan 100 avansı (ödenmiş 1.000'lik karta 1.100) varken 1.000'lik karta 300 tahsil edilmiş → "+ Tahsilat" formu kartın KENDİ kalanını
  //      önerir (700,00) ve tek satır "Carinin avansı bu kartın 100,00 TL'sini kapatıyor."; taksit satırı 'avans düşülmüş' kalan 600 gösterir.
  //   E11 (S96 = A): tedarikçiye verilen çek 700 (−10; karşılığı yok) → Vade Takip ve zilde "Verilen Avans (Karşılığı Girilmedi) 700" (2.5.5 S-PG-6) (ödeme gününde; gecikmiş) = cari kartı Gecikmiş Borç 700.
  await step("E8 Taksitsiz kart Gecikti: Geciken sekmesi, kart penceresinin Geciken kutusu, liste göstergesi (Y2)", async () => {
    await page.evaluate(() => window.HOF.plans.open());
    await page.waitForSelector(`${TOP} [data-status="overdue"]`, { timeout: 15000 });
    await page.click(`${TOP} [data-status="overdue"]`);
    await page.waitForTimeout(800);
    const late = await page.$$eval(`${TOP} tr[data-plan]`, rows => rows.map(row => row.getAttribute("data-plan")));
    ok(late.includes(planB), `Geciken sekmesinde taksitsiz kart (${late.length} kart)`);
    const kpis = await page.$eval(`${TOP} [data-kpis]`, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
    ok(/taksitlendirilmemiş kalan/.test(kpis), `liste göstergesi taksitlendirilmemiş kalanı ayrı söyler: “${kpis}”`);
    await shot("e8-geciken-sekmesi");
    await closeAll();
    await page.evaluate(id => window.HOF.plans.open(id), planB);
    await page.waitForSelector(`${TOP} [data-plan-late]`, { timeout: 15000 });
    const box = await page.$eval(`${TOP} [data-plan-late]`, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(box.includes("1.000,00") && box.includes("0 taksit") && /taksitlendirilmemiş kalan ₺?1\.000,00/.test(box), `Geciken kutusu: “${box}”`);
    await shot("e8-kart-geciken-kutusu");
    await closeAll();
  });

  await step("E9 S110: stoktan taksitli satış + başka açık borç → kart kendi satışını taşır; Taksitler, cari kartı, Vade Takip, zil aynı sayı", async () => {
    const e = await must("cari E", api.post("/api/workspace/accounts", { name: "Ekran S110 Müşteri", type: "customer", registeredOn: day(-400), phone: "0500 253 10 05" }));
    await must("Borç Yaz 500", api.post(`/api/workspace/accounts/${e.id}/entries`, { kind: "debt", amount: "500", date: day(-30), method: "cash", cashForce: true }));
    await must("satış + taksitlendir", api.post(`/api/workspace/stock/${goods.id}/moves`, { kind: "out", qty: "10", unitPrice: "100", pay: "account", method: "cash", accountId: e.id, date: day(-20), installments: { count: 2, firstDue: day(-10) } }));
    const planE = (await must("cari E kartı", api.get(`/api/workspace/accounts/${e.id}`))).plans[0].id;
    await openCard(planE);
    const rows = await planRows();
    ok(rows.length === 2 && rows[0]?.[4]?.includes("500,00") && rows[1]?.[4]?.includes("500,00") && rows[0]?.[5]?.includes("Gecikti"), `kart 500 / 500, 1. taksit Gecikti: ${JSON.stringify(rows.map(r => [r[4], r[5]]))}`);
    await shot("e9-kart");
    await closeAll();
    await page.evaluate(id => window.HOF.accounts.open(id), e.id);
    await page.waitForSelector(`${MODAL} [data-acc-overdue]`, { timeout: 15000 });
    const kpi = await page.$eval(`${MODAL} [data-acc-overdue]`, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(/1\.000,00/.test(kpi) && kpi.includes("2 kalem"), `cari kartı Gecikmiş Borç: “${kpi}”`);
    await shot("e9-cari-karti");
    await closeAll();
    const vade = await must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=late"));
    const sumE = vade.rows.filter(r => r.party === e.name).reduce((s, r) => s + r.amount, 0);
    ok(sumE === 1000, `Vade Takip gecikmiş 1.000 (${sumE})`);
    const items = (await bell()).filter(text => text.includes("Ekran S110 Müşteri"));
    ok(items.some(text => text.includes("1. taksit") && text.includes("500,00")) && items.some(text => text.includes("Tahsil Edilecek Borç") && text.includes("500,00")), `zilde: ${JSON.stringify(items)}`);
  });

  await step("E10 S118: taksit tahsilatı formu kartın KENDİ kalanını önerir (700,00) + bilgi notu (gerçek tıklama)", async () => {
    const f = await must("cari F", api.post("/api/workspace/accounts", { name: "Ekran S118 Müşteri", type: "customer", registeredOn: day(-400), phone: "0500 253 10 06" }));
    const paid = await must("ödenmiş kart", api.post("/api/workspace/plans", { accountId: f.id, name: "S118 Ödenmiş Kart", total: "1000", mode: "auto", count: 1, firstDue: day(10), registeredOn: day(-30) }));
    await must("1.000", api.post(`/api/workspace/plans/${paid.id}/entries`, { kind: "in", amount: "1000", method: "cash", date: day(-20) }));
    await must("avans 100", api.post(`/api/workspace/plans/${paid.id}/entries`, { kind: "in", amount: "100", method: "cash", date: day(-19), overpay: true }));
    const open = await must("açık kart", api.post("/api/workspace/plans", { accountId: f.id, name: "S118 Açık Kart", total: "1000", mode: "auto", count: 1, firstDue: day(10), registeredOn: day(-15) }));
    await must("300", api.post(`/api/workspace/plans/${open.id}/entries`, { kind: "in", amount: "300", method: "cash", date: day(-10) }));
    await openCard(open.id);
    const rows = await planRows();
    ok(rows[0]?.[4]?.includes("600,00"), `taksit satırı avans düşülmüş kalan 600: ${JSON.stringify(rows.map(r => r[4]))}`);
    await page.click(`${TOP} [data-act="pay"]`);
    await page.waitForSelector(`${TOP} input[name="amount"]`, { timeout: 10000 });
    await page.waitForTimeout(400);
    const suggested = await page.inputValue(`${TOP} input[name="amount"]`);
    ok(suggested === "700,00", `önerilen tutar kartın kendi kalanı: ${suggested}`);
    const note = await page.$eval(`${TOP} [data-cover-note]`, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
    ok(note === "Carinin avansı bu kartın 100,00 TL'sini kapatıyor.", `bilgi notu: “${note}”`);
    await shot("e10-s118-form");
    await closeAll();
  });

  await step("E11 S96: tedarikçiye verilen çek (karşılığı yok) Vade Takip ve zilde 'Verilen Avans (Karşılığı Girilmedi) 700'", async () => {
    const g = await must("tedarikçi G", api.post("/api/workspace/accounts", { name: "Ekran Çek Tedarikçi", type: "supplier", registeredOn: day(-400), phone: "0500 253 10 07" }));
    await must("verilen çek", api.post("/api/workspace/cheques", { direction: "out", instrument: "cheque", amount: "700", issueDate: day(-10), dueDate: day(30), accountId: g.id, serialNo: "EKR-T2B2" }));
    const card = await must("tedarikçi kartı", api.get(`/api/workspace/accounts/${g.id}`));
    ok(card.totals.overdueDebt === 700, `Gecikmiş Borç 700 (${card.totals.overdueDebt})`);
    await page.evaluate(() => window.HOF.overview.openReports("vade"));
    await page.waitForSelector(`${TOP} [data-q]`, { timeout: 15000 });
    await page.click(`${TOP} [data-q]`);
    for (const ch of "Çek Tedarikçi") await page.keyboard.type(ch, { delay: 40 });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    const lines = await page.$$eval(`${TOP} tr`, rows => rows.map(row => row.textContent.replace(/\s+/g, " ").trim()).filter(text => text.includes("Ekran Çek Tedarikçi")));
    ok(lines.some(text => text.includes("Verilen Avans (Karşılığı Girilmedi)") && text.includes("700,00")), `Vade Takip: ${JSON.stringify(lines)}`);
    await shot("e11-vade-takip");
    await closeAll();
    const bellItems = (await bell()).filter(text => text.includes("Ekran Çek Tedarikçi"));
    ok(bellItems.some(text => text.includes("Verilen Avans (Karşılığı Girilmedi)") && text.includes("700,00")), `zilde: ${JSON.stringify(bellItems)}`);
  });

  //   E12 (S98 = A × S99 = A "fatura listesi, kart, Vade Takip, zil AYNI sayıyı gösterir"): müşteriye Ödeme 200 (−12) → satış faturası 100 (−11, vadesi aynı gün) → tahsilat 150
  //      (−10): tahsilat önce verilen avansı kapatır → fatura penceresinde 'Vadesi Geçti', açık 100,00; zilde fatura 100 + 'Tahsil Edilecek Borç' 50 (önceden fatura 'Ödendi').
  await step("E12 S98 × S99: verilen avanslı müşteride fatura durumu Vade Takip / zil ile aynı (fatura 100 açık, avans 50)", async () => {
    const h = await must("cari H", api.post("/api/workspace/accounts", { name: "Ekran Avans Fatura", type: "customer", registeredOn: day(-400), phone: "0500 253 10 08" }));
    await must("müşteriye Ödeme 200", api.post(`/api/workspace/accounts/${h.id}/entries`, { kind: "out", amount: "200", date: day(-12), method: "cash", cashForce: true }));
    const doc = await must("satış 100", api.post("/api/workspace/invoices", { scenario: "goods_sale", accountId: h.id, issueDate: day(-11), lines: [{ itemId: goods.id, qty: 1, unitPrice: 100, vatRate: 0 }], payment: { rest: "open", dueDate: day(-11) }, force: true }));
    await must("tahsilat 150", api.post(`/api/workspace/accounts/${h.id}/entries`, { kind: "in", amount: "150", date: day(-10), method: "cash" }));
    await page.evaluate(id => window.HOF.invoices.openDoc(id), doc.id);
    await page.waitForSelector(`${TOP} .hof-inv-pill`, { timeout: 15000 });
    await page.waitForTimeout(500);
    const pill = await page.$eval(`${TOP} .hof-inv-pill`, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
    ok(pill === "Vadesi Geçti", `fatura durumu: “${pill}”`);
    const open = (await must("fatura oku", api.get(`/api/workspace/invoices/${doc.id}`))).open;
    ok(open === 100, `fatura açığı 100 (${open})`);
    await shot("e12-fatura-durumu");
    await closeAll();
    const items = (await bell()).filter(text => text.includes("Ekran Avans Fatura"));
    ok(items.some(text => text.includes("Fatura") && text.includes("100,00")) && items.some(text => text.includes("Tahsil Edilecek Borç") && text.includes("50,00")), `zilde: ${JSON.stringify(items)}`);
  });

  // Ç5-B kapanış düzeltme turu. ELLE (KULLANICI KARARI 12.11 13:26 — S129 = A, AYNEN: "kart 900, bağsız tahsilat 500 → Tahsil Edilen 500 · Kalan 400 …; tahsilat formunun
  // sınırı / sorusu / önerilen tutarı S118 = B'deki gibi kartın KENDİ kalanından kalır"; kapanış dar kontrolü DÜŞÜK-4 — form kendi içinde çelişmesin):
  //   E13: kart 900 (3 × 300; vadeler −40, sonraki aylar), karta BAĞLANMADAN 500 tahsilat → kart penceresi göstergeleri Tahsil Edilen 500,00 · Kalan 400,00; satırlar Ödenen
  //        300,00 / 200,00 / (boş), Kalan 0,00 / 100,00 / 300,00; 1. satır 'Ödendi' ama ₺ düğmesi duruyor (kartın kendi hesabında açık). ₺ → form: önerilen 300,00, "Hangi
  //        Taksite" 1. taksit (kalan 300,00), açıklama "sıradaki 1. taksit … (carinin avansıyla kapalı görünüyor)" — "gecikti" DEMEZ; bilgi notu 500,00. Cari kartının taksit
  //        özeti 500,00 / 400,00 ve Taksitten Kalan 400,00.
  await step("E13 S129: kart penceresi Tahsil Edilen / Kalan / Ödenen tek kuyruktan; form kartın kendi kalanından ve satır durumuyla çelişmez (DÜŞÜK-4)", async () => {
    const k = await must("cari K", api.post("/api/workspace/accounts", { name: "Ekran S129 Müşteri", type: "customer", registeredOn: day(-400), phone: "0500 253 10 09" }));
    const card = await must("kart 900", api.post("/api/workspace/plans", { accountId: k.id, name: k.name, total: "900", mode: "auto", count: 3, firstDue: day(-40), registeredOn: day(-60) }));
    await must("bağsız tahsilat 500", api.post(`/api/workspace/accounts/${k.id}/entries`, { kind: "in", amount: "500", date: day(-5), method: "cash" }));
    await openCard(card.id);
    const kpi = await page.$eval(`${TOP} .hof-plans-kpis`, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(/900,00\s*Toplam Tutar/.test(kpi) && /500,00\s*Tahsil Edilen/.test(kpi) && /400,00\s*Kalan/.test(kpi), `kart penceresi göstergeleri: “${kpi}”`);
    const rows = await planRows();
    ok(JSON.stringify(rows.map(r => [r[3].replace(/[^\d,]/g, ""), r[4].replace(/[^\d,]/g, "")])) === JSON.stringify([["300,00", "0,00"], ["200,00", "100,00"], ["", "300,00"]]), `satırlar Ödenen / Kalan: ${JSON.stringify(rows.map(r => [r[3], r[4]]))}`);
    ok(rows[0]?.[5]?.includes("Ödendi"), `1. taksit satırı: “${rows[0]?.[5]}”`);
    const payButtons = await page.$$eval(`${TOP} tr[data-item]`, list => list.map(row => Boolean(row.querySelector("[data-pay-item]"))));
    ok(JSON.stringify(payButtons) === JSON.stringify([true, true, true]), `₺ düğmesi kartın kendi hesabında açık her taksitte: ${JSON.stringify(payButtons)}`);
    await shot("e13-s129-kart");
    await page.click(`${TOP} tr[data-item] [data-pay-item]`);
    await page.waitForSelector(`${TOP} input[name="amount"]`, { timeout: 10000 });
    await page.waitForSelector(`${TOP} select[name="itemId"]`, { timeout: 10000 });
    const suggested = await page.inputValue(`${TOP} input[name="amount"]`);
    ok(suggested === "300,00", `önerilen tutar seçilen taksitin kartın kendi kalanı: ${suggested}`);
    const chosen = await page.$eval(`${TOP} select[name="itemId"]`, node => node.selectedOptions[0]?.textContent.replace(/\s+/g, " ").trim() || "");
    ok(chosen.startsWith("1. taksit") && chosen.includes("kalan") && chosen.includes("300,00"), `Hangi Taksite: “${chosen}”`);
    const formText = await page.$eval(TOP, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(formText.includes("sıradaki 1. taksit") && formText.includes("carinin avansıyla kapalı görünüyor") && !/sıradaki 1\. taksit[^.]*gecikti/.test(formText), `açıklama satır durumuyla çelişmiyor: “${formText.slice(0, 260)}”`);
    const note = await page.$eval(`${TOP} [data-cover-note]`, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
    ok(note === "Carinin avansı bu kartın 500,00 TL'sini kapatıyor.", `bilgi notu: “${note}”`);
    await page.waitForTimeout(400);
    await shot("e13-s129-form");
    await closeAll();
    await page.evaluate(id => window.HOF.accounts.open(id), k.id);
    await page.waitForSelector(`${MODAL} tr[data-open-plan]`, { timeout: 15000 });
    const planCells = await page.$eval(`${MODAL} tr[data-open-plan]`, row => [...row.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()));
    ok(planCells[2]?.includes("900,00") && planCells[3]?.includes("500,00") && planCells[4]?.includes("400,00"), `cari kartının taksit özeti Toplam / Tahsil Edilen / Kalan: ${JSON.stringify(planCells.slice(2, 5))}`);
    const accKpi = await page.$eval(`${MODAL} .hof-plans-kpis`, node => node.textContent.replace(/\s+/g, " ").trim());
    ok(/400,00\s*Taksitten Kalan/.test(accKpi), `cari kartı Taksitten Kalan 400,00: “${accKpi}”`);
    ok(app.store.get("SELECT COUNT(*) AS n FROM plan_entries WHERE plan_id = ?", card.id).n === 0, "karta tahsilat yazılmadı (yalnız bakıldı)");
    await shot("e13-s129-cari");
    await closeAll();
  });
  await context.close();
} catch (error) {
  failed += 1;
  console.error("HATA:", error);
} finally {
  ok(!errors.length, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  await browser.close();
  await app.close();
  fs.rmSync(root, { recursive: true, force: true });
  console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı`);
  process.exit(failed ? 1 : 0);
}
