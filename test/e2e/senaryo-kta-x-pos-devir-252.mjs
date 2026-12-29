// 2.5.2 KTA-X — EKRAN: K'de bankaya geçmemiş POS tahsilatı olan dosyada Yıl Sonu Devri (S-D4A11-2 = A — kullanıcı 04.12.2026 17:14 UTC; görev metni docs/devir/2.5.2-DEVAM/kta-x-istem.txt).
// Akış: banka POS'u (komisyon satışta, %2,5) + ödeme kuruluşu (komisyon aktarımda) AYNI dosyada; 30.12 iki POS tahsilatı (valör 04.01) → Yönetim › Yıl Sonu Devri → Başlat → Ön Denetim
//   (bekleyen POS için DURDURUR YOK; 'Bankaya Geçmemiş POS Tahsilatı' cümlesi yok) → Seçenekler → Ön İzleme → Onay → Devri Başlat → program yeniden başlar → Devir Tamamlandı →
//   yeni yılda Banka › POS: POS İşlemleri'nde 30.12 satışları brüt / komisyon devir öncesiyle AYNEN, POS Bekleyen (Net) aynı → saat 04.01 → Şimdi Aktar → 108 sıfır, Mutabakat yeşil.
// Sayılar veri tabanından / API'den (ders 3); insan hızı + klavye (ders 12: onay kodu klavyeyle); yeni düğme / kutu YOK (ders 57: yalnız görüntü).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? (a) 'pos-bekleyen' durdurmasını koruyan kod: Ön Denetim'de durduran neden > 0 ve İleri pasif → kırmızı. (b) POS kaydını yeni yıla
//   taşımayan (budayan) kod: yeni yılda POS İşlemleri'nde 30.12 satırları yok, POS Bekleyen 0 → kırmızı. (c) Açılışı NET tek satır yazan kod (seçenek B): Ocak 108 borcu net (1.180) ≠ brüt
//   (1.200 = 800 + 400; banka POS'unun ≤K komisyonu 20 ters satırda) → kırmızı. (d) Komisyonu iki kez yazan kod: aktarımdan sonra yeni yıl 653 ≠ 0 (banka POS'unun ≤K komisyonu 20 eski yılda; ödeme kuruluşunun
//   KDV'li komisyonu aktarımda sağlayıcı carisine kesinti, gideri sağlayıcının faturasıyla — devirsizde de aktarım günü 653 yazılmaz).
// Tarihler: sunucu ve tarayıcı saati sahte (ders 13): veri 01.11–31.12.2026, devir 02.01.2027 (valörden ÖNCE — kayıtlar devirde bekliyor), aktarım 04.01.2027. Lisans servisi yok (ders 30).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-kta-x-pos-devir-252.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri için)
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

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-kta-x-pos-devir-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const K = "2026-12-31";
const BANK = "/api/workspace/bank";
const DEVIR_ISO = "2027-01-02T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-kta-x-pos-"));
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));

