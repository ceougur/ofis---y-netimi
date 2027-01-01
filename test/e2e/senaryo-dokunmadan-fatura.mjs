// DOKUNMADAN KAYDET — FATURA (kullanıcı kararı 23.12.2026; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §2 2b). Dolu fatura / taslak / ayar penceresi ekrandan açılır, hiçbir şey değiştirilmeden kaydedilir;
// veri tabanında hiçbir bilgi ve programın gösterdiği hiçbir sayı (bakiye, gecikmiş, açık, Kasa, banka, stok, kart kalanı) değişmez. Aynı pencere İKİ KEZ kaydedilir.
// Her belgede: (1) kutu ↔ kayıt — formun her kutusu kayıttaki değeri gösterir; (2) fark — bütün tablolar (dokunmadan-ortak.mjs); (3) sayılar — API yanıtları.
// AYIRT EDİCİ VERİ (ders 59): varsayılanlar (KDV 10, KDV dahil, vade 17 gün, stopaj 17) belgelerdekinden farklı; belge günü ≠ bugün (08.10); vade / evrak / sipariş / irsaliye günleri birbirinden farklı;
// iki banka hesabı, iki kart, iki POS (belge ikinciyi kullanır).
// Sahte saat (ders 13), lisans servisi yok (ders 30), pencere seçicisi en üstteki görünür pencere (ders 39), beklenmeyen soru kırmızıdır (ders 34).
// YALNIZ=<parça,parça> yalnız adında bu parçalardan biri geçen adımları koşar; DEPO=<klasör> aynı senaryoyu başka sürümün koduyla koşar.
import fs, { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { bireBir, fark, farkSatirlari, oku } from "./dokunmadan-ortak.mjs";
import { escClose } from "./esc-kapat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const YALNIZ = (process.env.YALNIZ || "").split(",").filter(Boolean);
const secili = ad => !YALNIZ.length || YALNIZ.some(parca => ad.includes(parca) || parca.includes(ad));
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { installPageClock, ADMIN_PASSWORD } = await imp("test/helpers.mjs");
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-dokunmadan-fatura");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const W = "/api/workspace";
const BANK = `${W}/bank`;
const BUGUN = "2026-10-08";
const MODAL = ".hof-modal-backdrop.is-visible";
const topSel = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const inv = `${MODAL} .hof-invoices-modal`;
const root = mkdtempSync(path.join(tmpdir(), "destekofis-dokunmadan-fatura-"));
const browser = await chromium.launch();
const errors = [];
const ozet = [];
let passed = 0;
let failed = 0;
let shotNo = 0;
let page = null;
let app = null;
let api = null;
let base = "";
let bulgular = [];
const ok = (cond, what) => {
  if (cond) passed += 1;
  else {
    failed += 1;
    bulgular.push(what);
  }
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const human = () => page.waitForTimeout(250);
const text = async sel => (await page.$eval(sel, node => node.textContent).catch(() => "")).replace(/\s+/g, " ").trim();
const shot = async name => {
  shotNo += 1;
  await page.screenshot({ path: path.join(OUT, `${String(shotNo).padStart(2, "0")}-${name.replace(/[^a-z0-9-]+/gi, "-").slice(0, 60)}.png`), fullPage: true }).catch(() => null);
};
let minute = 0;
const tick = () => app.config.now.set(new Date(Date.parse(`${BUGUN}T10:00:00+03:00`) + (minute += 1) * 60_000).toISOString());
const row = (sql, ...args) => {
  const found = app.store.get(sql, ...args);
  return found ? { ...found } : null;
};
const rows = (sql, ...args) => app.store.all(sql, ...args).map(item => ({ ...item }));

async function closeAll() {
  for (let i = 0; i < 8 && (await page.$(MODAL)); i += 1) {
    await escClose(page);
    await page.waitForTimeout(200);
  }
}
const step = async (adim, title, fn) => {
  if (YALNIZ.length && !YALNIZ.some(parca => `${adim} ${title}`.includes(parca))) return;
  console.log(`\n■ [${adim}] ${title}`);
  const start = Date.now();
  bulgular = [];
  try {
    await fn();
  } catch (error) {
    failed += 1;
    bulgular.push(`beklenmeyen hata: ${error.message}`);
    console.log(`  ✗ beklenmeyen hata: ${error.stack || error.message}`);
    await shot(`hata-${title}`);
  }
  ozet.push({ adim, title, kirmizi: bulgular, sn: Math.round((Date.now() - start) / 1000) });
  await closeAll().catch(() => null);
};

// ---------- Hâl: veri tabanı + programın gösterdiği sayılar ----------
const AN = new Set(["createdAt", "updatedAt", "rowVersion", "generatedAt", "at", "serverTime", "savedAt", "etag"]);
const ansiz = value => (Array.isArray(value) ? value.map(ansiz) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([key]) => !AN.has(key)).map(([key, item]) => [key, ansiz(item)])) : value);
const UCLAR = [
  ["cari", `${W}/accounts`], ["fatura", `${W}/invoices?tab=all&limit=200`], ["stok", `${W}/stock`], ["kasa", `${W}/cash`], ["taksit", `${W}/plans`], ["cek", `${W}/cheques`],
  ["banka", `${BANK}/summary`], ["bankahesap", `${BANK}/accounts`], ["pos", `${BANK}/pos/sales`], ["defter", `${W}/ledger`], ["karlilik", `${W}/report-center/urun-satis-karlilik?from=2026-10-01&to=2026-10-31`], ["stokdegeri", `${W}/report-center/stok-durumu`],
];
/** API yanıtı → tablo görünümü (dizi alanı = satırlar, öbür alanlar tek satır): dokunmadan-ortak'ın farkı aynen uygulanır. */
async function sayilar() {
  const out = new Map();
  for (const [ad, url] of UCLAR) {
    const res = await api.get(url);
    if (res.status !== 200) {
      out.set(`api ${ad}`, [{ durum: res.status }]);
      continue;
    }
    const data = ansiz(res.data);
    const tek = {};
    for (const [key, value] of Object.entries(Array.isArray(data) ? { liste: data } : data)) {
      if (Array.isArray(value) && value.length && typeof value[0] === "object") out.set(`api ${ad}.${key}`, value);
      else tek[key] = value;
    }
    out.set(`api ${ad}`, [tek]);
  }
  return out;
}
/** Fatura düzenlemesi faturayla açılan evrakı bilerek geri alıp yeniden yazar (routes/cheques.mjs voidFor / create; GECMIS-KARARLAR v2.0.16): geri alınmış (deleted_at dolu) evrak satırı ve olayı iki yanda da çıkarılır. */
function gecerli(veri) {
  const silinen = new Set((veri.get("cheques") || []).filter(item => item.deleted_at).map(item => item.id));
  const out = new Map(veri);
  out.set("cheques", (veri.get("cheques") || []).filter(item => !silinen.has(item.id)));
  out.set("cheque_events", (veri.get("cheque_events") || []).filter(item => !silinen.has(item.cheque_id)));
  return out;
}
const hal = async () => ({ db: gecerli(oku(app.store)), sayi: await sayilar() });
/**
 * ilk: yalnız İLK kayıtta beklenen farklar — { neden, db: [desen], sayi: [desen] }. Satırlar desenlerle bire bir eşleşmeli: eksik de fazla da kırmızıdır.
 * bilinen: true → bu sürümde düzeltilmeyen, 2.5.5 listesinde duran fark; düzelince adım kırmızı olur ve işaret silinir.
 */
const nedeni = ilk => `${ilk.bilinen ? "BİLİNEN, 2.5.5'te düzelir" : "doğrusu bu"}: ${ilk.neden}`;
async function karsilastir(label, once, { izin = {}, sayiIzin = {}, ilk = null } = {}) {
  const sonra = await hal();
  const denetle = (ad, satirlar, desenler = [], enCok) =>
    ok(bireBir(satirlar, desenler), `${label}: ${ad} ${desenler.length ? `yalnız beklenen ${desenler.length} farkla aynı (${nedeni(ilk)})` : "aynı"}${satirlar.length ? ` — ${satirlar.length} fark:\n      ${satirlar.slice(0, enCok).join("\n      ")}` : ""}`);
  denetle("veri tabanı", farkSatirlari(fark(once.db, sonra.db, { izin })), ilk?.db, 14);
  denetle("bakiye / gecikmiş / açık / Kasa / banka / stok / kart", farkSatirlari(fark(once.sayi, sonra.sayi, { izin: sayiIzin })), ilk?.sayi, 10);
}

// ---------- Kutu ↔ kayıt ----------
const num = value => {
  const raw = String(value ?? "").trim();
  if (!raw) return 0;
  const n = Number(raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw);
  return Number.isFinite(n) ? n : NaN;
};
const kutular = () =>
  page.evaluate(sel => {
    const dialog = document.querySelector(sel);
    const out = {};
    for (const node of dialog.querySelectorAll("input, select, textarea")) {
      const d = node.dataset;
      const name = d.l !== undefined ? `kalem${d.l}.${d.f}` : d.pay ? `${d.pay}${d.i}.${d.f}` : d.payf ? `kalan.${d.payf}` : node.name === "hof-inv-rest" ? (node.checked ? "kalan.yol" : "") : d.f ? d.f : node.hasAttribute("data-acc-query") ? "cari" : "";
      if (!name || name === "allVat") continue;
      out[name] = node.name === "hof-inv-rest" ? d.rest : node.type === "checkbox" ? node.checked : node.value;
    }
    const picker = dialog.querySelector("[data-account-slot]");
    out.cariYazi = (picker?.textContent || "").replace(/\s+/g, " ").trim();
    out.odemeYazi = (dialog.querySelector("[data-pay]")?.innerText || "").replace(/\s+/g, " ").trim();
    out.kalanYazi = (dialog.querySelector("[data-pay-rest]")?.innerText || "").replace(/\s+/g, " ").trim();
    return out;
  }, inv);
