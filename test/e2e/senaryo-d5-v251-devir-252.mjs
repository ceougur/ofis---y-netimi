// 2.5.2 D5 TUR 1 — EKRAN, 2.5.1'DEN GELEN VERİ (kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"): veri v2.5.1'in GERÇEK koduyla, o sürümün API'sinden girilir
// (D5_V251=<v2.5.1 kökü>: git archive v2.5.1 client server package.json); sonra AYNI klasör yeni kodla açılır (göç) ve devir Yönetim › Yıl Sonu Devri ekranından yürünür.
// Veri: müşteri (Kasım + Aralık KDV'li satış, Aralık nakit tahsilat, Aralık'ta alınan ve vadesi Şubat 2027 olan 500,00 TL çek — portföyde, Ocak borcu), tedarikçi (Aralık KDV'li alış, açık), Kasım ve Aralık KDV mahsubu (v2.5.1'in kendi uçlarıyla), kasa
// açılışı + K günü gideri + Ocak gideri, stok (Haziran giriş 10, Temmuz çıkış 4, Ocak giriş 2).
// Beklenen (ELLE, belgelerden): müşteri arşiv 1.600,00 (1.200 + 2.400 − 1.500 − 500 çek) / çalışma yılı 1.850,00 (+ Ocak 250); çek hem arşivin hem çalışma yılının
// portföyünde (vadesi K'den sonra); tedarikçi −600,00 her ikisinde; kasa arşiv 21.400,00
// (20.000 + 1.500 − 100) / çalışma yılı 21.350,00 (− Ocak 50); stok arşiv 6 / çalışma yılı 8.
// DERS 59 — hangi yanlış kod bu testi geçerdi? K gününü hariç sayan devir kasada 21.500 verirdi (K günü gideri); K+1'i dahil sayan devir arşivde müşteriyi 1.850 / stoğu 8 verirdi;
// çeki keşide tarihi yerine VADESİYLE yıla ayıran devir arşivde müşteriyi 2.100 verir, çeki arşiv portföyünde göstermezdi; açık çeki yeni yıla taşımayan devir çalışma yılı portföyünde çeki göstermezdi;
// açılışı iki kez yazan devir çalışma yılında 3.450 verirdi; 2.5.1 verisinde Ön Denetim'i atlayan ekran durduran neden yokken de İleri'yi pasif bırakırsa adım ilerlemez (denetlenir).
// Sahte saat 05.01.2027 (ders 13); lisans servisi yok (ders 30); en üstteki görünür pencere (ders 39).
// Çalıştırma: D5_V251=/dev/shm/d5-v251 LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5-v251-devir-252.mjs
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const NEW_ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const OLD_ROOT = process.env.D5_V251 ? path.resolve(process.env.D5_V251) : "";
if (!OLD_ROOT || !fs.existsSync(path.join(OLD_ROOT, "server", "app.mjs"))) {
  console.log("D5_V251=<v2.5.1 kökü> verilmeli (git archive v2.5.1 client server package.json).");
  process.exit(2);
}
const oldVersion = JSON.parse(fs.readFileSync(path.join(OLD_ROOT, "package.json"), "utf8")).version;
const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5-v251-devir-252");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const K = "2026-12-31";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5-v251-"));
const { buildXlsx } = await import(pathToFileURL(path.join(NEW_ROOT, "server/lib/xlsx-write.mjs")).href);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
async function open(rootDir) {
  const { createApp } = await import(pathToFileURL(path.join(rootDir, "server/app.mjs")).href);
  app = createApp({ ...options });
  app.onRestartRequest?.(async () => {
    restarts += 1;
    await app.close();
    await open(rootDir);
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
await context.addInitScript(() => {
  document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
});
const page = await context.newPage();
page.setDefaultTimeout(20000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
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
const text = sel => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
try {
  // ---------- 1) v2.5.1'in GERÇEK koduyla veri ----------
  await open(OLD_ROOT);
  const BASE = `http://127.0.0.1:${port}`;
  const health = await (await fetch(`${BASE}/api/health`)).json();
  ok(health.data?.version === oldVersion && oldVersion === "2.5.1", `veri üreten program v${health.data?.version}`);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-start .hof-drop");
  await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await page.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([page.waitForEvent("load", { timeout: 30000 }), page.click(`${MODAL} [data-mode="replace"]`)]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const c = (await must("müşteri", api("POST", "/api/workspace/accounts", { name: "Ege Mimarlık", type: "customer" }))).id;
  const t = (await must("tedarikçi", api("POST", "/api/workspace/accounts", { name: "Toros Malzeme", type: "supplier" }))).id;
  const inv = (kind, accountId, number, issueDate, price) => must(`${kind} ${number}`, api("POST", "/api/workspace/invoices", { kind, accountId, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true }));
  await must("kasa açılışı", api("POST", "/api/workspace/cash/opening", { amount: "20000", date: "2026-01-01" }));
  await inv("sale", c, "S-11", "2026-11-10", 1000);
  await inv("sale", c, "S-12", "2026-12-10", 2000);
  await inv("purchase", t, "A-12", "2026-12-05", 500);
  await must("Kasım mahsubu", api("POST", "/api/workspace/tax/vat-offset", { month: "2026-11" }));
  await must("Aralık mahsubu", api("POST", "/api/workspace/tax/vat-offset", { month: "2026-12" }));
  await must("Aralık tahsilatı", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "in", amount: "1500", date: "2026-12-15", note: "Aralık tahsilatı", method: "cash", cashForce: true }));
  await must("K günü gideri", api("POST", "/api/workspace/cash", { kind: "out", amount: "100", date: K, description: "Yıl sonu gideri" }));
  await must("alınan çek", api("POST", "/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "EGE-1", bank: "Akbank", accountId: c, amount: "500", issueDate: "2026-12-20", dueDate: "2027-02-15" }));
  const u = (await must("ürün", api("POST", "/api/workspace/stock", { name: "Seramik Karo", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
  await must("giriş", api("POST", `/api/workspace/stock/${u}/moves`, { pay: "none", note: "giriş", kind: "in", qty: "10", unitPrice: "100", date: "2026-06-01" }));
  await must("çıkış", api("POST", `/api/workspace/stock/${u}/moves`, { pay: "none", note: "çıkış", kind: "out", qty: "4", date: "2026-07-01" }));
  await must("Ocak borcu", api("POST", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "250", date: "2027-01-03", note: "Ocak borcu" }));
  await must("Ocak gideri", api("POST", "/api/workspace/cash", { kind: "out", amount: "50", date: "2027-01-04", description: "Ocak gideri" }));
  await must("Ocak girişi", api("POST", `/api/workspace/stock/${u}/moves`, { pay: "none", note: "Ocak", kind: "in", qty: "2", unitPrice: "100", date: "2027-01-03" }));
  const pre = {
    c: (await must("müşteri (2.5.1)", api("GET", `/api/workspace/accounts/${c}`))).totals.balance,
    t: (await must("tedarikçi (2.5.1)", api("GET", `/api/workspace/accounts/${t}`))).totals.balance,
    cash: (await must("kasa (2.5.1)", api("GET", "/api/workspace/cash"))).totals.balance,
    stock: (await must("stok (2.5.1)", api("GET", "/api/workspace/stock"))).items.find(row => row.id === u)?.qty,
  };
  ok(pre.c === 1850 && pre.t === -600 && pre.cash === 21350 && Number(pre.stock) === 8, `2.5.1'de sayılar: müşteri ${pre.c}, tedarikçi ${pre.t}, kasa ${pre.cash}, stok ${pre.stock}`);
  await app.close();

  // ---------- 2) Aynı klasör yeni kodla (göç) ----------
  await open(NEW_ROOT);
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const after = {
    c: (await must("müşteri (yeni kod)", api("GET", `/api/workspace/accounts/${c}`))).totals.balance,
    cash: (await must("kasa (yeni kod)", api("GET", "/api/workspace/cash"))).totals.balance,
  };
  ok(after.c === pre.c && after.cash === pre.cash, `göçten sonra sayılar aynı (müşteri ${after.c}, kasa ${after.cash})`);

  // ---------- 3) Yıl Sonu Devri ekrandan ----------
  await page.goto(`${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-durum]");
  await page.click("#adm-devir [data-devir-basla]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="1"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-on-denetim]", { timeout: 60000 });
  const previewId = await page.evaluate(() => JSON.parse(sessionStorage.getItem("hof-devir-sihirbaz") || "{}").previewId || "");
  const p1 = await must("ön izleme (API)", api("GET", `/api/admin/devir/preview/${encodeURIComponent(previewId)}`));
  const stopApi = p1.result?.onDenetim?.durdurur || [];
  const warnApi = p1.result?.onDenetim?.uyarir || [];
  const stopUi = await page.$$eval('#adm-devir [data-devir-nedenler="durdurur"] [data-devir-neden]', nodes => nodes.length);
  const warnUi = await page.$$eval('#adm-devir [data-devir-nedenler="uyarir"] [data-devir-neden]', nodes => nodes.length);
  ok(stopUi === stopApi.length && warnUi === warnApi.length, `2.5.1 verisi Ön Denetim: ekran = API (durdurur ${stopUi}/${stopApi.length}, uyarı ${warnUi}/${warnApi.length}: ${[...stopApi, ...warnApi].map(item => item.baslik).join(", ")})`);
  for (const item of [...stopApi, ...warnApi]) {
    const html = await page.$eval("#adm-devir [data-devir-on-denetim]", node => node.innerHTML);
    ok(!html.includes(`>${item.kod}<`) && html.includes(item.baslik.replace(/&/g, "&amp;")), `“${item.baslik}”: başlık ekranda, iç kod yok`);
  }
  await page.screenshot({ path: path.join(OUT, "01-v251-on-denetim.png") });
  // NEDEN TABLOSU için: ekranda görünen her neden kartının metni AYNEN günlüğe (ana oturum okur).
  for (const line of await page.$$eval("#adm-devir [data-devir-neden]", nodes => nodes.map(node => node.innerText.replace(/\s*\n\s*/g, " | ").trim()))) console.log(`  [ekrandaki neden] ${line}`);
  ok(stopApi.length === 0 ? !(await page.isDisabled("#adm-devir [data-devir-ileri]")) : await page.isDisabled("#adm-devir [data-devir-ileri]"), `İleri durumu nedenlere uygun (${stopApi.length} durduran)`);
  if (stopApi.length) throw new Error(`2.5.1 verisinde beklenmeyen durduran neden: ${stopApi.map(item => item.metin).join(" | ")}`);
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="3"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector("#adm-devir [data-devir-rapor]", { timeout: 60000 });
  await page.screenshot({ path: path.join(OUT, "02-v251-on-izleme.png") });
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sihirbaz][data-adim="5"]');
  await page.click("#adm-devir [data-devir-ileri]");
  await page.waitForSelector('#adm-devir [data-devir-sonuc="tamam"]', { timeout: 240000 });
  ok(restarts === 1, `program yeniden başladı (${restarts})`);
  await page.screenshot({ path: path.join(OUT, "03-v251-sonuc.png") });
  const got = {
    cArc: (await must("müşteri arşiv", api("GET", `/api/workspace/accounts/${c}?hofArchive=2026`))).totals.balance,
    cNew: (await must("müşteri yeni", api("GET", `/api/workspace/accounts/${c}`))).totals.balance,
    tArc: (await must("tedarikçi arşiv", api("GET", `/api/workspace/accounts/${t}?hofArchive=2026`))).totals.balance,
    tNew: (await must("tedarikçi yeni", api("GET", `/api/workspace/accounts/${t}`))).totals.balance,
    cashArc: (await must("kasa arşiv", api("GET", "/api/workspace/cash?hofArchive=2026"))).totals.balance,
    cashNew: (await must("kasa yeni", api("GET", "/api/workspace/cash"))).totals.balance,
    stockArc: Number((await must("stok arşiv", api("GET", "/api/workspace/stock?hofArchive=2026"))).items.find(row => row.id === u)?.qty),
    stockNew: Number((await must("stok yeni", api("GET", "/api/workspace/stock"))).items.find(row => row.id === u)?.qty),
  };
  ok(got.cArc === 1600 && got.cNew === 1850, `müşteri: arşiv 1.600 / çalışma yılı 1.850 — ${got.cArc} / ${got.cNew}`);
  const cekOf = data => (data.items || data.cheques || data.data || data || []).find?.(item => item.serialNo === "EGE-1");
  const cekArc = cekOf(await must("evrak arşiv", api("GET", "/api/workspace/cheques?limit=500&hofArchive=2026")));
  const cekNew = cekOf(await must("evrak yeni", api("GET", "/api/workspace/cheques?limit=500")));
  ok(Number(cekArc?.amount) === 500 && Number(cekNew?.amount) === 500 && Boolean(cekArc?.status) && cekArc?.status === cekNew?.status, `çek EGE-1 (500,00, vade 15.02.2027) arşivde ve çalışma yılında aynı durumda — ${cekArc?.status || "yok"} / ${cekNew?.status || "yok"}`);
  ok(got.tArc === -600 && got.tNew === -600, `tedarikçi: −600 / −600 — ${got.tArc} / ${got.tNew}`);
  ok(got.cashArc === 21400 && got.cashNew === 21350, `kasa: arşiv 21.400 / çalışma yılı 21.350 — ${got.cashArc} / ${got.cashNew}`);
  ok(got.stockArc === 6 && got.stockNew === 8, `stok: arşiv 6 / çalışma yılı 8 — ${got.stockArc} / ${got.stockNew}`);
  // Arşivi ekrandan aç: şerit + cari kartında arşiv bakiyesi
  const [arsiv] = await Promise.all([context.waitForEvent("page"), page.click('#adm-devir [data-devir-sonuc] [data-devir-arsiv-ac="2026"]')]);
  arsiv.setDefaultTimeout(30000);
  await arsiv.waitForSelector("#hof-archive-bar", { timeout: 60000 });
  await arsiv.evaluate(id => window.HOF.accounts.open(id), c);
  await arsiv.waitForSelector(`${TOP} .hof-plans-entries`);
  await arsiv.waitForTimeout(1000);
  const cardText = await arsiv.$eval(TOP, node => node.textContent.replace(/\s+/g, " "));
  ok(/1\.600,00/.test(cardText), "arşivde cari kartı 1.600,00 bakiyeyle");
  ok(!(await arsiv.$(`${TOP} [data-devir-arsiv-not]`)), "arşiv kipinde 'bu dönem arşivde' notu yok");
  // NASIL BOZULUR 9: arşivde cari kartında yazma düğmesi görünmez.
  const buttons = await arsiv.$$eval(`${TOP} button`, nodes => nodes.filter(node => node.offsetParent !== null).map(node => node.textContent.replace(/\s+/g, " ").trim()).filter(Boolean));
  // Yazma eylemleri (aynı kartın 2.5.1 / çalışma yılı hâlinde görünenler): + Tahsilat, Borç Yaz, Alacak Yaz, − Ödeme, Düzenle, Pasife Al, Sil, Şüpheli Alacağa Al, satırda Düzelt (✎) ve Sil.
  // Süzgeç düğmeleri (Tümü / Borç / Alacak / Tahsilat / Ödeme / Taksit sayılı) ve 'Fatura' (faturayı açar) okumadır.
  const yazma = await arsiv.$$eval(`${TOP} :is([data-entry], [data-act="edit"], [data-act="delete"], [data-act="passive"], [data-act="activate"], [data-act="doubtfulTake"], [data-act="newPlan"], [data-edit-entry], [data-delete-entry])`, nodes => nodes.filter(node => node.offsetParent !== null).map(node => node.textContent.trim() || node.getAttribute("aria-label")));
  ok(yazma.length === 0, `arşivde cari kartında yazma düğmesi yok (yazma: ${yazma.join(", ") || "—"}; görünen düğmeler: ${buttons.join(", ")})`);
  await arsiv.screenshot({ path: path.join(OUT, "04-v251-arsiv-cari.png") });
  await arsiv.close();
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await page.screenshot({ path: path.join(OUT, "hata.png") }).catch(() => {});
} finally {
  await browser.close();
  await app?.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5-v251-devir-252: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
