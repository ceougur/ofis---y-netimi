// ANA OTURUM — S-KS413-1 = A (KS41-3 geri alındı) EKRAN YÜRÜYÜŞÜ (22.12.2026; anayasa "kalite çıtası": bir özellik bitince kullanıcı gözüyle ekran açılır).
// Kurulum programın API'siyle; bakış ve İKİ İŞLEM EKRANDAN: cari kartından '+ Taksit Planı' ile 700'lük Mevcut Borç kartı; bağsız tahsilatın satırdan silinmesi.
// Kullanım: ROOT=<kod kökü> OUT=<klasör> TZ=Europe/Istanbul node yuruyus-ks413.mjs   — aynı betik yeni kod (ks3), yayındaki v2.5.2 ve bugünkü aday (fd221fd96 / 544a68ffb) ile koşulur.
// ÖNCEDEN YAZILAN BEKLENEN (kararın kendi örneği: F 900 = 3 × 300, vadeler 01.02 / 01.03 / 01.04.2027; 10.12 kart seçilmeden 300; D 1.000 (11.12); 10.01.2027 F'nin tamamı iade):
//   YENİ KOD ve v2.5.2 satır satır AYNI (sürüm numarası dışında).
//   A carisi 12.01.2027: Bakiye 700 Borçlu, Gecikmiş 700; F'nin kartı Toplam 0 / Ödenen 0 / Kalan 0; '+ Taksit Planı' formu tutarı 700,00 dolu gelir ve KABUL edilir (2 taksit, 01.03.2027).
//   B carisi 15.01.2027: bağsız 300 ekrandan silinince Bakiye 1.000, Gecikmiş 1.000; F'nin kartı 0 / 0 / 0. 05.04.2027'de Taksitler 'Gecikmiş' sekmesinde B'nin kartı YOK.
//   BUGÜNKÜ ADAY (KS41-3 = A) aynı yerlerde AYRIŞIR: kart 300 / 300 / 0, form 700'ü REDDEDER (400,00 der), silince Gecikmiş 700 ve kart Kalan 300, 05.04'te kart 'Gecikmiş'te.
import fs, { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const ROOT = process.env.ROOT;
const OUT = process.env.OUT;
fs.mkdirSync(OUT, { recursive: true });
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { chromium } = await import(pathToFileURL(path.join(ROOT, "node_modules/playwright/index.mjs")).href);
const { createApp } = await imp("server/app.mjs");
const { createClient, installPageClock, moveClock } = await imp("test/helpers.mjs");
const { escClose } = await imp("test/e2e/esc-kapat.mjs");
const PASS = "Prova-Admin-2026!";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const saat = gun => `${gun}T10:00:00+03:00`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
const must = async (label, p) => { const r = await p; if (r.status !== 200) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return unwrap(r); };
const note = (...a) => console.log(...a);
const root = mkdtempSync(path.join(tmpdir(), "yuruyus-ks413-"));
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: saat("2026-12-01"), env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
const { port } = await app.listen(0, "127.0.0.1");
const BASE = `http://127.0.0.1:${port}`;
const api = createClient(BASE);
const browser = await chromium.launch();
let page = null; let n = 0; let yarida = 0;
const shot = async name => { n += 1; await page.screenshot({ path: path.join(OUT, `${String(n).padStart(2, "0")}-${name}.png`) }).catch(() => null); };
const closeAll = async () => { for (let i = 0; i < 8 && (await page.$(MODAL)); i += 1) { await escClose(page); await page.waitForTimeout(250); } };
const oneLine = s => String(s || "").replace(/\s+/g, " ").trim();
const step = async (title, fn) => { note(`\n■ ${title}`); try { await fn(); } catch (e) { yarida += 1; note(`  ✗ ADIM YARIDA: ${oneLine(String(e?.message || e).split("\n")[0])}`); await shot("hata"); await closeAll().catch(() => null); } };
const W = p => `/api/workspace/${p}`;
const git = gun => app.config.now.set(saat(gun));
try {
  await api.login("admin", PASS);
  await must("banka", api.post("/api/workspace/bank/setup/dismiss", {}));
  const kur = async ad => {
    git("2026-12-01");
    const C = (await must("cari", api.post(W("accounts"), { name: ad, type: "customer", registeredOn: "2026-12-01" }))).id;
    const F = (await must("F", api.post(W("invoices"), { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } } }))).id;
    git("2026-12-10");
    await must("300", api.post(W(`accounts/${C}/entries`), { kind: "in", amount: "300", method: "cash", date: "2026-12-10", note: "bağsız tahsilat", cashForce: true }));
    git("2026-12-11");
    await must("D", api.post(W(`accounts/${C}/entries`), { kind: "debt", amount: "1000", date: "2026-12-11", note: "D borcu" }));
    git("2027-01-10");
    const kalem = (await must("F oku", api.get(W(`invoices/${F}`)))).lines[0].id;
    const R = (await must("iade", api.post(W("invoices"), { kind: "sale_return", accountId: C, issueDate: "2027-01-10", originalId: F, lines: [{ originLineId: kalem, name: "Mal", qty: 1, unitPrice: 900, discountRate: 0, vatRate: 0 }], payment: { rest: "open" } }))).id;
    const kart = (await must("cari oku", api.get(W(`accounts/${C}`)))).plans[0].id;
    return { ad, C, F, R, kart };
  };
  const A = await kur("Yürüyüş İade Edilen Taksitli");
  const B = await kur("Yürüyüş Silinen Tahsilat");
  git("2027-01-12");

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
  page = await context.newPage();
  await installPageClock(page, app.config.now);
  const errors = [];
  page.on("pageerror", e => errors.push(`pageerror ${e.message}`));
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => Boolean(window.HOF?.plans?.open && window.HOF?.accounts?.open && window.HOF?.dues), null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await closeAll();

  const cariAc = async id => { await page.evaluate(x => window.HOF.accounts.open(x), id); await page.waitForSelector(`${MODAL} [data-acc-overdue]`, { timeout: 15000 }); await page.waitForTimeout(700); };
  const cariDok = async label => {
    const kpi = await page.$$eval(`${TOP} .hof-kpis > div`, ns => ns.map(x => x.textContent.replace(/\s+/g, " ").trim()));
    note(`  ${label} göstergeler: ${JSON.stringify(kpi)}`);
    const kartlar = await page.$$eval(`${TOP} .hof-plans-table tbody tr`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
    note(`  taksit kartları (${kartlar.length}):`); for (const k of kartlar) note(`     ${k}`);
    const fatura = await page.$$eval(`${TOP} [data-acc-invoices] tbody tr`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
    note(`  faturalar (${fatura.length}):`); for (const f of fatura) note(`     ${f}`);
    const defter = await page.$$eval(`${TOP} .hof-plans-entries tbody tr`, rs => rs.map(r => [...r.querySelectorAll("td")].slice(0, 5).map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
    note(`  hareketler (${defter.length}):`); for (const d of defter) note(`     ${d.slice(0, 200)}`);
  };
  const kartDok = async label => {
    const kpi = await page.$$eval(`${TOP} .hof-kpis > div`, ns => ns.map(x => x.textContent.replace(/\s+/g, " ").trim()));
    note(`  ${label} göstergeler: ${JSON.stringify(kpi)}`);
    const rows = await page.$$eval(`${TOP} tr[data-item]`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
    note(`  taksitler (${rows.length}):`); for (const r of rows) note(`     ${r}`);
    const gecmis = await page.$$eval(`${TOP} tr[data-entry]`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
    note(`  ödeme geçmişi (${gecmis.length}):`); for (const r of gecmis) note(`     ${r.slice(0, 200)}`);
  };
  await step("1 A carisi: cari kartı (iadeden sonra, 12.01.2027)", async () => { await cariAc(A.C); await cariDok("A"); await shot("A-cari-iadeden-sonra"); await closeAll(); });
  await step("2 A carisi: iade edilen faturanın taksit kartı", async () => { await page.evaluate(x => window.HOF.plans.open(x), A.kart); await page.waitForTimeout(1500); await kartDok("F'nin kartı"); await shot("A-taksit-karti"); await closeAll(); });
  await step("3 EKRANDAN: cari kartından '+ Taksit Planı' — carinin mevcut borcu (insan hızı)", async () => {
    await cariAc(A.C);
    await page.click(`${TOP} [data-act="newPlan"]`);
    await page.waitForSelector(`${TOP} form select[name="source"]`, { timeout: 10000 });
    await page.waitForTimeout(600);
    const kaynak = await page.$eval(`${TOP} select[name="source"]`, s => s.selectedOptions[0]?.textContent.trim());
    const dolu = await page.$eval(`${TOP} input[name="total"]`, i => i.value);
    const yardim = await page.$eval(`${TOP} select[name="source"]`, s => s.closest(".hof-field").querySelector("small")?.textContent.trim());
    note(`  formda: Borcun Kaynağı “${kaynak}” · Toplam Tutar “${dolu}” · ipucu “${oneLine(yardim)}”`);
    await page.click(`${TOP} input[name="count"]`); for (const ch of "2") await page.keyboard.type(ch, { delay: 70 });
    await page.fill(`${TOP} input[name="firstDue"]`, "2027-03-01");
    await shot("A-taksit-plani-formu");
    await page.click(`${TOP} form button[type="submit"]`);
    await page.waitForTimeout(1800);
    const acik = await page.$(`${TOP} form select[name="source"]`);
    if (acik) { const hata = await page.$$eval(`${TOP} .hof-form-error, ${TOP} [role="alert"]`, ns => ns.map(x => x.textContent.replace(/\s+/g, " ").trim()).filter(Boolean)); note(`  FORM AÇIK KALDI — ileti: ${JSON.stringify(hata)}`); await shot("A-taksit-plani-ret"); }
    else { note("  form kapandı, kart açıldı"); await kartDok("yeni kart"); await shot("A-yeni-kart"); }
    await closeAll();
  });
  await step("4 A carisi: cari kartı (yeni karttan sonra)", async () => { await cariAc(A.C); await cariDok("A"); await shot("A-cari-yeni-karttan-sonra"); await closeAll(); });
  await step("5 B carisi: EKRANDAN bağsız tahsilat silinir (15.01.2027)", async () => {
    await moveClock(app.config.now, page, saat("2027-01-15"));
    await cariAc(B.C); await cariDok("B önce"); await shot("B-cari-once");
    const satir = page.locator(`${TOP} .hof-plans-entries tbody tr`, { hasText: "bağsız tahsilat" }).first();
    await satir.locator("[data-delete-entry]").click();
    await page.waitForTimeout(500);
    note(`  onay penceresi: ${oneLine(await page.textContent(TOP)).slice(0, 260)}`); await shot("B-sil-onay");
    await page.locator(`${TOP} button`, { hasText: /^Sil$/ }).first().click();
    await page.waitForTimeout(1500);
    await cariDok("B sonra"); await shot("B-cari-sonra"); await closeAll();
  });
  await step("6 B carisi: iade edilen faturanın taksit kartı (tahsilat silindikten sonra)", async () => { await page.evaluate(x => window.HOF.plans.open(x), B.kart); await page.waitForTimeout(1500); await kartDok("F'nin kartı"); await shot("B-taksit-karti"); await closeAll(); });
  await step("7 Taksitler listesi (05.04.2027) — her sekme", async () => {
    await moveClock(app.config.now, page, saat("2027-04-05"));
    await page.evaluate(() => window.HOF.plans.open());
    await page.waitForSelector(`${TOP} [data-status]`, { timeout: 15000 });
    const tabs = await page.$$eval(`${TOP} [data-status]`, ns => ns.map(x => [x.getAttribute("data-status"), x.textContent.replace(/\s+/g, " ").trim()]));
    note("  sekmeler:", JSON.stringify(tabs));
    for (const [id, label] of tabs) {
      await page.click(`${TOP} [data-status="${id}"]`); await page.waitForTimeout(700);
      const rows = await page.$$eval(`${TOP} tr[data-plan]`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
      note(`  [${label}] ${rows.length} kart`); for (const r of rows) note(`     ${r}`);
      await shot(`taksitler-${id}`);
    }
    await closeAll();
  });
  await step("8 Vade Takip (Raporlar; 05.04.2027)", async () => {
    await page.evaluate(() => window.HOF.overview.openReports("vade")); await page.waitForTimeout(2000);
    const rows = await page.$$eval(`${TOP} table tbody tr`, rs => rs.map(r => [...r.querySelectorAll("td")].map(td => td.textContent.replace(/\s+/g, " ").trim()).join(" | ")));
    for (const r of rows) note(`     ${r.slice(0, 240)}`);
    note(`  satır: ${rows.length}`); await shot("vade-takip"); await closeAll();
  });
  note(`\nsayfa hatası: ${errors.length ? errors.slice(0, 5).join(" | ") : "yok"}`);
  note(`YÜRÜYÜŞ ÖZET: yarıda kalan adım ${yarida}`);
  await context.close();
} catch (e) { console.error("HATA:", e); process.exitCode = 1; } finally { await browser.close(); await app.close(); fs.rmSync(root, { recursive: true, force: true }); }