/** Kayıttan (veri tabanı) beklenen kutular; program kodundan türetilmez: her sütunun ekrandaki kutusu. Dönen: [kutu, beklenen, tür]. */
function beklenenKutular(id) {
  const f = row("SELECT * FROM invoices WHERE id = ?", id);
  const iade = /_return$/.test(f.kind);
  const list = [["issueDate", f.issue_date], ["issueTime", f.issue_time], ["note", f.note], ["orderNo", f.order_no], ["orderDate", f.order_date], ["despatchNo", f.despatch_no], ["despatchDate", f.despatch_date]];
  if (["sale", "smm", "purchase_return"].includes(f.kind)) list.push(["paperNo", f.paper_no]);
  if (f.kind === "purchase") list.push(["number", f.number], ["vatPeriod", f.vat_period]);
  if (!iade) list.push(["pricesIncludeVat", Boolean(f.prices_include_vat)], ["discountRate", f.discount_rate, "sayı"], ["currency", f.currency]);
  if (["smm", "purchase"].includes(f.kind)) list.push(["stoppageRate", f.stoppage_rate, "sayı"]);
  rows("SELECT * FROM invoice_lines WHERE invoice_id = ? ORDER BY seq", id).forEach((line, i) => {
    const k = `kalem${i}.`;
    list.push([`${k}code`, line.code], [`${k}name`, line.name], [`${k}description`, line.description], [`${k}qty`, line.qty, "sayı"], [`${k}unit`, line.unit], [`${k}unitPrice`, line.unit_price, "sayı"], [`${k}discountRate`, line.discount_rate, "sayı"], [`${k}vatRate`, String(line.vat_rate)]);
    if (line.serial_no || line.lot_no) list.push([`${k}serialNo`, line.serial_no], [`${k}lotNo`, line.lot_no]);
    if (line.withholding_code && !iade) list.push([`${k}withholdingCode`, line.withholding_code]);
    if (line.exemption_code && !iade) list.push([`${k}exemptionCode`, line.exemption_code]);
    if (f.kind === "purchase" && !line.goods) list.push([`${k}expenseCode`, line.expense_code]);
  });
  if (f.status !== "issued") return list;
  rows("SELECT * FROM account_entries WHERE source = 'invoice' AND source_id = ? AND kind IN ('in', 'out') ORDER BY rowid", id).forEach((entry, i) => {
    list.push([`cash${i}.amount`, entry.amount, "sayı"]);
    const pos = row("SELECT * FROM pos_sales WHERE event_id = ? AND status = 'active' AND src <> 'cancel'", entry.event_id || "-");
    if (pos) list.push([`cash${i}.posId`, pos.pos_id], ...(f.kind === "sale_return" ? [] : [[`cash${i}.posInstallments`, String(pos.installments)], [`cash${i}.authCode`, pos.auth_code], [`cash${i}.cardLast4`, pos.card_last4]]));
    else if (entry.fin_ref) list.push([`cash${i}.bankAccountId`, entry.fin_ref]);
  });
  rows("SELECT * FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", id).forEach((evrak, i) => {
    list.push([`cheques${i}.instrument`, evrak.instrument], [`cheques${i}.amount`, evrak.amount, "sayı"], [`cheques${i}.dueDate`, evrak.due_date], [`cheques${i}.serialNo`, evrak.serial_no]);
    if (evrak.direction === "in") list.push([`cheques${i}.bank`, evrak.bank], [`cheques${i}.drawer`, evrak.drawer]);
    else list.push([`cheques${i}.bankAccountId`, evrak.bank_account_id]);
  });
  const odeme = JSON.parse(f.payment_json || "{}");
  if (odeme.mode === "installments") list.push(["kalan.yol", "installments"], ["kalan.installments.count", String(odeme.installments.count)], ["kalan.installments.firstDue", odeme.installments.firstDue], ["kalan.installments.everyMonths", String(odeme.installments.everyMonths)]);
  if (odeme.mode === "open") list.push(["kalan.yol", "open"], ["kalan.dueDate", f.due_date]);
  return list;
}
async function kutuDenetle(label, id, atla = {}) {
  const var_ = await kutular();
  const kotu = [];
  for (const [kutu, beklenen, tur] of beklenenKutular(id)) {
    if (atla[kutu]) continue;
    if (var_[kutu] === undefined) {
      if (beklenen !== "" && beklenen !== 0 && beklenen !== false && beklenen !== null) kotu.push(`${kutu}: kutu yok, kayıtta ${JSON.stringify(beklenen)}`);
      continue;
    }
    const ayni = tur === "sayı" ? Math.abs(num(var_[kutu]) - Number(beklenen)) < 1e-9 : String(var_[kutu]) === String(beklenen ?? "");
    if (!ayni) kotu.push(`${kutu}: kutuda ${JSON.stringify(var_[kutu])}, kayıtta ${JSON.stringify(beklenen)}`);
  }
  ok(kotu.length === 0, `${label}: her kutu kayıttaki değeri gösteriyor${kotu.length ? ` — ${kotu.join(" · ")}` : ""}`);
  return var_;
}

// ---------- Pencereler ----------
async function faturalar(tab = "all") {
  await closeAll();
  await page.click("#hof-sidecard [data-action=invoices]");
  await page.waitForSelector(`${inv} .hof-inv-tabs`, { timeout: 15000 });
  await human();
  await page.click(`${inv} .hof-inv-tabs [data-tab="${tab}"]`);
  await human();
}
async function faturaKarti(id, tab = "all") {
  await faturalar(tab);
  await page.waitForSelector(`${inv} tr[data-inv="${id}"]`, { timeout: 15000 });
  await human();
  await page.click(`${inv} tr[data-inv="${id}"]`);
  await page.waitForSelector(`${inv} .hof-inv-pills`, { timeout: 15000 });
  await human();
}
async function duzenleAc() {
  await page.click(`${inv} [data-act="modify"]`);
  await page.waitForSelector(`${inv} [data-act="issue"]`, { timeout: 15000 });
  await page.waitForSelector(`${inv} .hof-inv-totals`, { timeout: 15000 });
  await page.waitForTimeout(900); // ön hesap ve banka listesi
}
/** Kaydet → "Değişiklikler Kaydedilsin mi?" → Değişiklikleri Kaydet; başka soru çıkarsa kırmızı. Kaydedilmezse nedeni döner. */
async function kaydet(label) {
  await page.click(`${inv} [data-act="issue"]`);
  let soruldu = false;
  for (let i = 0; i < 60; i += 1) {
    await page.waitForTimeout(250);
    const yes = await page.$(`${topSel} [data-answer="yes"]`);
    if (yes) {
      const soru = await text(topSel);
      if (/Değişiklikler Kaydedilsin mi\?/.test(soru)) soruldu = true;
      else ok(false, `${label}: beklenmeyen soru: ${soru.slice(0, 220)}`);
      await yes.click();
      continue;
    }
    if (await page.$(`${inv} .hof-inv-pills`)) return soruldu ? "" : "onay sorulmadı";
    const hata = await text(`${inv} [data-form-error]`);
    if (hata) return hata;
  }
  return "kayıt 15 sn içinde bitmedi";
}
/** Bir belge iki kez dokunulmadan kaydedilir. */
async function ikiKez(id, { ac = () => faturaKarti(id), izin, sayiIzin, atla, ek = null, ilk = null } = {}) {
  for (const tur of ["1. kayıt", "2. kayıt"]) {
    tick();
    const once = await hal();
    await ac();
    await duzenleAc();
    if (tur === "1. kayıt") {
      // S-258-121 = A: dokunulmamış Düzenle'den Vazgeç, belgenin türü ne olursa olsun soru sormadan karta döner.
      await page.click(`${inv} [data-act="cancel-form"]`);
      await page.waitForTimeout(400);
      const soru = await page.$(`${topSel} [data-answer="yes"]`);
      ok(!soru && Boolean(await page.$(`${inv} .hof-inv-pills`)), `${tur}: dokunulmadan Vazgeç soru sormadı`);
      if (soru) await soru.click();
      await page.waitForSelector(`${inv} [data-act="modify"]`, { timeout: 15000 });
      await duzenleAc();
    }
    const goster = await kutuDenetle(tur, id, atla);
    if (ek) await ek(tur, goster);
    if (tur === "1. kayıt") await shot(`form-${id.slice(0, 16)}`);
    const neden = await kaydet(tur);
    ok(neden === "", `${tur}: kaydedildi${neden ? ` — ${neden}` : ""}`);
    if (neden) return;
    await karsilastir(tur, once, { izin, sayiIzin, ilk: tur === "1. kayıt" ? ilk : null });
  }
}

