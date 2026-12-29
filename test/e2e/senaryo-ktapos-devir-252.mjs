// 2.5.2 KTA-POS — EKRAN: kısmi aktarımlı taksitli POS tahsilatı ve faturanın kartla peşin kısmı olan dosyada Yıl Sonu Devri (S-KTAX-1 = A; görev metni docs/devir/2.5.2-DEVAM/ktapos-istem.txt).
// Akış: banka POS'u (%2,5 tek çekim / %3,5 üç taksit) — 15.10 cari tahsilatı 1.200 TL 3 taksit (20.11 ve 20.12'de iki taksit bankaya geçer, 15.01.2027 taksiti bekler) + 30.12 fatura
//   1.000 TL, 600'ü kartla peşin (valör 04.01) → Yönetim › Yıl Sonu Devri → Ön Denetim (bekleyen POS için DURDURUR YOK) → Ön İzleme: Devir Raporu'nun "Bekleyen POS"
//   bölümü (POS başına brüt / komisyon / net, valör aralığı, alt TOPLAM; ekran satırları = API satırları; görünüm komşu bölümle aynı — ders 57) → Onay → Devir → kalıcı Devir Raporu'nda
//   aynı bölüm → 15.01.2027 bankaya geçiş → 108 sıfır, Mutabakat yeşil, cari bakiyeleri devir öncesiyle aynı.
// Sayılar API'den (ders 3); onay kodu klavyeyle (ders 12); yeni düğme / kutu YOK (bölüm var olan tablonun satırları — ders 57: hesaplanmış stil komşu satırla karşılaştırılır).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? (a) Kısmi kaydın bütününü (1.200) yazan kod: Brüt 1.000 yerine 1.600 → kırmızı. (b) ≤K bankaya geçmiş taksitlerin komisyonunu da sayan kod:
//   Komisyon 29 yerine 57 → kırmızı. (c) Valörü bütün taksitlerden alan kod: aralık 16.11.2026'dan başlar → kırmızı. (d) Bölümü yalnız API'de üretip ekranda göstermeyen / ayrı biçimde
//   gösteren kod: ekran satırları ≠ API satırları ya da stil farkı → kırmızı. (e) Faturanın peşin izini yeni yılda faturaya bağlı bırakan kod: F'nin bakiyesi 400 ≠ → kırmızı.
// Tarihler: sunucu ve tarayıcı saati sahte (ders 13). Lisans servisi yok (ders 30).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-ktapos-devir-252.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri için)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-ktapos-devir-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const K = "2026-12-31";
const BANK = "/api/workspace/bank";
const DEVIR_ISO = "2027-01-02T10:00:00+03:00";
const SECTION = "Bekleyen POS";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-ktapos-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

// Servis yöneticisi benzetimi (senaryo-kta-x-pos-devir-252 ile aynı): yeniden başlatma isteğinde uygulama kapanır, aynı klasörlerle aynı kapıda açılır; saat options.now'dan.
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: "2026-10-01T10:00:00+03:00", fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcd43" } };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    restarts += 1;
    await app.close();
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR", deviceScaleFactor: 1 });
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const page = await context.newPage();
page.setDefaultTimeout(20000);
const setClock = async iso => {
  app.config.now.set(iso);
  await withRealDate(() => page.clock.setFixedTime(new Date(iso)));
};
await withRealDate(() => page.clock.install({ time: new Date(options.now.time) }));
await withRealDate(() => page.clock.setFixedTime(new Date(options.now.time)));
const MODAL = ".hof-modal-backdrop.is-visible";
const api = (method, url, body) =>
  page.evaluate(
    async ([method, url, body]) => {
      const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => null);
      return { status: res.status, data: json && "ok" in json ? (json.data ?? json) : json };
    },
    [method, url, body],
  );
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const text = sel => page.$eval(sel, node => node.innerText.replace(/\s+/g, " ").trim()).catch(() => "");
const shot = name => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
const minor = value => Math.round(Number(value || 0) * 100);
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));