// Servis yöneticisi benzetimi (senaryo-d5-devir-252 ile aynı): yeniden başlatma isteğinde uygulama kapanır, aynı klasörlerle aynı kapıda açılır; saat options.now'dan.
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: "2026-11-01T10:00:00+03:00", fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcd42" } };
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
/** Sunucu ve tarayıcı saati birlikte (sabit). */
const setClock = async iso => {
  app.config.now.set(iso);
  await withRealDate(() => page.clock.setFixedTime(new Date(iso)));
};
await withRealDate(() => page.clock.install({ time: new Date(options.now.time) }));
await withRealDate(() => page.clock.setFixedTime(new Date(options.now.time)));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const bankWin = ".hof-bank-modal";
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
const tl = m => `${(m / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const errors = [];
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const openPos = async () => {
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.click('#hof-sidecard [data-action="bank"]');
  await page.waitForSelector(`${bankWin} [data-bank] .hof-bank-tabs`, { timeout: 15000 });
  await page.click(`${bankWin} .hof-bank-tabs [data-tab="pos"]`);
  await page.waitForSelector(`${bankWin} [data-pos-totals], ${bankWin} [data-pos-sub]`, { timeout: 15000 });
  await page.waitForTimeout(600);
};
const posSub = async sub => {
  await page.click(`${bankWin} [data-pos-sub="${sub}"]`);
  await page.waitForTimeout(900);
};
const salesRows = () =>
  page.$$eval(`${bankWin} tr[data-pos-sale]`, rows =>
    rows.map(row => ({ id: row.getAttribute("data-pos-sale"), cells: Object.fromEntries([...row.cells].map(cell => [cell.getAttribute("data-label") || "", cell.innerText.replace(/\s+/g, " ").trim()])) })),
  );

try {
  // ---------- Başlangıç: yönetici girişi, ilk veri ----------
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });

  // Para kayıtları programın API'sinden (sayfanın içinden, oturumla) — kabul testinin (test/devir-kta-x-pos) dünyasının yalın hâli.
  await api("POST", `${BANK}/setup/dismiss`, {});
  const z = (await must("Ziraat", api("POST", `${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const g = (await must("Garanti", api("POST", `${BANK}/accounts`, { bankName: "Garanti BBVA", name: "Garanti Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const provider = (await must("sağlayıcı", api("POST", "/api/workspace/accounts", { name: "Ödeme Kuruluşu A.Ş.", type: "supplier" }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }], ...extra });
  await must("banka POS", api("POST", `${BANK}/pos`, posBody("Ziraat POS", z)));
  await must("ödeme kuruluşu", api("POST", `${BANK}/pos`, posBody("Kuruluş POS", g, { providerKind: "payment_institution", tax: "vat_excl", providerAccountId: provider })));
  const terminals = (await must("POS listesi", api("GET", `${BANK}/pos`))).pos || (await must("POS listesi", api("GET", `${BANK}/pos`))).terminals || [];
  const posId = name => (terminals.find(row => row.name === name) || {}).id;
  const m = (await must("cari", api("POST", "/api/workspace/accounts", { name: "POS Müşterisi", type: "customer" }))).id;
  await must("borç", api("POST", `/api/workspace/accounts/${m}/entries`, { kind: "debt", amount: "5000", date: "2026-11-01", note: "Hizmet", similarOk: true }));
  await setClock("2026-12-30T10:00:00+03:00");
  for (const [amount, name] of [["800", "Ziraat POS"], ["400", "Kuruluş POS"]]) {
    await must(`POS ${amount}`, api("POST", `/api/workspace/accounts/${m}/entries`, { kind: "in", amount, date: "2026-12-30", note: "POS", method: "card", posId: posId(name), posInstallments: 1, similarOk: true }));
  }
  await setClock("2026-12-31T23:00:00+03:00");
  await must("Aralık aktarımı", api("POST", `${BANK}/settle`, {}));
  const salesBefore = (await must("POS işlemleri (devir öncesi)", api("GET", `${BANK}/pos/sales`))).sales.filter(row => row.date === "2026-12-30");
  const statsBefore = (await must("POS (devir öncesi)", api("GET", `${BANK}/pos`))).stats;
  // Devirsiz K bakiyesi: 108 = brüt 1.200 − banka POS'unun satış günü komisyonu 20 = 1.180 (ödeme kuruluşunun komisyonu aktarımda; POS Bekleyen (Net) bunu da düşer).
  const b108Before = minor((await must("defter (devir öncesi)", api("GET", "/api/workspace/ledger"))).trial.accounts.find(row => row.code === "108")?.balance);
  ok(b108Before === 118000, `ön koşul: devirsiz K'de 108 bakiyesi 1.180,00 — ${b108Before / 100}`);
  ok(salesBefore.length === 2 && statsBefore?.netMinor > 0, `ön koşul: K'de bankaya geçmemiş 2 POS tahsilatı, POS Bekleyen (Net) ${tl(statsBefore?.netMinor || 0)}`);
  const balBefore = (await must("cari", api("GET", `/api/workspace/accounts/${m}`))).totals.balance;
  ok(minor(balBefore) === 380000, `ön koşul: cari bakiyesi 3.800 (5.000 − 800 − 400) — ${balBefore}`);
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
  ok(stopApi.length === 0 && stopUi === 0, `Ön Denetim: durduran neden yok (ekran ${stopUi} / API ${stopApi.map(item => item.kod).join(", ") || "0"})`);
  const onDenetimText = await text("#adm-devir [data-devir-on-denetim]");
  ok(!/Bankaya Geçmemiş POS/.test(onDenetimText), "Ön Denetim'de 'Bankaya Geçmemiş POS Tahsilatı' cümlesi YOK");
  ok(!(await page.isDisabled("#adm-devir [data-devir-ileri]")), "İleri açık");
  const posPlan = p1.result?.plan?.newYear?.pos?.posBazinda || {};
  const planOf = id => posPlan[id] || {};
  ok(planOf(posId("Ziraat POS")).brutMinor === 80000 && planOf(posId("Ziraat POS")).komisyonMinor === 2000 && planOf(posId("Kuruluş POS")).brutMinor === 40000 && planOf(posId("Kuruluş POS")).komisyonMinor === 0, `ön izleme planı: POS başına brüt / ≤K komisyonu (${JSON.stringify(posPlan)})`);
  for (const line of await page.$$eval("#adm-devir [data-devir-neden]", nodes => nodes.map(node => node.innerText.replace(/\s*\n\s*/g, " | ").trim()))) console.log(`  [ekrandaki neden] ${line}`);
  await shot("01-on-denetim-pos-durdurmaz");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  await page.focus('#adm-devir input[name="devir-option"][value="borc-alacak"]');
  await page.keyboard.press("Enter");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="4"]');
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
  await shot("02-on-izleme");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  await page.fill("#adm-devir [data-devir-onay-kod]", "");
  await page.click("#adm-devir [data-devir-onay-kod]");
  await page.keyboard.type("001", { delay: 60 });
  await shot("03-onay");
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sonuc="tamam"], #adm-devir [data-devir-sonuc]', { timeout: 240000 });
  const sonuc = await text("#adm-devir [data-devir-sonuc]");
  ok(/2026 yılı 31\.12\.2026 tarihinde devredildi/.test(sonuc), `Devir Tamamlandı (${sonuc.slice(0, 160)})`);
  ok(restarts === 1, `program bir kez yeniden başladı (${restarts})`);
  await shot("04-devir-tamam");

  // ---------- Yeni yıl: Banka › POS ----------
  await withRealDate(() => page.clock.setFixedTime(new Date(DEVIR_ISO)));
  const traces = Number(app.store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role = 'pos'").n);
  ok(traces === 2, `veri tabanı: yeni yılda 2 POS izi satırı (devir_role 'pos') — ${traces}`);
  const jan = await must("Ocak mizanı", api("GET", "/api/workspace/ledger?from=2027-01-01&to=2027-01-31"));
  const r108 = jan.trial.accounts.find(row => row.code === "108") || {};
  ok(minor(r108.debit) === 120000 && minor(r108.balance) === b108Before, `Ocak 108: borç brüt 1.200,00 (800 + 400), bakiye = devirsiz K'deki 108 bakiyesi ${tl(b108Before)} — ${r108.debit} / ${r108.balance}`);
  await openPos();
  await posSub("sales");
  const rows = await salesRows();
  for (const before of salesBefore) {
    const row = rows.find(item => item.id === before.id);
    const brut = row?.cells?.["Brüt"] || "";
    const kom = row?.cells?.["Komisyon"] || "";
    ok(Boolean(row) && brut.includes(tl(before.grossMinor)) && kom.includes(tl(before.commissionMinor)), `POS İşlemleri (yeni yıl): ${before.posName} 30.12 brüt ${brut} / komisyon ${kom} — devir öncesi ${tl(before.grossMinor)} / ${tl(before.commissionMinor)}`);
  }
  await shot("05-yeni-yil-pos-islemleri");
  await posSub("calendar");
  const totals = await text(`${bankWin} [data-pos-totals]`);
  ok(totals.includes(`POS Bekleyen (Net) ₺${tl(statsBefore.netMinor)}`), `POS Bekleyen (Net) devir öncesiyle aynı: “${totals.slice(0, 120)}”`);
  ok(await page.$eval(`${bankWin} [data-pos-act="settle"]`, node => node.disabled), "valörden önce Şimdi Aktar pasif");
  await shot("06-yeni-yil-odeme-takvimi");

  // ---------- 04.01: bankaya geçiş ekrandan ----------
  await setClock("2027-01-04T10:00:00+03:00");
  await openPos();
  await posSub("calendar");
  ok(!(await page.$eval(`${bankWin} [data-pos-act="settle"]`, node => node.disabled)), "valör günü Şimdi Aktar etkin");
  await page.click(`${bankWin} [data-pos-act="settle"]`);
  await page.waitForTimeout(1500);
  const after = await must("POS (aktarımdan sonra)", api("GET", `${BANK}/pos`));
  ok((after.stats?.netMinor || 0) === 0, `POS Bekleyen 0 — ${after.stats?.netMinor}`);
  await shot("07-aktarim-sonrasi");
  const whole = await must("defter", api("GET", "/api/workspace/ledger"));
  const b108 = minor(whole.trial.accounts.find(row => row.code === "108")?.balance);
  const b653 = minor(whole.trial.accounts.find(row => row.code === "653")?.balance);
  ok(b108 === 0, `yeni yıl 108 = 0 — ${b108}`);
  // Banka POS'unun ≤K komisyonu 20 eski yılda (yeni yılda ters satırla 519'a); ödeme kuruluşunun KDV'li komisyonu aktarımda sağlayıcı carisine kesinti
  // (gideri sağlayıcının faturasıyla) → yeni yılda 653'e hiçbir şey yazılmaz. Komisyonu ikinci kez gidere yazan kod 653 ≠ 0 verir.
  ok(b653 === 0, `yeni yıl 653 = 0 (≤K komisyonu yeniden gidere yazılmaz) — ${b653 / 100}`);
  const mut = await must("Mutabakat", api("GET", "/api/workspace/ledger/integrity"));
  ok(mut.ok === true, `Mutabakat Testi yeşil (${(mut.checks || []).filter(c => c.ok === false).map(c => c.code).join(", ") || "—"})`);
  const balAfter = (await must("cari", api("GET", `/api/workspace/accounts/${m}`))).totals.balance;
  ok(minor(balAfter) === 380000, `cari bakiyesi yeni yılda da 3.800 (POS izi tutar sayılmaz) — ${balAfter}`);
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
console.log(`\nsenaryo-kta-x-pos-devir-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
