// ANA OTURUM KOPYASI (03.12.2026; kullanıcı isteği "genelde tarih yazarken rerend ediyor"): BKT-1 taramasının AYNISI + yazım ortasında ZORLA canlı yenileme.
// 2.5.2 BKT-1 madde 2 — KOMŞU TARAMASI (ders 10): istemcide `type="date"` geçen 12 dosyanın her ekranındaki tarih kutusuna GERÇEK KLAVYEYLE gün.ay.yıl yazılır.
// KULLANICI 30.11.2026 07:29 UTC (AYNEN): "TARİH PENCERESİNE TARİH GİRİŞİ YAPILAMIYOR SORUN VAR, YILI YAZARKEN BAŞA ATLIYOR. TAKVİMDEN SEÇME DOĞRU ÇALIŞIYOR."
// Her kutu için: kutunun gün bölümüne tıklanır, "15062026" insan hızında (tuş başı ~120 ms; ders 12) yazılır; sonra okunur —
//   (a) kutunun son değeri 2026-06-15 mi (yeniden çizilen kutu da aynı seçiciyle okunur), (b) odak hâlâ o kutuda mı (BODY'ye düşmedi),
//   (c) yazım sürerken sunucuya yılı 0 ile başlayan (0002 / 0020 / 0202) tarihli istek gitti mi, (d) yeni hata bildirimi çıktı mı.
// Bozuk sayılır: (a), (b) ya da (c)/(d). Tablo çıktısı raporun TARAMA tablosudur; açılamayan ekran "AÇILAMADI" yazılır (ders 4 — boş sayılmaz).
// Sahte saat 20.06.2026 (sunucu + sayfa; ders 13); lisans servisi yok (ders 30); tarayıcı dili tr-TR; veri programın API'sinden.
// Çalıştırma: node test/e2e/tarih-elle-tarama-252.mjs   (eski kod: DEPO=<eski kök> node <bu dosya>; SADECE=ad1,ad2 ile süzülür). Çıkış: bozuk > 0 ya da açılamayan > 0 → 1.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const { chromium } = createRequire(path.join(ROOT, "package.json"))("playwright");
const { createApp } = await import(pathToFileURL(path.join(ROOT, "server", "app.mjs")).href);
const { createClient, installPageClock } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const { controlStyles } = await import(pathToFileURL(path.join(ROOT, "test", "e2e", "stil-uyum.mjs")).href);

const PASS = "Prova-Admin-2026!";
const NOW = "2026-06-20T10:00:00+03:00";
const root = mkdtempSync(path.join(tmpdir(), "destekofis-tarih-tarama-"));
const shots = process.env.EKRAN_DIR || "";
const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: NOW, edocEnabled: true, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, license: { enforce: false, machineId: "b2c3d4e5f60718293a4b5c6d7e8f6172" } });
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
await must("kurulum geç", api.post("/api/workspace/bank/setup/dismiss", {}));
const M = await must("müşteri", api.post("/api/workspace/accounts", { name: "Tarih Deneme Ltd", type: "customer", registeredOn: "2026-01-01" }));
await must("tahsilat", api.post(`/api/workspace/accounts/${M.id}/entries`, { kind: "in", amount: "250", date: "2026-06-10", method: "cash", similarOk: true, note: "Tahsilat" }));
await must("satış", api.post("/api/workspace/invoices", { scenario: "service_sale", accountId: M.id, issueDate: "2026-06-05", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, vatRate: 20 }], payment: { rest: "open" } }));
const Z = await must("banka hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "10.000", confirmed: true } }));
await must("POS", api.post("/api/workspace/bank/pos", { name: "Ziraat Fiziki POS", bankAccountId: Z.id, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", merchantNo: "123456789", terminalNo: "T001", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] }));
await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "TT-1", bank: "Akbank", drawer: "Tarih Deneme Ltd", accountId: M.id, amount: "300", issueDate: "2026-06-10", dueDate: "2026-07-10" }));

// Tarih kutusunun bölüm sırası tarayıcı SÜRECİNİN dilinden gelir; bağlamın locale'i yetmez (başsız Chromium aa/gg/yyyy kullanıyordu → "15062026" 2026-12-06 oluyordu).
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: "tr-TR" });
await context.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" }))));
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
let current = "giriş";
page.on("pageerror", error => errors.push(`${current}: ${error.message}`));
const requests = [];
page.on("request", request => requests.push(request.url()));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const closeModals = async () => {
  for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    const discard = await page.$(`${TOP} [data-answer="discard"], ${TOP} [data-answer="no"]`);
    if (discard) await discard.click().catch(() => null);
  }
};
const ZERO_YEAR = /(^|[^\d])0\d{3}-\d{2}-\d{2}/;
const pause = ms => page.waitForTimeout(ms);