// ---------- Sunucu ve oturum ----------
async function oturumAc(username, password) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" });
  page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  await installPageClock(page, app.config.now);
  await page.goto(`${base}/`);
  await page.fill("#hof-auth input[name=username]", username);
  await page.fill("#hof-auth input[name=password]", password);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  return ctx;
}
const sunucu = async (ad, options = {}) => {
  const server = await bootVersion(CURRENT, { dataDir: path.join(root, ad, "data"), backupDir: path.join(root, ad, "backups"), now: { time: `${BUGUN}T10:00:00+03:00`, fixed: true }, ...options });
  app = server.app;
  base = server.base;
  api = await server.login();
  return server;
};
const FIRMA = { name: "Dokunmadan Ticaret Limited Şirketi", taxNo: "1234567890", taxOffice: "Kadıköy", address: "Bağdat Cad. 12", district: "Kadıköy", city: "İstanbul", postalCode: "34710", phone: "0216 111 22 33", email: "firma@ornek.com", website: "ornek.com", tradeRegistry: "TS-4455", country: "Türkiye" };
let server = null;
try {
  server = await sunucu("ana");
  const S = `${W}/invoices/settings`;
  await must("ayar", api.put(S, { seller: FIRMA, defaults: { vatRate: 10, pricesIncludeVat: true, dueDays: 17, stoppageRate: 17, itemTracking: true, footer: "Belge alt notu", saleScenario: "service_sale", purchaseScenario: "expense_purchase" } }));
  const cari = async (name, extra = {}) => (tick(), (await must(`cari ${name}`, api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-08-01", ...extra }))).id);
  const urun = async (name, extra) => (tick(), (await must(`ürün ${name}`, api.post(`${W}/stock`, { name, unit: "Kg", kind: "product", openingQty: "500", openingDate: "2026-09-01", unitPrice: "11,25", salePrice: "33,3333", vatRate: 20, ...extra }))).id);
  const kes = async (label, body) => (tick(), (await must(label, api.post(`${W}/invoices`, { force: true, similarOk: true, ...body }))).id);
  const kg = await urun("Dökme Ürün", { code: "DKM-1" });
  const alisMal = await urun("Alınan Mal", { code: "ALN-7", unit: "Koli", unitPrice: "40", salePrice: "90" });

  const iadeMal = await urun("İade Edilen Mal", { code: "IAD-8", unit: "Koli", unitPrice: "44", salePrice: "95" });
  const fiyatMal = await urun("Fiyatı Artan Mal", { code: "FYT-2", unit: "Koli", unitPrice: "20", salePrice: "120" });
  const eksiMal = await urun("Eksi Ürün", { code: "EKS-1", openingQty: "1", unitPrice: "15" });

  // Banka: iki hesap, iki kart, iki POS; belge hep İKİNCİYİ kullanır.
  await api.post(`${BANK}/setup/dismiss`, {});
  const hesap = async (bankName, name, kind, extra = {}) => (await must(`hesap ${name}`, api.post(`${BANK}/accounts`, { bankName, name, kind, currency: "TRY", opening: { date: "2026-09-01", amount: kind === "card" ? "0" : "50.000", confirmed: true }, ...extra }))).id;
  const banka1 = await hesap("Ziraat Bankası", "Birinci Hesap", "demand", { usePos: true, useCheque: true, useNote: true });
  const banka2 = await hesap("Garanti BBVA", "İkinci Hesap", "demand", { usePos: true, useCheque: true, useNote: true });
  await hesap("Ziraat Bankası", "Birinci Kart", "card", { creditLimit: "90.000" });
  const kart2 = await hesap("Garanti BBVA", "İkinci Kart", "card", { creditLimit: "80.000" });
  const pos = async (name, bankAccountId) => {
    const made = await must(`POS ${name}`, api.post(`${BANK}/pos`, { name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-09-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "4" }] }));
    return made.pos?.id || made.id;
  };
  await pos("Birinci POS", banka1);
  const pos2 = await pos("İkinci POS", banka2);
  const kapananHesap = await hesap("Halkbank", "Kapanan Hesap", "demand", { usePos: true, useCheque: true, useNote: true });
  const kapananKart = await hesap("Halkbank", "Kapanan Kart", "card", { creditLimit: "30.000" });
  const kapananPos = await pos("Kapanan POS", banka1); // bekleyen POS tutarı olan hesap pasife alınamaz: POS başka hesapta
  await must("kasa açılışı", api.post(`${W}/cash/opening`, { amount: "20.000", date: "2026-09-01" })).catch(error => console.log(`  (kasa açılışı kurulmadı: ${error.message.slice(0, 160)})`));

  // Kalemler: her alan dolu, tutarı yuvarlaması zor. Tevkifatlı %20, istisnalı %0, %10 hizmet, stoklu kesirli miktar.
  const dolu = [
    { itemId: kg, name: "Dökme Ürün", unit: "Kg", qty: "2,375", unitPrice: "33,3333", discountRate: "3,33", vatRate: 20, description: "Üçüncü raftan", serialNo: "SN-001", lotNo: "LT-77" },
    { name: "Temizlik Hizmeti", code: "HZM-9", unit: "Saat", qty: "3", unitPrice: "417,77", discountRate: "1,5", vatRate: 20, withholdingCode: "612", description: "Haftalık" },
    { name: "Diğer İstisna", code: "IST-3", unit: "Adet", qty: "1", unitPrice: "19,99", vatRate: 0, exemptionCode: "351", description: "İstisnalı kalem" },
    { name: "Danışmanlık", unit: "Ay", qty: "1", unitPrice: "101,01", vatRate: 1 },
  ];
  const ustBilgi = (no, gun) => ({ issueTime: `${no < 50 ? "09" : "07"}:${String(10 + (no % 50)).padStart(2, "0")}`, orderNo: `SIP-${no}`, orderDate: `2026-09-${String(10 + (no % 15)).padStart(2, "0")}`, despatchNo: `IRS-${no}`, despatchDate: gun, note: `Belge notu ${no}` });
  const kalem = (unitPrice, extra = {}) => [{ name: "Hizmet", unit: "Adet", qty: "1", unitPrice, vatRate: 20, ...extra }];
  const odeme = (extra = {}) => ({ cash: [], cheques: [], endorse: [], rest: "open", ...extra });
  const satis = async (label, accountId, no, gun, body) => kes(label, { scenario: "service_sale", accountId, issueDate: gun, pricesIncludeVat: false, paperNo: `KGT-${no}`, ...ustBilgi(no, gun), ...body });

  const C = {};
  for (const [key, name, extra] of [
    ["acik", "Açık Hesap Müşterisi"], ["gecmis", "Gecikmiş Müşteri"], ["gun30", "Vade Günü 30 Müşterisi", { dueDays: 30 }], ["pesin", "Peşin Müşterisi"], ["evrak", "Evrak Müşterisi"], ["taksit", "Taksitli Müşteri"], ["elle", "Elle Taksit Müşterisi"],
    ["hekim", "Ayşe Yılmaz", { taxNo: "10000000146", partyKind: "person" }], ["iade", "İade Müşterisi"], ["mahsup", "Mahsup Carisi", { type: "both" }], ["supheli", "Şüpheli Müşteri"], ["borckart", "Mevcut Borç Müşterisi"], ["degisen", "Değişen Müşteri", { address: "Eski Adres 1", city: "Ankara" }],
    ["tekrar", "Aylık Müşteri"], ["vknli", "Vergi Numaralı Müşteri", { taxNo: "1234567890", taxOffice: "Eski Daire", address: "Eski Adres 2", city: "Ankara" }], ["cekduzelt", "Çeki Düzeltilen Müşteri"], ["sira", "Aynı Gün Müşterisi"], ["yetki", "Yetki Müşterisi"],
  ]) C[key] = await cari(name, extra);
  const T = {};
  for (const [key, name] of [["mal", "Mal Tedarikçisi"], ["gider", "Gider Tedarikçisi"], ["cek", "Çek Verilen Tedarikçi"], ["ciro", "Ciro Tedarikçisi"], ["iade", "İade Tedarikçisi"]]) T[key] = await cari(name, { type: "supplier" });

  const F = {};
  F.acik = await satis("açık hesap", C.acik, 1, "2026-10-01", { scenario: "goods_sale", lines: dolu, discountRate: "1,7", payment: odeme({ dueDate: "2026-11-23" }) });
  F.dahil = await satis("KDV dahil", C.acik, 2, "2026-10-01", { pricesIncludeVat: true, lines: [...kalem("999,99", { discountRate: "7,77" }), { name: "İkinci", unit: "Metre", qty: "1,333", unitPrice: "7,7777", vatRate: 10 }], payment: odeme({ dueDate: "2026-11-24" }) });
  F.gecmis = await satis("gecikmiş", C.gecmis, 3, "2026-10-01", { lines: kalem("750,55"), payment: odeme({ dueDate: "2026-10-03" }) });
  await must("bağlı tahsilat", api.post(`${W}/accounts/${C.gecmis}/entries`, { kind: "in", amount: "200,20", date: "2026-10-05", method: "cash", invoiceId: F.gecmis, note: "Kısmi tahsilat", similarOk: true }));
  F.gunu = await satis("vade = fatura günü", C.gun30, 4, "2026-10-01", { lines: kalem("300"), payment: odeme({ dueDate: "2026-10-01" }) });
  F.gun30 = await satis("vade günü 30, elle vade", C.gun30, 5, "2026-10-01", { lines: kalem("310"), payment: odeme({ dueDate: "2026-12-05" }) });
  F.nakit = await satis("peşin nakit", C.pesin, 6, "2026-10-02", { lines: kalem("400"), payment: odeme({ cash: [{ amount: "480", method: "cash", lineKey: "n1" }] }) });
  F.havale = await satis("kısmi havale + açık", C.pesin, 7, "2026-10-02", { lines: kalem("500"), payment: odeme({ cash: [{ amount: "111,11", method: "bank", bankAccountId: banka2, lineKey: "h1" }, { amount: "22,22", method: "cash", lineKey: "h2" }], dueDate: "2026-11-27" }) });
  F.pos = await satis("POS 3 taksit", C.pesin, 8, "2026-10-02", { lines: kalem("600"), payment: odeme({ cash: [{ amount: "720", method: "card", lineKey: "p1", posId: pos2, posInstallments: 3, authCode: "PRV123", cardLast4: "4321" }] }) });
  F.evrak = await satis("çek + senet + açık", C.evrak, 9, "2026-10-02", { lines: kalem("1000"), payment: odeme({ cheques: [{ instrument: "cheque", amount: "333,33", dueDate: "2026-12-11", serialNo: "CK-901", bank: "Akbank Moda", drawer: "Başka Keşideci A.Ş." }, { instrument: "note", amount: "444,44", dueDate: "2027-01-14", serialNo: "SN-902", bank: "", drawer: "Mehmet Kefil" }], dueDate: "2026-11-29" }) });
  F.taksit = await satis("bir kısmı peşin, kalanı taksitli", C.taksit, 10, "2026-10-02", { lines: kalem("1000,01"), payment: odeme({ cash: [{ amount: "200,01", method: "cash", lineKey: "t1" }], rest: "installments", installments: { count: 4, firstDue: "2026-11-19", everyMonths: 2 } }) });
  F.elle = await satis("taksidi elle değiştirilmiş", C.elle, 11, "2026-10-02", { lines: kalem("900"), payment: odeme({ rest: "installments", installments: { count: 3, firstDue: "2026-11-12", everyMonths: 1 } }) });
  F.kapaliKart = await satis("taksit kartı kapatılmış", C.taksit, 11, "2026-10-02", { lines: kalem("700"), payment: odeme({ rest: "installments", installments: { count: 3, firstDue: "2026-11-15", everyMonths: 1 } }) });
  F.smm = await satis("serbest meslek makbuzu", C.acik, 12, "2026-10-02", { scenario: "smm", stoppageRate: "20", despatchNo: "", despatchDate: "", lines: [{ name: "Dava Vekâleti", unit: "Adet", qty: "1", unitPrice: "2222,22", vatRate: 20, description: "İlk duruşma" }], payment: odeme({ dueDate: "2026-11-30" }) });
  F.smmKisi = await satis("makbuz, gerçek kişi stopajsız", C.hekim, 13, "2026-10-02", { scenario: "smm", stoppageRate: "0", despatchNo: "", despatchDate: "", lines: [{ name: "Danışma", unit: "Adet", qty: "1", unitPrice: "1500", vatRate: 10 }], payment: odeme({ dueDate: "2026-12-01" }) });
  F.fiyatFarki = await satis("fiyat farkı", C.acik, 14, "2026-10-02", { scenario: "price_difference", lines: kalem("55,55"), payment: odeme({ dueDate: "2026-12-02" }) });
  F.iadeAsil = await satis("iadenin aslı", C.iade, 15, "2026-10-03", { scenario: "goods_sale", lines: dolu, discountRate: "2,5", payment: odeme({ dueDate: "2026-12-03" }) });
  F.mahsupSatis = await satis("mahsup satış", C.mahsup, 16, "2026-10-03", { lines: kalem("700"), payment: odeme({ dueDate: "2026-12-04" }) });
  F.supheli = await satis("şüpheli", C.supheli, 17, "2026-10-03", { lines: kalem("800"), payment: odeme({ dueDate: "2026-10-04" }) });
  F.borckart = await satis("Mevcut Borç kartında", C.borckart, 18, "2026-10-03", { lines: [{ name: "Hizmet", unit: "Adet", qty: "3", unitPrice: "300", vatRate: 0, exemptionCode: "351" }], payment: odeme({ dueDate: "2026-12-06" }) });
  F.degisen = await satis("cari / firma / maliyet sonradan değişmiş", C.degisen, 19, "2026-10-03", { scenario: "goods_sale", lines: [{ itemId: kg, name: "Dökme Ürün", unit: "Kg", qty: "10", unitPrice: "50", vatRate: 20 }], payment: odeme({ dueDate: "2026-12-07" }) });
  F.vknli = await satis("VKN'li cari sonradan değişmiş", C.vknli, 27, "2026-10-03", { lines: kalem("130"), payment: odeme({ dueDate: "2026-12-10" }) });
  F.tekrar = await satis("tekrarlanan", C.tekrar, 20, "2026-10-03", { lines: kalem("120"), payment: odeme({ dueDate: "2026-12-08" }) });
  F.cekduzelt = await satis("çeki sonradan düzeltilen", C.cekduzelt, 21, "2026-10-03", { lines: kalem("1000"), payment: odeme({ cheques: [{ instrument: "cheque", amount: "1200", dueDate: "2026-12-15", serialNo: "CK-ESKİ", bank: "Eski Banka", drawer: "" }] }) });
  F.sira1 = await satis("aynı gün aynı vade 1", C.sira, 22, "2026-10-04", { lines: kalem("100"), payment: odeme({ dueDate: "2026-12-09" }) });
  F.sira2 = await satis("aynı gün aynı vade 2", C.sira, 23, "2026-10-04", { lines: kalem("200"), payment: odeme({ dueDate: "2026-12-09" }) });
  await must("bağsız tahsilat", api.post(`${W}/accounts/${C.sira}/entries`, { kind: "in", amount: "90", date: "2026-10-06", method: "cash", note: "Avans gibi", similarOk: true }));
  F.yetki = await satis("yetki: havale + çek", C.yetki, 24, "2026-10-04", { lines: kalem("1000"), payment: odeme({ cash: [{ amount: "150,15", method: "bank", bankAccountId: banka2, lineKey: "y1" }], dueDate: "2026-12-10" }) });
  F.yetkiTaksit = await satis("yetki: taksitli", C.yetki, 25, "2026-10-04", { lines: kalem("600"), payment: odeme({ rest: "installments", installments: { count: 5, firstDue: "2026-11-21", everyMonths: 1 } }) });

  F.pasifSatis = await satis("hesabı ve POS'u kapanacak satış", C.pesin, 28, "2026-10-04", { lines: kalem("900"), payment: odeme({ cash: [{ amount: "310,45", method: "bank", bankAccountId: kapananHesap, lineKey: "ps1" }, { amount: "290,55", method: "card", posId: kapananPos, posInstallments: "3", authCode: "KPN12", cardLast4: "4417", lineKey: "ps2" }], dueDate: "2026-12-18" }) });
  F.eksi = await satis("stok zaten eksi", C.acik, 26, "2026-10-04", { scenario: "goods_sale", lines: [{ itemId: eksiMal, name: "Eksi Ürün", unit: "Kg", qty: "4", unitPrice: "25", vatRate: 20 }], payment: odeme({ dueDate: "2026-12-11" }) });

  const alis = async (label, accountId, no, gun, body) => kes(label, { scenario: "goods_purchase", accountId, issueDate: gun, number: `TED-${no}`, pricesIncludeVat: false, ...ustBilgi(no, gun), ...body });
  F.alis = await alis("mal alışı", T.mal, 30, "2026-10-01", { vatPeriod: "2026-11", lines: [{ itemId: alisMal, name: "Alınan Mal", unit: "Koli", qty: "12", unitPrice: "61,25", discountRate: "2,25", vatRate: 10, description: "Paletli", lotNo: "LOT-5" }], discountRate: "0,75", payment: odeme({ cash: [{ amount: "75,75", method: "bank", bankAccountId: banka2, lineKey: "a1" }], dueDate: "2026-11-25" }) });
  F.gider = await alis("gider alışı", T.gider, 31, "2026-10-02", { scenario: "expense_purchase", vatPeriod: "2026-12", stoppageRate: "20", lines: [{ name: "Dükkân Kirası", unit: "Ay", qty: "1", unitPrice: "5000", vatRate: 20, expenseCode: "rent", description: "Ekim" }, { name: "İnternet", unit: "Ay", qty: "1", unitPrice: "349,9", vatRate: 20, expenseCode: "telecom" }], payment: odeme({ cash: [{ amount: "1000", method: "card", bankAccountId: kart2, lineKey: "g1" }], dueDate: "2026-11-26" }) });
  F.verilen = await alis("verilen çek + senet", T.cek, 32, "2026-10-02", { scenario: "expense_purchase", lines: [{ name: "Kırtasiye", unit: "Adet", qty: "1", unitPrice: "1000", vatRate: 20, expenseCode: "office" }], payment: odeme({ cheques: [{ instrument: "cheque", amount: "500,5", dueDate: "2026-12-21", serialNo: "VC-1", bank: "", drawer: "", bankAccountId: banka2 }, { instrument: "note", amount: "300,3", dueDate: "2026-12-22", serialNo: "VS-1", bank: "", drawer: "", bankAccountId: banka2 }], dueDate: "2026-11-28" }) });
  F.pasifAlis = await alis("hesabı ve kartı kapanacak alış", T.cek, 38, "2026-10-02", { scenario: "expense_purchase", lines: [{ name: "Matbaa", unit: "Adet", qty: "1", unitPrice: "1500", vatRate: 20, expenseCode: "office" }], payment: odeme({ cash: [{ amount: "260,35", method: "card", bankAccountId: kapananKart, lineKey: "pa1" }], cheques: [{ instrument: "cheque", amount: "410,25", dueDate: "2026-12-24", serialNo: "KC-1", bank: "", drawer: "", bankAccountId: kapananHesap }, { instrument: "note", amount: "330,15", dueDate: "2027-01-14", serialNo: "KS-2", bank: "", drawer: "", bankAccountId: kapananHesap }], dueDate: "2026-12-19" }) });
  const portfoy = await must("portföy çeki", api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: C.evrak, amount: "250,25", issueDate: "2026-10-01", dueDate: "2026-12-23", serialNo: "PRT-1", bank: "Yapı Kredi", drawer: "Portföy Keşidecisi", note: "Portföy notu" }));
  F.ciro = await alis("ciro", T.ciro, 33, "2026-10-03", { scenario: "expense_purchase", lines: [{ name: "Nakliye", unit: "Adet", qty: "1", unitPrice: "1000", vatRate: 20, expenseCode: "fuel" }], payment: odeme({ endorse: [portfoy.id], dueDate: "2026-12-12" }) });
  F.mahsupAlis = await alis("mahsup alış", C.mahsup, 34, "2026-10-03", { scenario: "expense_purchase", lines: [{ name: "Bakım", unit: "Adet", qty: "1", unitPrice: "250", vatRate: 20, expenseCode: "repair" }], payment: odeme({ dueDate: "2026-12-13" }) });
  F.iadeAlis = await alis("alıştan iadenin aslı", T.iade, 35, "2026-10-03", { lines: [{ itemId: iadeMal, name: "İade Edilen Mal", unit: "Koli", qty: "8", unitPrice: "72,5", vatRate: 10 }], payment: odeme({ dueDate: "2026-12-14" }) });
  F.eskiAlis = await alis("eski alış", T.mal, 36, "2026-10-04", { lines: [{ itemId: fiyatMal, name: "Fiyatı Artan Mal", unit: "Koli", qty: "10", unitPrice: "60", vatRate: 20 }], payment: odeme({ dueDate: "2026-12-16" }) });
  await alis("yeni alış", T.mal, 37, "2026-10-06", { lines: [{ itemId: fiyatMal, name: "Fiyatı Artan Mal", unit: "Koli", qty: "10", unitPrice: "80", vatRate: 20 }], payment: odeme({ dueDate: "2026-12-17" }) });
  const kalemi = async (id, seq = 0) => (await must("fatura", api.get(`${W}/invoices/${id}`))).lines[seq].id;
  F.iade = await kes("satıştan iade", { kind: "sale_return", accountId: C.iade, originalId: F.iadeAsil, number: "MUS-IADE-5", issueDate: "2026-10-05", ...ustBilgi(40, "2026-10-05"), lines: [{ originLineId: await kalemi(F.iadeAsil), qty: "1,125" }, { originLineId: await kalemi(F.iadeAsil, 1), qty: "2" }], payment: odeme({ cash: [{ amount: "44,4", method: "bank", bankAccountId: banka2, lineKey: "i1" }] }) });
  F.iadeNosuz = await kes("satıştan iade, numarasız", { kind: "sale_return", accountId: C.iade, originalId: F.iadeAsil, issueDate: "2026-10-06", ...ustBilgi(41, "2026-10-06"), lines: [{ originLineId: await kalemi(F.iadeAsil), qty: "0,25" }], payment: odeme() });
  F.alisIade = await kes("alıştan iade", { kind: "purchase_return", accountId: T.iade, originalId: F.iadeAlis, issueDate: "2026-10-06", paperNo: "KGT-42", ...ustBilgi(42, "2026-10-06"), lines: [{ originLineId: await kalemi(F.iadeAlis), qty: "3" }], payment: odeme({ cash: [{ amount: "33,3", method: "cash", lineKey: "ai1" }] }) });

  // Durumlar.
  await must("mahsup", api.post(`${W}/invoices/${F.mahsupSatis}/offsets`, { counterType: "invoice", counterId: F.mahsupAlis, amount: "123,45", date: "2026-10-06", note: "Karşılıklı" }));
  await must("şüpheliye al", api.post(`${W}/accounts/${C.supheli}/doubtful`, { amount: 960, date: "2026-10-07", reason: "other", note: "Ödemiyor" }));
  tick();
  const borcKarti = await must("Mevcut Borç kartı", api.post(`${W}/plans`, { accountId: C.borckart, name: "Mevcut Borç Kartı", total: "900", registeredOn: "2026-10-03", mode: "auto", count: 3, firstDue: "2026-11-10", coversBalance: true }));
  await must("tekrar emri", api.post(`${W}/invoices/${F.tekrar}/repeat`, { everyMonths: 2, nextDate: "2026-10-07", untilDate: "2027-06-07" }));
  // Taksit kartı elle değiştirilmiş: 2. taksitin vadesi ve tutarı, 3. taksitin tutarı.
  const elleKart = row("SELECT plan_id AS p FROM invoices WHERE id = ?", F.elle).p;
  const taksitler = (await must("kart", api.get(`${W}/plans/${elleKart}`))).items;
  await must("taksit düzelt", api.put(`${W}/plans/${elleKart}/items/${taksitler[1].id}`, { dueDate: "2026-12-29", amount: "300", rowVersion: taksitler[1].rowVersion }));

  // Taksit kartı elle değiştirilip kapatılmış (Borçta Kalsın): dokunmadan kaydetmek kartı yeniden açmaz, elle verilen vade ve açıklama durur (S-256-4).
  const kapaliKart = row("SELECT plan_id AS p FROM invoices WHERE id = ?", F.kapaliKart).p;
  const kapaliTaksit = (await must("kart", api.get(`${W}/plans/${kapaliKart}`))).items[1];
  await must("taksit düzelt", api.put(`${W}/plans/${kapaliKart}/items/${kapaliTaksit.id}`, { dueDate: "2026-12-28", note: "söz verdi", rowVersion: kapaliTaksit.rowVersion }));
  const { totals: kapaliToplam } = await must("kart", api.get(`${W}/plans/${kapaliKart}`));
  await must("Kartı Kapat", api.put(`${W}/plans/${kapaliKart}`, { status: "closed", closeRemaining: kapaliToplam.remaining }));

  // Taslaklar: formun gönderdiği gövdeyle (POST status: draft).
  const TASLAK = {};
  const taslakOdeme = odeme({ cash: [{ amount: "12,34", method: "bank", bankAccountId: banka2, lineKey: "d1" }], cheques: [{ instrument: "note", amount: "56,78", dueDate: "2027-02-03", serialNo: "TS-1", bank: "Halkbank", drawer: "Taslak Keşidecisi", bankAccountId: "" }], dueDate: "2027-01-05", installments: { count: "3", firstDue: "", everyMonths: "1" } });
  TASLAK.satis = await satis("satış taslağı", C.acik, 50, "2026-10-04", { status: "draft", scenario: "goods_sale", lines: dolu, discountRate: "4,4", payment: taslakOdeme });
  TASLAK.taksit = await satis("taksitli taslak", C.acik, 51, "2026-10-04", { status: "draft", lines: kalem("777,77"), payment: odeme({ rest: "installments", dueDate: "", installments: { count: "7", firstDue: "2026-12-17", everyMonths: "3" } }) });
  TASLAK.makbuz = await satis("makbuz taslağı", C.acik, 52, "2026-10-04", { status: "draft", scenario: "smm", stoppageRate: "20", despatchNo: "", despatchDate: "", lines: [{ name: "Vekâlet", unit: "Adet", qty: "1", unitPrice: "3333,33", vatRate: 20 }], payment: odeme({ dueDate: "2027-01-06", installments: { count: "3", firstDue: "", everyMonths: "1" } }) });
  TASLAK.alis = await alis("alış taslağı", T.gider, 53, "2026-10-04", { status: "draft", scenario: "expense_purchase", vatPeriod: "2027-01", stoppageRate: "10", lines: [{ name: "Reklam", unit: "Adet", qty: "2", unitPrice: "88,8888", vatRate: 20, expenseCode: "insurance", description: "Afiş" }], payment: odeme({ cash: [{ amount: "9,99", method: "card", bankAccountId: kart2, lineKey: "da1" }], dueDate: "2027-01-07", installments: { count: "3", firstDue: "", everyMonths: "1" } }) });
  TASLAK.iade = await kes("iade taslağı", { status: "draft", kind: "sale_return", scenario: "sale_return", accountId: C.iade, originalId: F.iadeAsil, number: "MUS-IADE-9", issueDate: "2026-10-07", ...ustBilgi(54, "2026-10-07"), lines: [{ originLineId: await kalemi(F.iadeAsil, 3), qty: "1" }], payment: odeme({ cash: [{ amount: "5,55", method: "cash", lineKey: "di1" }], dueDate: "", installments: { count: "3", firstDue: "", everyMonths: "1" } }) });
  TASLAK.ileri = await satis("ileri tarihli taslak", C.acik, 55, "2026-10-19", { status: "draft", lines: kalem("66,66"), payment: odeme({ dueDate: "2027-01-08", installments: { count: "3", firstDue: "", everyMonths: "1" } }) });
  TASLAK.tekrar = row("SELECT last_invoice_id AS id FROM invoice_repeats WHERE template_id = ?", F.tekrar)?.id || "";

  let ctx = await oturumAc("admin", ADMIN_PASSWORD);

  // ---------- 1) Kesilmiş faturanın Düzenle'si ----------
  const A = "fatura-duzenle";
  const belgeler = [
    ["açık hesap: kesirli stoklu, tevkifatlı, istisnalı, iskontolu kalemler; vade 23.11", "acik"], ["KDV dahil, zor yuvarlama; vade 24.11", "dahil"], ["vadesi geçmiş, kısmen tahsil edilmiş", "gecmis"], ["vadesi fatura günü (carinin vade günü 30)", "gunu"],
    ["vade günü 30, elle verilmiş vade 05.12", "gun30"], ["peşin nakit (tamamı ödenmiş)", "nakit"], ["bir kısmı havale + nakit, kalanı açık", "havale"], ["POS, 3 taksit, provizyon ve son 4 hane", "pos"], ["alınan çek + senet, kalanı açık", "evrak"], ["bir kısmı peşin, kalanı taksitli", "taksit"],
    ["taksit kartı elle değiştirilmiş", "elle"], ["taksit kartı kapatılmış", "kapaliKart"], ["serbest meslek makbuzu", "smm"], ["makbuz: gerçek kişi, stopajsız", "smmKisi"], ["fiyat farkı", "fiyatFarki"], ["mal alışı: KDV dönemi, havale + açık", "alis"], ["gider alışı: stopaj, kredi kartı + açık", "gider"], ["verilen çek + senet", "verilen"],
    ["satıştan iade: havaleyle kısmi ödeme", "iade"], ["satıştan iade: müşteri numara vermemiş", "iadeNosuz"], ["alıştan iade: nakit", "alisIade"], ["mahsup edilmiş satış", "mahsupSatis"], ["mahsup edilmiş alış", "mahsupAlis"], ["şüpheliye alınmış", "supheli"], ["Mevcut Borç kartının içinde", "borckart"],
    ["tekrarlanan faturanın şablonu", "tekrar"],
  ];
  for (const [baslik, key] of belgeler) await step(A, baslik, () => ikiKez(F[key]));
  // S-255-12 = A (2.5.5): düzenlenen fatura yerinde kalır; bağsız 90 ilk faturada durur.
  await step(A, "aynı gün aynı vadeli iki faturadan ilki, bağsız tahsilat onda", () => ikiKez(F.sira1));
  await step(A, "portföyden ciro: çek formda görünür", () =>
    ikiKez(F.ciro, { ek: (tur, kutu) => ok(/PRT-1/.test(kutu.odemeYazi) && /949,75/.test(kutu.kalanYazi), `${tur}: S-258-16 = A: ciro edilen çek (PRT-1, 250,25) formda işaretli, kalan 949,75: '${kutu.odemeYazi.slice(0, 160)}'`) }));

  await step(A, "stoğu zaten eksi olan ürün: değişiklik yokken 'Stok Eksiye Düşecek' sorulmaz", () => ikiKez(F.eksi)); // 2.5.8 T1-22

  await step(A, "aynı günün Kasa sırası: satırların yürüyen bakiyesi", async () => {
    // S-255-12 = A (2.5.5): yeniden kaydedilen nakit satır günün içindeki yerini korur; yürüyen bakiyeler değişmez.
    for (const tur of ["1. kayıt", "2. kayıt"]) {
      tick();
      const once = await hal();
      await faturaKarti(F.nakit);
      await duzenleAc();
      const neden = await kaydet(tur);
      ok(neden === "", `${tur}: kaydedildi${neden ? ` — ${neden}` : ""}`);
      const sayi = farkSatirlari(fark(once.sayi, (await hal()).sayi, { izin: {} }));
      ok(sayi.length === 0, `${tur}: Kasa'nın aynı günkü satır sırası değişmedi (${sayi.length} fark): ${sayi.join(" · ")}`);
    }
  });

  // ---------- 2) Kayıttan sonra başka yerde değişen bilgi: Düzenle geri almamalı ----------
  const D = "fatura-duzenle-sonradan-degisen";
  await step(D, "çek kartında düzeltilmiş vade, no, banka, keşideci ve not", async () => {
    const evrak = row("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", F.cekduzelt);
    tick();
    await must("çek düzelt", api.put(`${W}/cheques/${evrak.id}`, { dueDate: "2026-12-30", serialNo: "CK-YENİ", bank: "Yeni Banka", drawer: "Doğru Keşideci", note: "Çek notu" }));
    await ikiKez(F.cekduzelt, {
      ilk: {
        neden: "faturadaki kopya, çek kartında düzeltilmiş çeke uyar (cari hareketinin açıklaması çek düzeltilirken yenilendi)",
        db: [/^invoices\.payment_json: .*"Eski Banka","dueDate":"2026-12-15".*"CK-ESKİ".* → .*"Yeni Banka","dueDate":"2026-12-30".*"CK-YENİ"/],
      },
    });
  });
  await step(D, "eski alış düzenlenince ürünün son alış fiyatı", async () => {
    tick();
    const now = row("SELECT unit_price AS p FROM stock_items WHERE id = ?", fiyatMal).p;
    ok(now === 80, `kurulum: son alış 80 (06.10); düzenlenen alış 60 (04.10): ${now}`);
    await ikiKez(F.eskiAlis);
  });
  await step(D, "carinin adresi değişti: Düzenle ile kaydedilen belge adresi karttan alır", async () => {
    tick();
    await must("cari düzelt", api.put(`${W}/accounts/${C.degisen}`, { name: "Değişen Müşteri", type: "customer", address: "Yeni Adres 99", city: "İzmir" }));
    const eski = JSON.parse(row("SELECT party_json AS p FROM invoices WHERE id = ?", F.degisen).p);
    const yeni = row("SELECT address, city FROM accounts WHERE id = ?", C.degisen);
    ok(eski.address === "Eski Adres 1" && yeni.address === "Yeni Adres 99", `kurulum: belgede '${eski.address}', cari kartında '${yeni.address}'`);
    // S-258-48 = A: vergi no'su olmayan müşteride de Düzenle ile kaydedilen belge adı ve adresi karttan alır (2.5.7'de eski adres kalırdı).
    await ikiKez(F.degisen, { ilk: { neden: "S-258-48 = A: belgenin adı ve adresi cari kartından yenilenir", db: [/^invoices\.party_json: .*"address":"Eski Adres 1","city":"Ankara".* → .*"address":"Yeni Adres 99","city":"İzmir"/] } });
  });
  await step(D, "ürünün alış fiyatı değişti: eski satışın maliyeti", async () => {
    const urunRow = await must("ürün", api.get(`${W}/stock/${kg}`));
    tick();
    await must("ürün düzelt", api.put(`${W}/stock/${kg}`, { ...urunRow, unitPrice: "21,75", note: "yeni fiyat" }));
    // Bozulan veri sonraki adımlara taşmasın (her adım yalnız kendi kuralını ölçer).
    try {
      await ikiKez(F.degisen);
    } finally {
      await must("ürün geri", api.put(`${W}/stock/${kg}`, { ...(await must("ürün", api.get(`${W}/stock/${kg}`))), unitPrice: "11,25", note: "eski fiyat" }));
    }
  });
  // BİLEREK: routes/invoices.mjs (sendWouldContact iletisi) "bu faturayı Düzenle ile yeniden kaydedip gönderin (belge alıcı bilgisini kaydedildiği anki cari kartından alır)" — yalnız party_json serbest.
  await step(D, "VKN'li carinin adresi değişti: Düzenle alıcı bilgisini cari kartından yeniler, başka bilgi değişmez", async () => {
    tick();
    await must("cari düzelt", api.put(`${W}/accounts/${C.vknli}`, { name: "Vergi Numaralı Müşteri", type: "customer", taxNo: "1234567890", taxOffice: "Yeni Daire", address: "Yeni Adres 77", city: "İzmir" }));
    await ikiKez(F.vknli, { izin: { invoices: ["party_json"] } });
    ok(JSON.parse(row("SELECT party_json AS p FROM invoices WHERE id = ?", F.vknli).p).address === "Yeni Adres 77", "belgenin alıcı adresi cari kartından yenilendi");
  });
  await step(D, "verilen çekin hesabı ve vadesi çek kartında düzeltilmiş", async () => {
    const evrak = row("SELECT id FROM cheques WHERE invoice_id = ? AND instrument = 'cheque' AND deleted_at IS NULL", F.verilen);
    tick();
    await must("çek düzelt", api.put(`${W}/cheques/${evrak.id}`, { dueDate: "2027-01-21", serialNo: "VC-9", bankAccountId: banka1, note: "Verilen çek notu" }));
    await ikiKez(F.verilen, {
      ilk: {
        neden: "faturadaki kopya, çek kartında düzeltilmiş çeke uyar (cari hareketinin açıklaması çek düzeltilirken yenilendi)",
        db: [/^invoices\.payment_json: .*"dueDate":"2026-12-21".* → .*"dueDate":"2027-01-21"/],
      },
    });
  });
  await step(D, "havalenin hesabı ve satışın POS'u sonradan pasife alınmış", async () => {
    tick();
    for (const [label, url] of [["POS pasif", `${BANK}/pos/${kapananPos}/status`], ["hesap pasif", `${BANK}/accounts/${kapananHesap}/status`], ["kart pasif", `${BANK}/accounts/${kapananKart}/status`]]) await must(label, api.post(url, { status: "passive" }));
    await ikiKez(F.pasifSatis);
  });
  await step(D, "pasif POS'lu satışta başka POS seçilip kaydın POS'una geri dönülür", () =>
    ikiKez(F.pasifSatis, {
      // 2.5.8 T1-27: kaydın taksit sayısı geri gelir; önceden ilk taksit seçeneğine düşüyor, Kaydet reddediliyordu.
      ek: async tur => {
        const pos = `${inv} [data-pos-select]`;
        const taksit = () => page.$eval(`${inv} [data-pos-installments]`, node => node.value);
        const once = await taksit();
        ok((await page.inputValue(pos)) === kapananPos, `${tur}: kaydın POS'u seçili`);
        await page.selectOption(pos, pos2);
        await page.selectOption(`${inv} [data-pos-installments]`, once === "1" ? "3" : "1");
        await page.selectOption(pos, kapananPos);
        const sonra = await taksit();
        ok(sonra === once, `${tur}: geri dönünce taksit ${sonra} (kayıtta ${once})`);
      },
    }));
  await step(D, "verilen çekin, senedin ve kredi kartı ödemesinin hesabı sonradan pasife alınmış", () => ikiKez(F.pasifAlis));
  await step(D, "firmanın adresi değişti: kesilmiş belgenin satıcı bilgisi", async () => {
    tick();
    await must("firma düzelt", api.put(S, { seller: { ...FIRMA, address: "Yeni Firma Adresi 5" } }));
    // BİLİNEN (2.5.5'te kullanıcıya sorulur): Düzenle, kesilmiş belgedeki satıcı bilgisini de bugünkü firma bilgisiyle yeniler (iki eski karar farklı söylüyor).
    try {
      await ikiKez(F.fiyatFarki, { ilk: { bilinen: true, neden: "belgenin satıcı adresi bugünkü firma bilgisine döner", db: [/^invoices\.seller_json: \{"address":"Bağdat Cad\. 12".* → \{"address":"Yeni Firma Adresi 5"/] } });
    } finally {
      await must("firma geri", api.put(S, { seller: FIRMA }));
    }
  });
  await step(D, "tutarı azaltılmış faturada Mevcut Borç kartının kesim kaydı", async () => {
    await faturaKarti(F.borckart);
    await duzenleAc();
    await page.fill(`${inv} [data-l="0"][data-f="qty"]`, "2");
    await page.keyboard.press("Tab");
    await page.waitForTimeout(800);
    const neden = await kaydet("azaltma (hazırlık)");
    const p = JSON.parse(row("SELECT payment_json AS p FROM invoices WHERE id = ?", F.borckart).p);
    ok(!neden && p.editCuts?.length === 1, `kurulum: 900 → 600, kesim kaydı yazıldı ${neden}`);
    await ikiKez(F.borckart);
    ok(borcKarti !== null, "kart duruyor");
  });

  // ---------- 3) Faturayı başka yerden açan yollar ----------
  const Y = "fatura-acan-yollar";
  const cariKarti = async id => {
    await closeAll();
    await page.click('#hof-sidecard [data-action="accounts"]');
    await page.waitForSelector(`${MODAL} tr[data-account="${id}"], ${MODAL} [data-acc="${id}"], ${MODAL} [data-id="${id}"]`, { timeout: 15000 });
    await human();
    await page.click(`${MODAL} tr[data-account="${id}"], ${MODAL} [data-acc="${id}"], ${MODAL} [data-id="${id}"]`);
    await human();
  };
  await step(Y, "cari kartındaki fatura satırı", () =>
    ikiKez(F.havale, {
      ac: async () => {
        await cariKarti(C.pesin);
        await page.waitForSelector(`${MODAL} tr[data-open-invoice="${F.havale}"]`, { timeout: 15000 });
        await page.click(`${MODAL} tr[data-open-invoice="${F.havale}"] td:first-child`);
        await page.waitForSelector(`${inv} .hof-inv-pills`, { timeout: 15000 });
        await human();
      },
    }));

  await step(Y, "taksit kartındaki fatura bağlantısı", () =>
    ikiKez(F.taksit, {
      ac: async () => {
        const kart = row("SELECT plan_id AS p FROM invoices WHERE id = ?", F.taksit).p;
        await closeAll();
        await page.click('#hof-sidecard [data-action="plans"]');
        await page.waitForSelector(`.hof-plans-table tbody tr[data-plan="${kart}"]`, { timeout: 15000 });
        await human();
        await page.click(`.hof-plans-table tbody tr[data-plan="${kart}"]`);
        await page.waitForSelector(`${MODAL} [data-open-invoice="${F.taksit}"]`, { timeout: 15000 });
        await human();
        await page.click(`${MODAL} [data-open-invoice="${F.taksit}"]`);
        await page.waitForSelector(`${inv} .hof-inv-pills`, { timeout: 15000 });
        await human();
      },
    }));
  await step(Y, "Banka › POS İşlemleri'ndeki fatura bağlantısı", () =>
    ikiKez(F.pos, {
      ac: async () => {
        await closeAll();
        await page.click('#hof-sidecard [data-action="bank"]');
        await page.waitForSelector('.hof-bank-modal .hof-bank-tabs [data-tab="pos"]', { timeout: 15000 });
        await human();
        await page.click('.hof-bank-modal .hof-bank-tabs [data-tab="pos"]');
        await page.waitForSelector('.hof-bank-modal [data-pos-sub="sales"]', { timeout: 15000 });
        await page.click('.hof-bank-modal [data-pos-sub="sales"]');
        await page.waitForSelector(`.hof-bank-modal [data-open-invoice="${F.pos}"]`, { timeout: 15000 });
        await human();
        await page.click(`.hof-bank-modal [data-open-invoice="${F.pos}"]`);
        await page.waitForSelector(`${inv} .hof-inv-pills`, { timeout: 15000 });
        await human();
      },
    }));

  // ---------- 4) Taslaklar ----------
  const L = "taslak-kaydet";
  // BİLEREK: taslakta vade yazılmamışsa form, hesap yanıtındaki "Vade Günü"nden (17) Vade Tarihi'ni doldurur (hof-invoices.js calcOnce → dueDays; kesimde sunucu aynı günü verir) ve ödeme bölümünü formun
  // tam düzeniyle yazar. Kullanıcının yazdığı bilgi değişmez: beklenen, BOŞ alanların bu varsayılanlarla dolu hâlidir (dolu alan aynen kalmalı).
  const bosluklariDoldur = (once, id) => {
    const list = once.db.get("invoices").map(item => {
      if (item.id !== id) return item;
      const eski = JSON.parse(item.payment_json || "{}");
      const vade = new Date(Date.parse(`${item.issue_date}T12:00:00Z`) + 17 * 86_400_000).toISOString().slice(0, 10);
      return { ...item, payment_json: JSON.stringify({ cash: [], cheques: [], endorse: [], installments: { count: "3", firstDue: "", everyMonths: "1" }, ...eski, dueDate: eski.dueDate || vade }) };
    });
    once.db.set("invoices", list);
  };
  const taslakIki = async id => {
    for (const tur of ["1. kayıt", "2. kayıt"]) {
      tick();
      const once = await hal();
      bosluklariDoldur(once, id);
      await faturaKarti(id, "drafts");
      await page.click(`${inv} [data-act="edit"]`);
      await page.waitForSelector(`${inv} [data-act="save-draft"]`, { timeout: 15000 });
      await page.waitForTimeout(1100);
      const var_ = await kutuDenetle(tur, id);
      const p = JSON.parse(row("SELECT payment_json AS p FROM invoices WHERE id = ?", id).p || "{}");
      if (p.dueDate && p.rest !== "installments" && !/_return$/.test(row("SELECT kind FROM invoices WHERE id = ?", id).kind)) ok(var_["kalan.dueDate"] === p.dueDate, `${tur}: taslağın vadesi kutuda ${p.dueDate}: '${var_["kalan.dueDate"]}'`);
      if (p.cheques?.length) ok(var_["cheques0.drawer"] === p.cheques[0].drawer && var_["cheques0.dueDate"] === p.cheques[0].dueDate && var_["cheques0.bank"] === p.cheques[0].bank, `${tur}: taslağın evrakı kutularda`);
      if (tur === "1. kayıt") await shot(`taslak-${id.slice(0, 16)}`);
      await page.click(`${inv} [data-act="save-draft"]`);
      await page.waitForTimeout(1200);
      if (tur === "1. kayıt") await shot("taslak-kaydettikten-sonra");
      const hata = await text(`${inv} [data-form-error]`);
      ok(!hata, `${tur}: taslak kaydedildi${hata ? ` — ${hata}` : ""}`);
      if (hata) return;
      await human();
      await karsilastir(tur, once);
    }
  };
  for (const [baslik, key] of [["satış: havale + senet + vade", "satis"], ["taksitli satış", "taksit"], ["serbest meslek makbuzu", "makbuz"], ["gider alışı: KDV dönemi, stopaj, kredi kartı", "alis"], ["satıştan iade", "iade"], ["ileri tarihli", "ileri"], ["tekrarlanan faturadan doğmuş", "tekrar"]]) await step(L, baslik, () => taslakIki(TASLAK[key]));

  // ---------- 5) Fatura Ayarları ----------
  const G = "fatura-ayarlari";
  const ayarIki = async () => {
    for (const tur of ["1. kayıt", "2. kayıt"]) {
      tick();
      const once = await hal();
      await faturalar();
      await page.click(`${inv} [data-act="settings"]`);
      await page.waitForSelector(`${inv} [data-act="save-settings"]`, { timeout: 15000 });
      await human();
      const s = await must("ayar oku", api.get(S));
      const kutu = await page.evaluate(sel => Object.fromEntries([...document.querySelectorAll(`${sel} [data-s]`)].map(node => [node.dataset.s, node.type === "checkbox" ? node.checked : node.value])), inv);
      const kotu = [];
      for (const [key, value] of Object.entries(kutu)) {
        const [group, name] = key.split(".");
        const kayit = name ? s[group]?.[name] : s[group];
        const ayni = typeof kayit === "number" ? Math.abs(num(value) - kayit) < 1e-9 : typeof kayit === "boolean" ? value === kayit : String(value) === String(kayit ?? "");
        if (!ayni) kotu.push(`${key}: kutuda ${JSON.stringify(value)}, kayıtta ${JSON.stringify(kayit)}`);
      }
      ok(kotu.length === 0, `${tur}: her kutu kayıttaki değeri gösteriyor${kotu.length ? ` — ${kotu.join(" · ")}` : ""}`);
      await page.click(`${inv} [data-act="save-settings"]`);
      await page.waitForTimeout(1200);
      const hata = await text(`${inv} [data-form-error]`);
      ok(!hata, `${tur}: ayarlar kaydedildi${hata ? ` — ${hata}` : ""}`);
      if (hata) return;
      await karsilastir(tur, once);
    }
  };
  await step(G, "bütün alanlar dolu", async () => {
    await must("ayar", api.put(S, { seller: { ...FIRMA, firstName: "Dolu", familyName: "Alan" }, bookType: "balance", reportHeader: { signName: "Dokunmadan Market", mode: "full" }, series: { paper: "DKN", smm: "MKZ" }, start: { DKN2026: 41 }, defaults: { signatureArea: false } }));
    await ayarIki();
  });
  await step(G, "stopaj oranı kesirli (17,5)", async () => {
    await must("ayar", api.put(S, { defaults: { stoppageRate: 17.5 } }));
    await ayarIki();
  });
  await must("ayar geri", api.put(S, { seller: { ...FIRMA, firstName: "", familyName: "" }, defaults: { stoppageRate: 17 } }));

  // ---------- 5b) Teklif ve sipariş (2.5.8) ----------
  // Ayırt edici veri: varsayılanlar KDV 10, KDV dahil, 15 gün; belgelerde KDV 20 / 1, KDV hariç / dahil, 15'ten farklı geçerlilik, kesirli miktar ve dört haneli fiyat; ürünün fiyatı ve adı sonradan değişmiş.
  const O = `${W}/offers`;
  const tkf = `${MODAL} .hof-offers-modal`;
  const teklifBelgesi = async (label, body) => (await must(label, api.post(O, { issueDate: "2026-10-02", deliveryDate: "2026-11-19", paymentTerms: "Siparişte %30", deliveryTerms: "Montaj dahil", note: "İlk satır\nİkinci satır", ...body }))).id;
  const teklifKutulari = () =>
    page.evaluate(sel => {
      const out = {};
      for (const node of document.querySelectorAll(`${sel} input, ${sel} select, ${sel} textarea`)) {
        const d = node.dataset;
        const name = d.l !== undefined ? `kalem${d.l}.${d.f}` : d.p ? `alici.${d.p}` : d.f || (node.hasAttribute("data-acc-query") ? "cari" : "");
        if (name && name !== "allVat") out[name] = node.type === "checkbox" ? node.checked : node.value;
      }
      return out;
    }, tkf);
  const teklifIki = async (id, { izin = {} } = {}) => {
    for (const tur of ["1. kayıt", "2. kayıt"]) {
      tick();
      const once = await hal();
      await page.evaluate(value => void window.HOF.offers.open({ id: value }), id);
      await page.waitForSelector(`${tkf} [data-act="edit"]:not([disabled])`, { timeout: 15000 });
      await page.click(`${tkf} [data-act="edit"]`);
      await page.waitForSelector(`${tkf} .hof-inv-totals .is-total`, { timeout: 15000 });
      await human();
      const doc = row("SELECT * FROM trade_docs WHERE id = ?", id);
      const alici = JSON.parse(doc.party_json);
      const kutu = await teklifKutulari();
      const list = [["issueDate", doc.issue_date], ["deliveryDate", doc.delivery_date], ["paymentTerms", doc.payment_terms], ["deliveryTerms", doc.delivery_terms], ["note", doc.note], ["currency", doc.currency], ["pricesIncludeVat", Boolean(doc.vat_included)], ["discountRate", doc.discount_rate, "sayı"], ["alici.contact", alici.contact]];
      if (doc.kind === "offer") list.push(["validUntil", doc.valid_until]);
      if (doc.currency !== "TRY") list.push(["rate", doc.rate, "sayı"]);
      if (doc.account_id) list.push(["cari", alici.name]);
      else for (const key of ["name", "phone", "email", "address", "city", "district", "taxOffice", "taxNo"]) list.push([`alici.${key}`, alici[key]]);
      rows("SELECT * FROM trade_doc_lines WHERE doc_id = ? ORDER BY seq", id).forEach((line, i) => list.push([`kalem${i}.code`, line.code], [`kalem${i}.name`, line.name], [`kalem${i}.description`, line.description], [`kalem${i}.qty`, line.qty, "sayı"], [`kalem${i}.unit`, line.unit], [`kalem${i}.unitPrice`, line.unit_price, "sayı"], [`kalem${i}.discountRate`, line.discount_rate, "sayı"], [`kalem${i}.vatRate`, String(line.vat_rate)]));
      const kotu = list.filter(([key, beklenen, tip]) => (tip === "sayı" ? !(Math.abs(num(kutu[key]) - Number(beklenen)) < 1e-9) : String(kutu[key]) !== String(beklenen ?? ""))).map(([key, beklenen]) => `${key}: kutuda ${JSON.stringify(kutu[key])}, kayıtta ${JSON.stringify(beklenen)}`);
      ok(kotu.length === 0, `${tur}: ${list.length} kutu kayıttaki değeri gösteriyor${kotu.length ? ` — ${kotu.join(" · ")}` : ""}`);
      if (tur === "1. kayıt") await shot(`teklif-${doc.number}`);
      await page.click(`${tkf} [data-act="save"]`);
      await page.waitForSelector(`${tkf} .hof-offer-doc-lines, ${tkf} [data-form-error]:not(:empty)`, { timeout: 15000 });
      const hata = await text(`${tkf} [data-form-error]`);
      ok(!hata, `${tur}: kaydedildi${hata ? ` — ${hata}` : ""}`);
      if (hata) return;
      await human();
      await karsilastir(tur, once, { izin });
      await closeAll();
    }
  };
  const TK = "teklif-duzenle";
  const SK = "siparis-duzenle";
  const TA = "teklif-ayarlari";
  if (secili(TK) || secili(SK)) {
    const urun = await must("teklif ürünü", api.post(`${W}/stock`, { name: "Teklif Masası", code: "TM-1", unit: "Adet", unitPrice: 60, salePrice: 100, vatRate: 20, openingQty: 5 }));
    const kalemler = [{ itemId: urun.id, name: "Teklif Masası", unit: "Adet", qty: "2", unitPrice: "99,9925", discountRate: "7,5", vatRate: 20 }, { name: "Özel Ölçü", description: "240 × 90 cm", code: "OZ-9", unit: "M²", qty: "1,333", unitPrice: "1.250,50", vatRate: 1 }];
    const elle = await teklifBelgesi("elle teklif", { kind: "offer", validUntil: "2026-12-07", pricesIncludeVat: false, discountRate: "1,7", party: { name: "Elle Yazılan Ltd.", contact: "Selin Er", phone: "0532 111 22 33", email: "selin@ornek.test", address: "Sanayi Cad. 3", city: "Bursa", district: "Nilüfer", taxOffice: "Çekirge", taxNo: "1234567890" }, lines: kalemler });
    const suresiz = await teklifBelgesi("cariden, dövizli, süresiz", { kind: "offer", validUntil: "", accountId: C.acik, party: { contact: "Yetkili Kişi" }, currency: "USD", rate: "34,2575", pricesIncludeVat: true, lines: kalemler });
    const siparis = await teklifBelgesi("sipariş", { kind: "order", accountId: C.acik, party: { contact: "Depo" }, pricesIncludeVat: true, lines: kalemler });
    const dovizSiparis = await teklifBelgesi("kuru yazılmamış dövizli sipariş", { kind: "order", accountId: C.pesin, currency: "EUR", pricesIncludeVat: false, lines: kalemler });
    // Ürünün adı, fiyatı ve KDV'si belgeden sonra değişti: belge kendi yazdığını korur.
    await must("ürün değişti", api.put(`${W}/stock/${urun.id}`, { name: "Teklif Masası (Yeni)", code: "TM-1", unit: "Adet", unitPrice: 70, salePrice: 140, vatRate: 10 }));
    await step(TK, "elle yazılan alıcı, iskontolu, KDV hariç", () => teklifIki(elle));
    await step(TK, "cariden, dövizli, KDV dahil, süresiz", () => teklifIki(suresiz));
    await step(SK, "KDV dahil sipariş", () => teklifIki(siparis));
    await step(SK, "kuru yazılmamış dövizli sipariş", () => teklifIki(dovizSiparis));
  }
  await step(TA, "hazır geçerlilik süresi", async () => {
    await must("süre", api.put(`${O}/settings`, { validDays: 21 }));
    for (const tur of ["1. kayıt", "2. kayıt"]) {
      tick();
      const once = await hal();
      await page.evaluate(() => void window.HOF.offers.open({ kind: "offer" }));
      await page.click(`${tkf} [data-act="settings"]`);
      await page.waitForSelector(`${topSel} [name="validDays"]`);
      ok((await page.inputValue(`${topSel} [name="validDays"]`)) === "21", `${tur}: kutu kayıttaki süreyi gösteriyor`);
      await page.click(`${topSel} form button[type="submit"]`);
      await human();
      ok(!(await page.$(`${MODAL} [name="validDays"]`)), `${tur}: kaydedildi`);
      await karsilastir(tur, once);
      await closeAll();
    }
  });

  // ---------- 6) Yetkisi az kullanıcı ----------
  const K = "yetkisi-az-kullanici";
  if (secili(K)) {
    await ctx.close();
    const SIFRE = "Personel-2026!";
    const kisi = async (username, name, permissions) => {
      await must(`rol ${name}`, api.post("/api/admin/roles", { name, description: "", permissions }));
      const rol = (await must("roller", api.get("/api/admin/roles"))).custom.find(item => item.label === name);
      await must(`kullanıcı ${username}`, api.post("/api/admin/users", { username, name, role: rol.key, password: SIFRE, mustChangePassword: false }));
    };
    const TEMEL = ["records.edit", "accounts.view", "accounts.manage", "invoices.view", "invoices.manage"];
    await kisi("faturaci", "Yalnız Fatura", TEMEL);
    await kisi("faturabanka", "Fatura ve Banka Hareketi", [...TEMEL, "bank.move"]);
    // Banka Hareketi yetkisi var; Banka Görüntüleme, Kasa, Çek / Senet, Taksit yönetimi ve Stok yönetimi yok: göremediği bilgi silinmez.
    ctx = await oturumAc("faturabanka", SIFRE);
    for (const [baslik, key] of [["stoklu açık hesap satışı (Stok, Banka görüntüleme yok)", "acik"], ["havaleli satış (hesap listesini göremez)", "yetki"], ["POS'lu satış", "pos"], ["mal alışı: havale + açık", "alis"], ["gider: kredi kartı + açık", "gider"], ["satıştan iade: havale", "iade"]]) await step(K, baslik, () => ikiKez(F[key]));
    await ctx.close();
    // Yalnız fatura yetkisi: banka hesabına bağlı satır, evrak ve taksit kartı olan belgede kayıt açık nedenle durur; bilgi değişmez.
    ctx = await oturumAc("faturaci", SIFRE);
    await step(K, "yalnız fatura yetkisiyle açık hesap satışı", () => ikiKez(F.dahil));
    for (const [baslik, key] of [["havaleli satış", "yetki"], ["kredi kartlı gider", "gider"], ["çekli satış", "evrak"], ["taksitli satış", "yetkiTaksit"]]) {
      await step(K, `yalnız fatura yetkisiyle ${baslik}: kayıt durur, bilgi değişmez`, async () => {
        const once = await hal();
        await faturaKarti(F[key]);
        await duzenleAc();
        await shot(`yetki-${key}`);
        const ileti = await kaydet(baslik);
        ok(/yetki/i.test(ileti), `kayıt nedeniyle durdu: '${ileti}'`);
        await closeAll();
        await karsilastir("durduktan sonra", once);
      });
    }
  }
  const integrity = await must("Mutabakat Testi", api.get(`${W}/ledger/integrity`));
  ok(integrity.ok === true, `Mutabakat Testi temiz${integrity.ok ? "" : `: ${JSON.stringify(integrity.failures || []).slice(0, 300)}`}`);
  await ctx.close();
  await server.close();
  server = null;

  // ---------- 7) e-Belge açık: gönderilmemiş belge ve Entegratör Ayarları ----------
  const E = "entegrator-ayarlari";
  const B = "fatura-duzenle-ebelge";
  if (secili(E) || secili(B)) {
    server = await sunucu("ebelge", { edocEnabled: true, edocLive: true, esmmEnabled: true });
    await must("e-Belge ayarı", api.put(S, { seller: FIRMA, efatura: true, earsiv: true, esmm: true, series: { efatura: "DEF", earsiv: "DEA", esmm: "DES" }, defaults: { efaturaProfile: "TICARIFATURA", dueDays: 17, vatRate: 10 }, eView: { enabled: true, logo: false, banks: false, footer: false, stamp: false, stampEfatura: true }, eOptions: { balanceNote: true, paymentMeans: true, draftUpload: true }, integrator: { env: "live", username: "edmkullanici", password: "Gizli-Parola-1", senderAlias: "urn:mail:gb2@ornek.com", mailboxAlias: "urn:mail:pk2@ornek.com", autoSend: false, earchiveEmail: false, autoCheckUser: true } }));
    const alici = await cari("e-Arşiv Alıcısı", { taxNo: "10000000146", partyKind: "person", address: "Moda Cad. 3", district: "Kadıköy", city: "İstanbul", taxOffice: "", email: "alici@ornek.com" });
    const bekleyen = await kes("gönderilmemiş e-Belge", { scenario: "service_sale", accountId: alici, issueDate: "2026-10-02", pricesIncludeVat: false, ...ustBilgi(61, "2026-10-02"), lines: kalem("450,45"), payment: odeme({ dueDate: "2026-12-18" }), eSend: "later" });
    const makbuz = await kes("gönderilmemiş e-SMM", { scenario: "smm", accountId: alici, issueDate: "2026-10-03", pricesIncludeVat: false, ...ustBilgi(62, "2026-10-03"), despatchNo: "", despatchDate: "", stoppageRate: "0", lines: kalem("650,65"), payment: odeme({ dueDate: "2026-12-19" }), eSend: "later" });
    ctx = await oturumAc("admin", ADMIN_PASSWORD);
    await step(B, "Gönderilecekler'deki e-Arşiv faturası", () => ikiKez(bekleyen));
    await step(B, "Gönderilecekler'deki e-SMM", () => ikiKez(makbuz));
    await step(E, "beş sekmesi dolu", async () => {
      for (const tur of ["1. kayıt", "2. kayıt"]) {
        tick();
        const once = await hal();
        await faturalar();
        await page.click(`${inv} [data-act="integrator"]`);
        await page.waitForSelector(`${topSel} [data-integ-act="save"]`, { timeout: 15000 });
        const s = await must("ayar oku", api.get(S));
        const kutu = {};
        for (const tab of ["connection", "firm", "series", "view", "extras"]) {
          await page.click(`${topSel} [data-integ-tab="${tab}"]`);
          await human();
          Object.assign(kutu, await page.evaluate(sel => Object.fromEntries([...document.querySelectorAll(`${sel} [data-i], ${sel} [data-i-series]`)].filter(node => node.type !== "radio" || node.checked).map(node => [node.dataset.i || `series.${node.dataset.iSeries}`, node.type === "checkbox" ? node.checked : node.value])), topSel));
        }
        const kayit = { id: "edm", ...Object.fromEntries(["env", "username", "senderAlias", "mailboxAlias", "baseUrl", "autoSend", "earchiveEmail", "autoCheckUser"].map(key => [key, s.integrator[key]])), password: "", efatura: s.efatura, earsiv: s.earsiv, esmm: s.esmm, efaturaProfile: s.defaults.efaturaProfile, ...Object.fromEntries(Object.entries(s.eView).map(([key, value]) => [`view.${key}`, value])), ...Object.fromEntries(Object.entries(s.eOptions).map(([key, value]) => [`opt.${key}`, value])), ...Object.fromEntries(["efatura", "earsiv", "esmm"].map(key => [`series.${key}`, s.series[key]])) };
        const kotu = Object.entries(kayit).filter(([key, value]) => String(kutu[key] ?? "") !== String(value ?? "")).map(([key, value]) => `${key}: kutuda ${JSON.stringify(kutu[key])}, kayıtta ${JSON.stringify(value)}`);
        ok(kotu.length === 0, `${tur}: beş sekmenin her kutusu kayıttaki değeri gösteriyor${kotu.length ? ` — ${kotu.join(" · ")}` : ""}`);
        await page.click(`${topSel} [data-integ-act="save"]`);
        await page.waitForTimeout(1200);
        const hata = await text(`${topSel} [data-form-error]`);
        ok(!hata, `${tur}: kaydedildi${hata ? ` — ${hata}` : ""}`);
        await karsilastir(tur, once);
      }
    });
    await ctx.close();
    await server.close();
    server = null;
  }

  // ---------- 8) Yıl sonu devrinden sonra: asıl faturası arşivde olan iade ----------
  const V = "fatura-duzenle-devirli";
  if (secili(V)) {
    const { startTestServer, loginAdmin } = await imp("test/helpers.mjs");
    const { apiOf } = await imp("test/banka-210-ortak.mjs");
    const { K: KESIM, NOW: YENI_YIL } = await imp("test/fixtures/devir-d4b1-ortak.mjs");
    const { devirliKur } = await imp("test/fixtures/devir-d4a-yeni-yil.mjs");
    const eski = await startTestServer({ now: YENI_YIL });
    const eskiApi = apiOf(await loginAdmin(eski));
    const musteri = (await must("cari", eskiApi.post(`${W}/accounts`, { name: "Devirli Müşteri", type: "customer", registeredOn: "2026-09-01" }))).id;
    await must("fatura 2026", eskiApi.post(`${W}/invoices`, { scenario: "service_sale", accountId: musteri, issueDate: "2026-11-03", pricesIncludeVat: false, lines: [{ name: "Bakım", unit: "Saat", qty: "5", unitPrice: "111,11", discountRate: "1,5", vatRate: 0, exemptionCode: "351", description: "Kasım bakımı" }], payment: odeme({ dueDate: "2027-02-09" }) }));
    // Devrin ön denetimi: KDV'siz fatura (mahsup bekleyen ay yok) ve dönem sonucu sıfır (gider = 547,22 hizmet geliri).
    await must("kasa açılışı", eskiApi.post(`${W}/cash/opening`, { amount: "20.000", date: "2026-09-01" }));
    await must("dönem sonucu sıfır", eskiApi.post(`${W}/cash`, { kind: "out", amount: "547,22", date: "2026-12-30", description: "Dönem sonucu sıfırlama", force: true, similarOk: true }));
    const devirli = await devirliKur({ server: eski, api: eskiApi }, { K: KESIM, now: YENI_YIL }).catch(error => {
      throw new Error(String(error.message).slice(0, 6000));
    });
    await eski.close();
    server = devirli.server;
    app = devirli.server.app;
    base = devirli.server.base;
    api = devirli.api;
    const aday = (await must("iade edilebilir", api.get(`${W}/invoices/returnable?side=sale&q=${encodeURIComponent("Devirli")}`))).invoices[0];
    const asil = await must("arşivdeki fatura", api.get(`${W}/invoices/${encodeURIComponent(aday.id)}`));
    ok(Boolean(asil.archiveYear), `kurulum: asıl fatura arşivde (${asil.archiveYear})`);
    const iade = await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: asil.accountId, originalId: aday.id, number: "MUS-DVR-1", issueDate: String(new Date(app.config.now()).toISOString()).slice(0, 10), issueTime: "08:08", orderNo: "SIP-DVR", orderDate: "2026-12-30", note: "Devirli iade", lines: [{ originLineId: asil.lines[0].id, qty: "2" }], payment: odeme({ cash: [{ amount: "12,12", method: "cash", lineKey: "v1" }] }), force: true }));
    ctx = await oturumAc("admin", ADMIN_PASSWORD);
    await step(V, "arşivdeki faturaya satıştan iade", async () => {
      for (const tur of ["1. kayıt", "2. kayıt"]) {
        const once = await hal();
        await faturaKarti(iade.id);
        await duzenleAc();
        await kutuDenetle(tur, iade.id);
        const neden = await kaydet(tur);
        ok(neden === "", `${tur}: kaydedildi${neden ? ` — ${neden}` : ""}`);
        if (neden) return;
        await karsilastir(tur, once);
      }
    });
    await ctx.close();
  }
} catch (error) {
  failed += 1;
  console.log(`✗ beklenmeyen hata: ${error.stack || error.message}`);
  if (page) await shot("hata");
} finally {
  ok(errors.length === 0, `sayfa hatası yok${errors.length ? `: ${errors.slice(0, 5).join(" | ")}` : ""}`);
  console.log("\nÖZET (adım · belge · sonuç · sn)");
  for (const { adim, title, kirmizi, sn } of ozet) console.log(`  ${kirmizi.length ? "KIRMIZI" : "yeşil  "} ${adim} · ${title} · ${sn} sn`);
  console.log(`\n${failed ? "✗" : "✓"} senaryo-dokunmadan-fatura: ${passed} geçti, ${failed} kaldı`);
  await browser.close();
  if (server) await server.close();
  rmSync(root, { recursive: true, force: true });
  process.exitCode = failed ? 1 : 0;
}