/** Raporun ekrandaki satırları (host içindeki ilk tablo) — bölüm adına göre; her satır hücre metinleri + hesaplanmış stil. */
const screenRows = host =>
  page.$$eval(`${host} [data-devir-rapor] tbody tr`, rows =>
    rows.map(row => {
      const cells = [...row.cells];
      const style = getComputedStyle(cells[2] || row);
      const num = getComputedStyle(cells[3] || row);
      return {
        cells: cells.map(cell => cell.innerText.replace(/\s+/g, " ").trim()),
        total: row.classList.contains("hof-rc-total"),
        // Yükseklik metnin uzunluğuna bağlı (sarılma) — yerine satır aralığı ve hücre iç boşluğu karşılaştırılır.
        style: { font: style.fontFamily, size: style.fontSize, weight: style.fontWeight, lineHeight: style.lineHeight, pad: `${style.paddingTop} ${style.paddingBottom}`, border: style.borderBottomWidth, numAlign: num.textAlign, numFont: num.fontFamily, numSize: num.fontSize, numWeight: num.fontWeight },
      };
    }),
  );
/** Bölümün ekran satırları API satırlarıyla aynı mı + görünüm (ders 57): bölümün satırı Modüller'in satırıyla, TOPLAM satırı Hesaplar'ın TOPLAM satırıyla aynı stil. */
async function checkSection(host, rapor, label) {
  const apiRows = rapor.rows.filter(row => row[0] === SECTION);
  const all = await screenRows(host);
  const mine = all.filter(row => row.cells[0] === SECTION);
  ok(apiRows.length === 6 && JSON.stringify(mine.map(row => row.cells)) === JSON.stringify(apiRows.map(row => row.map(String))), `${label}: ekran satırları = API satırları (${mine.length} / ${apiRows.length})`);
  const plain = mine.find(row => !row.total);
  const total = mine.find(row => row.total);
  const neighbour = all.find(row => row.cells[0] === "Modüller" && !row.total);
  const neighbourTotal = all.find(row => row.cells[0] === "Hesaplar" && row.total);
  ok(Boolean(plain && neighbour) && JSON.stringify(plain.style) === JSON.stringify(neighbour.style), `${label} (ders 57): bölüm satırı Modüller satırıyla aynı görünüm ${JSON.stringify(plain?.style)} / ${JSON.stringify(neighbour?.style)}`);
  ok(Boolean(total && neighbourTotal) && JSON.stringify(total.style) === JSON.stringify(neighbourTotal.style), `${label} (ders 57): TOPLAM satırı Hesaplar'ın TOPLAM satırıyla aynı görünüm ${JSON.stringify(total?.style)} / ${JSON.stringify(neighbourTotal?.style)}`);
  return mine.map(row => row.cells);
}
/** Bölümün ilk satırını görünür alana getirip ekran görüntüsü. */
async function sectionShot(host, name) {
  await page.evaluate(([host, section]) => {
    const row = [...document.querySelectorAll(`${host} [data-devir-rapor] tbody tr`)].find(tr => tr.cells[0]?.innerText.trim() === section);
    row?.scrollIntoView({ block: "center" });
  }, [host, SECTION]);
  await page.waitForTimeout(300);
  await shot(name);
}