/** Kutuya gerçek klavyeyle "15.06.2026" yazar ve sonucu okur. sel: kutunun seçicisi (yeniden çizilen kutu da bununla bulunur). */
async function typeDate(sel) {
  await page.waitForSelector(sel, { state: "visible", timeout: 8000 });
  // Ekranın ilk yüklemesi (liste yanıtı) kutuyu bir kez yeniden çizebilir: yerleşmesi beklenir, kutu yeniden bulunur.
  await pause(800);
  const node = page.locator(sel).first();
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  const seenToasts = await page.$$eval(".hof-toast-error", nodes => nodes.length);
  requests.length = 0;
  // Gün bölümü kutunun solunda (tr-TR: gg.aa.yyyy): kullanıcı gibi oraya tıklanır.
  await page.mouse.click(box.x + 14, box.y + box.height / 2);
  for (const [i, ch] of [..."15062026"].entries()) {
    await page.keyboard.type(ch);
    await pause(120);
    // ANA OTURUM ZORLAMASI (ders 20): yazımın ORTASINDA (yıl yazılmadan) canlı yenileme — sunucunun 5–6 dakikalık bağlantı yenilemesi (live:resync)
    // + başka bilgisayarın değişikliği (workspace / overview / ledger olayları); ekranların yenilemesi 400 ms – 2 sn içinde düşer.
    if (i === 3) {
      await page.evaluate(() => {
        const H = window.HOF;
        H.emit("live:resync");
        H.emit("live:workspace.changed", { datasetKey: H.datasetKey });
        H.emit("live:overview.changed", {});
        H.emit("ledger:changed", { kinds: ["cash", "accounts", "plans", "stock", "cheques", "bank", "invoices"] });
      });
      await pause(2600);
    }
  }
  await pause(1500);
  const state = await page.evaluate(selector => {
    const input = document.querySelector(selector);
    const active = document.activeElement;
    return { value: input?.value ?? null, focused: Boolean(input) && active === input, active: active ? `${active.tagName.toLowerCase()}${active.getAttribute("data-filter") ? `[data-filter=${active.getAttribute("data-filter")}]` : ""}` : "yok" };
  }, sel);
  const bad = requests.filter(url => ZERO_YEAR.test(decodeURIComponent(url))).map(url => decodeURIComponent(url).replace(BASE, "").slice(0, 140));
  const toasts = (await page.$$eval(".hof-toast-error", nodes => nodes.length)) - seenToasts;
  // DERS 57 taraması: kutunun EKRANDAKİ satırı (aynı pencerede, dikey ortası kutunun yüksekliği içinde duran kutu / seçiciler) — yazı ailesi, punto, yükseklik, çerçeve.
  await page.evaluate(selector => (document.querySelector(selector)?.closest(".hof-modal") || document.body).setAttribute("data-stil-tarama", ""), sel);
  const style = await controlStyles(page, ["[data-stil-tarama]"], { sameRowAs: sel });
  await page.evaluate(() => document.querySelectorAll("[data-stil-tarama]").forEach(node => node.removeAttribute("data-stil-tarama")));
  return { ...state, bad, toasts, style: { count: style.rows.length, diffs: style.diffs } };
}

const results = [];
async function check(name, file, open, sel) {
  if (process.env.SADECE && !process.env.SADECE.split(",").includes(name)) return;
  let result;
  current = name;
  try {
    await closeModals();
    await open();
    result = await typeDate(sel);
    if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`) }).catch(() => null);
  } catch (error) {
    result = { error: String(error.message || error).split("\n")[0].slice(0, 160) };
    if (shots) await page.screenshot({ path: path.join(shots, `${name}-acilamadi.png`) }).catch(() => null);
  }
  const broken = !result.error && (result.value !== "2026-06-15" || !result.focused || result.bad.length > 0 || result.toasts > 0);
  results.push({ name, file, sel, ...result, broken });
  console.log(
    result.error
      ? `  ? ${name} (${file}) ${sel}: AÇILAMADI — ${result.error}`
      : `  ${broken ? "✗" : "✓"} ${name} (${file}) ${sel}: değer ${result.value} · odak ${result.focused ? "kutuda" : `KAYDI (${result.active})`} · 0 yıllı istek ${result.bad.length}${result.bad.length ? ` [${result.bad.slice(0, 2).join(" | ")}]` : ""} · yeni hata bildirimi ${result.toasts} · satır stili ${result.style.count} denetim, farklı ${result.style.diffs.length}${result.style.diffs.length ? ` ${JSON.stringify(result.style.diffs).slice(0, 300)}` : ""}`,
  );
}
const evalOpen = (fn, arg) => page.evaluate(fn, arg);

try {
  await installPageClock(page, app.config.now);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  console.log("Tarih kutularına gerçek klavyeyle 15.06.2026 (tuş başı 120 ms):");

  const ACC = `${MODAL} [data-accounts]`;
  const openAccountsRange = async () => {
    await evalOpen(() => window.HOF.accounts.open());
    await page.waitForSelector(`${ACC} select[data-period]`);
    await page.selectOption(`${ACC} select[data-period]`, "range");
    await page.waitForSelector(`${ACC} input[data-period-from]`);
  };
  await check("cari-donem-baslangic", "hof-accounts.js", openAccountsRange, `${ACC} input[data-period-from]`);
  await check("cari-donem-bitis", "hof-accounts.js", openAccountsRange, `${ACC} input[data-period-to]`);

  const openCash = async () => {
    await evalOpen(() => window.HOF.workspace.openCash());
    await page.click(`${MODAL} button[data-period="range"]`);
    await page.waitForSelector(`${MODAL} [data-range] input[data-from]`, { state: "visible" });
  };
  await check("kasa-aralik-baslangic", "hof-workspace.js", openCash, `${MODAL} [data-range] input[data-from]`);
  await check("kasa-aralik-bitis", "hof-workspace.js", openCash, `${MODAL} [data-range] input[data-to]`);

  const openCheques = async () => {
    await evalOpen(() => window.HOF.cheques.open({ direction: "in" }));
    await page.waitForSelector(`${MODAL} input[type=date][data-filter="from"]`, { state: "visible" });
  };
  await check("cek-vade-basi", "hof-cheques.js", openCheques, `${MODAL} input[type=date][data-filter="from"]`);
  await check("cek-vade-sonu", "hof-cheques.js", openCheques, `${MODAL} input[type=date][data-filter="to"]`);

  const openInvoices = async () => {
    await evalOpen(() => window.HOF.invoices.open());
    await page.waitForSelector(`${MODAL} [data-invoices] input[type=date][data-filter="from"]`, { state: "visible" });
  };
  await check("fatura-liste-baslangic", "hof-invoices.js", openInvoices, `${MODAL} [data-invoices] input[type=date][data-filter="from"]`);
  await check("fatura-liste-bitis", "hof-invoices.js", openInvoices, `${MODAL} [data-invoices] input[type=date][data-filter="to"]`);
  const openInvoiceForm = async () => {
    await evalOpen(() => window.HOF.invoices.open({ scenario: "service_sale" }));
    await page.waitForSelector(`${MODAL} input[type=date][data-f="issueDate"]`, { state: "visible" });
  };
  await check("fatura-form-tarih", "hof-invoices.js", openInvoiceForm, `${MODAL} input[type=date][data-f="issueDate"]`);
  const openInvoiceFormMore = async () => {
    await openInvoiceForm();
    // Sipariş / irsaliye tarihleri açılır bölümde.
    const toggle = await page.$(`${MODAL} [data-act="more"], ${MODAL} [data-more], ${MODAL} summary`);
    if (toggle && !(await page.$(`${MODAL} input[type=date][data-f="orderDate"]:visible`))) await toggle.click().catch(() => null);
    await page.waitForSelector(`${MODAL} input[type=date][data-f="orderDate"]`, { state: "visible", timeout: 5000 });
  };
  await check("fatura-form-siparis", "hof-invoices.js", openInvoiceFormMore, `${MODAL} input[type=date][data-f="orderDate"]`);
  await check("fatura-form-irsaliye", "hof-invoices.js", openInvoiceFormMore, `${MODAL} input[type=date][data-f="despatchDate"]`);
  // Vade / taksit alanları ancak kalan tutar varken çıkar: kalem kullanıcı gibi yazılır (ad, birim fiyat, Tab).
  const openInvoiceFormDue = async () => {
    await evalOpen(account => window.HOF.invoices.open({ scenario: "service_sale", account }), { id: M.id, name: "Tarih Deneme Ltd" });
    await page.waitForSelector(`${MODAL} input[type=date][data-f="issueDate"]`, { state: "visible" });
    await page.click(`${MODAL} input[data-l="0"][data-f="name"]`);
    await page.keyboard.type("Hizmet", { delay: 30 });
    await page.click(`${MODAL} input[data-l="0"][data-f="unitPrice"]`);
    await page.keyboard.type("1000", { delay: 30 });
    await page.keyboard.press("Tab");
    await page.waitForSelector(`${MODAL} input[type=date][data-payf="dueDate"]`, { state: "visible", timeout: 8000 });
  };
  await check("fatura-form-vade", "hof-invoices.js", openInvoiceFormDue, `${MODAL} input[type=date][data-payf="dueDate"]`);
  const openInvoiceFormPlan = async () => {
    await openInvoiceFormDue();
    await page.click(`${MODAL} input[data-rest="installments"]`);
    await page.waitForSelector(`${MODAL} input[type=date][data-payf="installments.firstDue"]`, { state: "visible", timeout: 8000 });
  };
  await check("fatura-form-taksit-ilk-vade", "hof-invoices.js", openInvoiceFormPlan, `${MODAL} input[type=date][data-payf="installments.firstDue"]`);
  const openInvoiceFormCheque = async () => {
    await openInvoiceFormDue();
    await page.click(`${MODAL} button:has-text("+ Çek / Senet")`);
    await page.waitForSelector(`${MODAL} input[type=date][data-pay="cheques"][data-f="dueDate"]`, { state: "visible", timeout: 8000 });
  };
  await check("fatura-form-cek-vade", "hof-invoices.js", openInvoiceFormCheque, `${MODAL} input[type=date][data-pay="cheques"][data-f="dueDate"]`);
  const openInbox = async () => {
    await evalOpen(() => window.HOF.invoices.open({ tab: "inbox" }));
    await page.waitForSelector(`${MODAL} input[type=date][data-inbox-from]`, { state: "visible", timeout: 6000 });
  };
  await check("gelen-efatura-baslangic", "hof-invoices.js", openInbox, `${MODAL} input[type=date][data-inbox-from]`);
  await check("gelen-efatura-bitis", "hof-invoices.js", openInbox, `${MODAL} input[type=date][data-inbox-to]`);

  const openBankMoves = async () => {
    await evalOpen(() => window.HOF.bank.open({ tab: "movements" }));
    await page.waitForSelector(`${MODAL} input[type=date][data-mv="from"]`, { state: "visible" });
  };
  await check("banka-hareket-baslangic", "hof-bank.js", openBankMoves, `${MODAL} input[type=date][data-mv="from"]`);
  await check("banka-hareket-bitis", "hof-bank.js", openBankMoves, `${MODAL} input[type=date][data-mv="to"]`);
  const openPos = async () => {
    await evalOpen(() => window.HOF.bank.open({ tab: "pos" }));
    await page.click(`${MODAL} [data-pos-sub="sales"]`);
    await page.waitForSelector(`${MODAL} input[type=date][data-pos-filter="from"]`, { state: "visible" });
  };
  await check("pos-satis-baslangic", "hof-bank-pos.js", openPos, `${MODAL} input[type=date][data-pos-filter="from"]`);
  await check("pos-satis-bitis", "hof-bank-pos.js", openPos, `${MODAL} input[type=date][data-pos-filter="to"]`);
  const openPosForm = async () => {
    await evalOpen(() => window.HOF.bank.open({ tab: "pos" }));
    await page.click(`${MODAL} [data-pos-act="add"], ${MODAL} button:has-text("+ POS Ekle")`);
    await page.waitForSelector(`${TOP} input[type=date][data-rate-from]`, { state: "visible" });
  };
  await check("pos-oran-gecerlilik", "hof-bank-pos.js", openPosForm, `${TOP} input[type=date][data-rate-from]`);

  const openOverview = async () => {
    await evalOpen(() => window.HOF.overview.openReports());
    await page.waitForSelector(`${MODAL} input[type=date][data-range="from"]`, { state: "visible" });
  };
  await check("rapor-ozet-baslangic", "hof-overview.js", openOverview, `${MODAL} input[type=date][data-range="from"]`);
  await check("rapor-ozet-bitis", "hof-overview.js", openOverview, `${MODAL} input[type=date][data-range="to"]`);

  const openOverviewCheques = async () => {
    await evalOpen(() => window.HOF.overview.openReports("cheques"));
    await page.waitForSelector(`${MODAL} input[type=date][data-range="from"]`, { state: "visible" });
  };
  await check("rapor-cek-vade-basi", "hof-overview.js", openOverviewCheques, `${MODAL} input[type=date][data-range="from"]`);
  await check("rapor-cek-vade-sonu", "hof-overview.js", openOverviewCheques, `${MODAL} input[type=date][data-range="to"]`);

  const openReportCenter = async () => {
    await evalOpen(() => window.HOF.reportCenter.open("kasa-defteri"));
    await page.waitForSelector(`${MODAL} input[type=date][data-param="from"]`, { state: "visible" });
  };
  await check("rapor-merkezi-baslangic", "hof-report-center.js", openReportCenter, `${MODAL} input[type=date][data-param="from"]`);
  await check("rapor-merkezi-bitis", "hof-report-center.js", openReportCenter, `${MODAL} input[type=date][data-param="to"]`);

  const openTableReports = async () => {
    await evalOpen(() => window.HOF.reports.open());
    await page.waitForSelector(`${MODAL} input[type=date][data-filter="from"]`, { state: "visible" });
  };
  await check("tablo-rapor-baslangic", "hof-reports.js", openTableReports, `${MODAL} input[type=date][data-filter="from"]`);
  await check("tablo-rapor-bitis", "hof-reports.js", openTableReports, `${MODAL} input[type=date][data-filter="to"]`);

  const openOpeningMatch = async () => {
    await page.goto(`${BASE}/admin.html`);
    await page.click('button:has-text("Sistem")');
    await page.waitForSelector("#adm-opening-match-open", { state: "visible", timeout: 20000 });
    await page.$eval("#adm-opening-match-open", button => button.scrollIntoView({ block: "center" }));
    await page.click("#adm-opening-match-open");
    await page.waitForSelector("input[type=date][data-match-date]", { state: "visible" });
  };
  await check("acilis-eslestirme-fis-tarihi", "hof-acilis-eslestirme.js", openOpeningMatch, "input[type=date][data-match-date]");
} finally {
  await browser.close().catch(() => null);
  await app.close?.().catch?.(() => null);
  rmSync(root, { recursive: true, force: true });
}
const broken = results.filter(item => item.broken);
const unopened = results.filter(item => item.error);
console.log(`\nÖZET: ${results.length} kutu · bozuk ${broken.length}${broken.length ? ` (${broken.map(item => item.name).join(", ")})` : ""} · açılamadı ${unopened.length}${unopened.length ? ` (${unopened.map(item => item.name).join(", ")})` : ""} · sayfa hatası ${errors.length}${errors.length ? ` [${errors.slice(0, 3).join(" | ")}]` : ""}`);
const styleDiffs = results.filter(item => item.style?.diffs?.length);
console.log(`Satır stili (DERS 57; bilgi — kutunun ekrandaki satırı): farklı satır ${styleDiffs.length}${styleDiffs.length ? ` (${styleDiffs.map(item => item.name).join(", ")})` : ""}`);
console.log(`${results.length - broken.length - unopened.length} geçti, ${broken.length + unopened.length + errors.length} kaldı`);
process.exit(broken.length || unopened.length || errors.length ? 1 : 0);