try {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  // Para kayıtları programın API'sinden (sayfanın içinden, oturumla) — kabul testinin (test/devir-ktapos) dünyasının banka POS'lu yalın hâli.
  await api("POST", `${BANK}/setup/dismiss`, {});
  const z = (await must("Ziraat", api("POST", `${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  await must("banka POS", api("POST", `${BANK}/pos`, { name: "Ziraat POS", bankAccountId: z, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }] }));
  const terminals = (await must("POS listesi", api("GET", `${BANK}/pos`))).pos || (await must("POS listesi", api("GET", `${BANK}/pos`))).terminals || [];
  const posId = (terminals.find(row => row.name === "Ziraat POS") || {}).id;
  const t = (await must("cari T", api("POST", "/api/workspace/accounts", { name: "Taksitli Müşteri", type: "customer" }))).id;
  await must("borç T", api("POST", `/api/workspace/accounts/${t}/entries`, { kind: "debt", amount: "9000", date: "2026-10-01", note: "Hizmet", similarOk: true }));
  await setClock("2026-10-15T10:00:00+03:00");
  await must("taksitli 1.200", api("POST", `/api/workspace/accounts/${t}/entries`, { kind: "in", amount: "1200", date: "2026-10-15", note: "POS", method: "card", posId, posInstallments: 3, similarOk: true }));
  for (const day of ["2026-11-20", "2026-12-20"]) {
    await setClock(`${day}T23:00:00+03:00`);
    await must(`aktarım ${day}`, api("POST", `${BANK}/settle`, {}));
  }
  await setClock("2026-12-30T10:00:00+03:00");
  const f = (await must("cari F", api("POST", "/api/workspace/accounts", { name: "Fatura Müşterisi", type: "customer" }))).id;
  await must("fatura 1.000", api("POST", "/api/workspace/invoices", { kind: "sale", accountId: f, issueDate: "2026-12-30", dueDate: "2027-02-15", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { cash: [{ amount: 600, method: "card", posId, lineKey: "p1", posInstallments: 1 }], cheques: [], endorse: [], rest: "open" }, force: true }));
  await setClock("2026-12-31T23:00:00+03:00");
  await must("Aralık aktarımı", api("POST", `${BANK}/settle`, {}));
  const balOf = async id => minor((await must("cari", api("GET", `/api/workspace/accounts/${id}`))).totals.balance);
  const before = { t: await balOf(t), f: await balOf(f), net: (await must("POS", api("GET", `${BANK}/pos`))).stats?.netMinor || 0 };
  ok(before.t === 780000 && before.f === 40000, `ön koşul: cari bakiyeleri T 7.800 (9.000 − 1.200), F 400 (1.000 − 600) — ${before.t / 100} / ${before.f / 100}`);
  options.now = { time: DEVIR_ISO, fixed: true };
  await setClock(DEVIR_ISO);

  // ---------- Yönetim › Yıl Sonu Devri ----------
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-durum]");
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  ok((await page.$eval("#adm-devir [data-devir-kesim]", node => node.value)) === K, "Başlangıç: son işlem tarihi 31.12.2026");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('#adm-devir [data-devir-nedenler="durdurur"] .hof-devir-sayi'), null, { timeout: 60000 });
  const previewId = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hof-devir-sihirbaz") || "{}").previewId || "");
  const p1 = await must("ön izleme (API)", api("GET", `/api/admin/devir/preview/${encodeURIComponent(previewId)}`));
  const stopApi = p1.result?.onDenetim?.durdurur || [];
  const stopUi = await page.$$eval('#adm-devir [data-devir-nedenler="durdurur"] [data-devir-neden]', nodes => nodes.length);
  ok(stopApi.length === 0 && stopUi === 0, `Ön Denetim: durduran neden yok — kısmi aktarım ve fatura peşini artık durdurmaz (ekran ${stopUi} / API ${stopApi.map(item => item.kod).join(", ") || "0"})`);
  ok(!/Bankaya Geçmemiş POS/.test(await text("#adm-devir [data-devir-on-denetim]")), "Ön Denetim'de 'Bankaya Geçmemiş POS Tahsilatı' cümlesi YOK");
  await shot("01-on-denetim");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  await page.focus('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
  const p2 = await must("ön izleme raporu (API)", api("GET", `/api/admin/devir/preview/${encodeURIComponent(JSON.parse(await page.evaluate(() => sessionStorage.getItem("hof-devir-sihirbaz") || "{}")).previewId || previewId)}`));
  const shown = await checkSection("#adm-devir", p2.result.rapor, "Ön İzleme");
  ok(JSON.stringify(shown.map(row => row.slice(1, 4))) === JSON.stringify([
    ["Ziraat POS", "Brüt — Bankaya Geçmemiş, Yeni Yıla Taşınan Tahsilat (2 Tahsilat · Valör 04.01.2027–15.01.2027)", "1.000,00 TL"],
    ["Ziraat POS", "Komisyon — Kesim Gününe Kadar Yazılan (Yeni Yılda Ters Satırla Açılır)", "29,00 TL"],
    ["Ziraat POS", "Net — Bankaya Geçecek", "971,00 TL"],
    ["TOPLAM", "Bekleyen POS Brüt", "1.000,00 TL"],
    ["TOPLAM", "Bekleyen POS Komisyon", "29,00 TL"],
    ["TOPLAM", "Bekleyen POS Net", "971,00 TL"],
  ]), `Ön İzleme: bölüm sayıları — ${JSON.stringify(shown.map(row => row.slice(1, 4)))}`);
  await sectionShot("#adm-devir", "02-on-izleme-bekleyen-pos");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  await page.fill("#adm-devir [data-devir-onay-kod]", "");
  await page.click("#adm-devir [data-devir-onay-kod]");
  await page.keyboard.type("001", { delay: 60 });
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-sonuc]", { timeout: 240000 });
  const sonuc = await text("#adm-devir [data-devir-sonuc]");
  ok(/2026 yılı 31\.12\.2026 tarihinde devredildi/.test(sonuc), `Devir Tamamlandı (${sonuc.slice(0, 160)})`);
  ok(restarts === 1, `program bir kez yeniden başladı (${restarts})`);
  await shot("03-devir-tamam");

  // ---------- Kalıcı Devir Raporu (ölçülmüş) ----------
  // Devir Tamamlandı kartı kalıcı (ölçülmüş) Devir Raporu'nu kendisi açar.
  await page.waitForSelector('#adm-devir [data-devir-kalici-rapor] [data-devir-rapor]', { timeout: 60000 });
  const kalici = await must("kalıcı rapor (API)", api("GET", "/api/admin/devir/rapor?company=sirket-001&year=2026"));
  const kaliciRows = await checkSection("#adm-devir [data-devir-kalici-rapor]", kalici.rapor || kalici, "Kalıcı Devir Raporu");
  ok(JSON.stringify(kaliciRows.map(row => row.slice(1, 5))) === JSON.stringify(shown.map(row => row.slice(1, 5))), "Kalıcı Devir Raporu: bölümün kod / ad / arşiv / yeni yıl hücreleri ön izlemeyle aynı");
  await sectionShot("#adm-devir [data-devir-kalici-rapor]", "04-kalici-rapor-bekleyen-pos");

  // ---------- 15.01.2027: bankaya geçiş; sayılar ----------
  await setClock("2027-01-15T23:00:00+03:00");
  await must("Ocak aktarımı", api("POST", `${BANK}/settle`, {}));
  const whole = await must("defter", api("GET", "/api/workspace/ledger"));
  const b108 = minor(whole.trial.accounts.find(row => row.code === "108")?.balance);
  const b519 = minor(whole.trial.accounts.find(row => row.code === "519")?.balance);
  ok(b108 === 0 && b519 === 0, `yeni yıl 108 = 0, 519 = 0 — ${b108} / ${b519}`);
  const mut = await must("Mutabakat", api("GET", "/api/workspace/ledger/integrity"));
  ok(mut.ok === true, `Mutabakat Testi yeşil (${(mut.checks || []).filter(c => c.ok === false).map(c => c.code).join(", ") || "—"})`);
  ok((await balOf(t)) === before.t && (await balOf(f)) === before.f, `cari bakiyeleri devir öncesiyle aynı (POS izi tutar sayılmaz; peşin izi faturayı yeniden açmaz) — T ${(await balOf(t)) / 100}, F ${(await balOf(f)) / 100}`);
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-ktapos-devir-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
