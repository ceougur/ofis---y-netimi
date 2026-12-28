// 2.5.2 D5 TUR 2 — EKRAN, 2.5.1'DEN GELEN VERİ (kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"; 04.12.2026: "2.5.1 son sürüm"): veri v2.5.1'in GERÇEK koduyla,
// o sürümün API'sinden İKİNCİ şirkete (002) girilir (D5_V251=<v2.5.1 kökü>: git archive v2.5.1 client server package.json); sonra AYNI klasör yeni kodla açılır (göç), 002 devredilir
// (programın kendi API'si) ve Devri Yenile + bu turun ekranları kullanıcı gibi yürünür.
// Veri (002, v2.5.1): Ege Mimarlık — Kasım faturası S-11 1.000,00 + 200,00 KDV (10.11.2026), Aralık faturası S-12 500,00 + 100,00 KDV (10.12.2026), Aralık Borç Yaz 300,00 (20.12.2026);
// Çek Carisi — Kasım Borç Yaz 300,00, aynı cariden 300,00 çek (vade 25.01.2027) Aralık'ta bankaya tahsile; Kasım ve Aralık KDV mahsubu (v2.5.1'in kendi ucu).
// Beklenen (ELLE): Ege 2.5.1'de 2.100,00 (1.200 + 600 + 300); oturumda Aralık Borç Yaz 300 → 500 (cari kartından, klavye) → Bitir'den sonra yeni yılın Ege açılışı 2.300,00, faturaların
// devir kalemleri 1.200,00 ve 600,00 (değişmez); arşivde Ege 2.300,00. Çalışma yılında Kapatılacak Fatura'da iki devir kalemi; 300,00 tahsilat S-12'nin kalemine → kalemler 1.200,00 / 300,00,
// Ege 2.000,00. Çek kartında 'Arşiv 2026 · BNK-…'. KDV Özeti Geçen Ay (Aralık 2026) arşiv notu. Geri Al penceresi dönülecek yedeği başlığıyla. Sıfırla: kilit 04.01.2027 → 'indirildi'.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Oturum düzeltmesini uygulamayan Bitir: açılış 2.100 (≠ 2.300); düzeltmeyi kalemlere dağıtan kod: kalemler 1.200 / 600 olmazdı; seçicide
// devir kalemini göstermeyen / otomatik (vadesi en önce gelen) kapatan kod: S-11 900 / S-12 600 (≠ 1.200 / 300); 2.5.1 verisinin göçünü bozan kod: göçten sonra Ege ≠ 2.100;
// çek künyesini yeni yılın fişinde arayan kod: künye boş; 'kaldırıldı' diyen eski Sıfırla iletisi: 'indirildi' yok.
// Sahte saat 05.01.2027 (ders 13); lisans servisi yok (ders 30); en üstteki görünür pencere (ders 39); insan hızı + klavye (ders 12).
// Çalıştırma: D5_V251=/dev/shm/d5t2-v251 LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t2-v251.mjs   (EKRAN_DIR=<klasör>; DEPO=<kod kopyası>)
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
const imp = rel => import(pathToFileURL(path.join(NEW_ROOT, rel)).href);
const oldVersion = JSON.parse(fs.readFileSync(path.join(OLD_ROOT, "package.json"), "utf8")).version;
const { at, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, read, acilislar } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { archiveFileOf } = await imp("server/lib/devir/archives.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5t2-v251");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5t2-v251-"));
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
page.setDefaultTimeout(30000);
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const apiOf = target => {
  const call = async (method, url, body) => {
    for (let i = 0; ; i += 1) {
      try {
        return await target.evaluate(
          async ([method, url, body]) => {
            const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
            const json = await res.json().catch(() => null);
            return { status: res.status, data: json && "ok" in json ? (json.data ?? json) : json };
          },
          [method, url, body],
        );
      } catch (error) {
        if (i > 60) throw error;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  };
  return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body) };
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const text = (target, sel) => target.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const shot = (name, target = page) => target.screenshot({ path: path.join(OUT, `${name}.png`) });
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};
const veriYukle = async target => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
try {
  // ---------- 1) v2.5.1'in GERÇEK koduyla veri (002) ----------
  await open(OLD_ROOT);
  const BASE = `http://127.0.0.1:${port}`;
  const health = await (await fetch(`${BASE}/api/health`)).json();
  ok(health.data?.version === oldVersion && oldVersion === "2.5.1", `veri üreten program v${health.data?.version}`);
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await veriYukle(page);
  const api = apiOf(page);
  const created = await must("002 (2.5.1)", api.post("/api/companies", { name: "Eski Sürüm Şirketi" }));
  const co = created.company?.id || created.id;
  const label002 = created.company?.label || "";
  await must("seçim 002 (2.5.1)", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/`);
  await veriYukle(page);
  const post = (label, url, body) => must(label, api.post(at(url, co), body));
  const ege = (await post("Ege", "/api/workspace/accounts", { name: "Ege Mimarlık", type: "customer" })).id;
  const cekCari = (await post("Çek Carisi", "/api/workspace/accounts", { name: "Çek Carisi", type: "customer" })).id;
  const fatura = (number, issueDate, price) => post(`fatura ${number}`, "/api/workspace/invoices", { kind: "sale", accountId: ege, number, issueDate, lines: [{ name: "Hizmet", qty: 1, unitPrice: price, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true });
  await fatura("S-11", "2026-11-10", 1000);
  await fatura("S-12", "2026-12-10", 500);
  const borc = await post("Aralık Borç Yaz", `/api/workspace/accounts/${ege}/entries`, { kind: "debt", amount: "300", date: "2026-12-20", note: "Aralık hizmeti" });
  const borcId = borc.entry?.id || borc.entryId || borc.id;
  await post("Çek Carisi Kasım borcu", `/api/workspace/accounts/${cekCari}/entries`, { kind: "debt", amount: "300", date: "2026-11-01", note: "Kasım hizmeti" });
  await api.post(at("/api/workspace/bank/setup/dismiss", co), {});
  const bank = (await post("banka (2.5.1)", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })).id;
  const cheque = (await post("alınan çek (2.5.1)", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: cekCari, amount: "300", issueDate: "2026-11-10", dueDate: "2027-01-25", serialNo: "ESK-1", bank: "Ziraat" })).id;
  await post("Aralık'ta bankaya tahsile (2.5.1)", `/api/workspace/cheques/${cheque}/actions`, { action: "bank-deposit", date: "2026-12-10", bankAccountId: bank, method: "cash", cashForce: true });
  await post("Kasım mahsubu (2.5.1)", "/api/workspace/tax/vat-offset", { month: "2026-11" });
  await post("Aralık mahsubu (2.5.1)", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  const egeEski = (await must("Ege (2.5.1)", api.get(at(`/api/workspace/accounts/${ege}`, co)))).totals.balance;
  ok(egeEski === 2100, `2.5.1'de Ege 2.100 (${egeEski})`);
  await app.close();

  // ---------- 2) Aynı klasör yeni kodla (göç) + 002 devri ----------
  await open(NEW_ROOT);
  await page.goto(`${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  const egeGoc = (await must("Ege (yeni kod)", api.get(at(`/api/workspace/accounts/${ege}`, co)))).totals.balance;
  ok(egeGoc === 2100, `göçten sonra Ege 2.100 (${egeGoc})`);
  const done = await takas(api, { company: co });
  ok(done.job.state === "done", `002 devri (2.5.1 verisi) tamam (${done.job.state})`);
  const dirOf = company => app.companies.dirsOf(app.companies.get(company)).dataDir;
  const liveOf = company => path.join(dirOf(company), "destekofis.sqlite");
  const archiveOf = company => archiveFileOf(dirOf(company), YIL);

  // ---------- 3) Yıl Sonu Devri: kalıcı rapor + Devri Yenile (klavye) ----------
  await must("seçim 002", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.click(`#adm-devir [data-devir-rapor="${YIL}"]`);
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr");
  const rapor1 = await must("kalıcı rapor", api.get(`/api/admin/devir/rapor?company=${co}&year=${YIL}`));
  const satir1 = await page.$$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr", rows => rows.length);
  ok(satir1 === rapor1.rapor.rows.length && satir1 > 0, `2.5.1 verisi: kalıcı Devir Raporu ekran ${satir1} = API ${rapor1.rapor.rows.length}`);
  await shot("01-v251-kalici-rapor");
  await page.click("#adm-devir [data-devir-durum-don]");
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  ok(!(await page.$eval(`#adm-devir [data-devir-yenile="${YIL}"]`, node => node.disabled)), "002 (2.5.1 verisi): Devri Yenile açık");
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await page.click(`${TOP} textarea[name=gerekce]`);
  await page.keyboard.type("Aralık borcu 500 olmalı", { delay: 60 });
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  ok(!(await page.$eval(`${TOP} [data-devir-yenile-onay]`, node => node.disabled)), "gerekçe + onay (klavye): düğme açık");
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  ok((await text(page, "#hof-archive-bar")).startsWith("Devir Düzeltme Oturumu"), "oturum şeridi");
  await page.evaluate(id => HOF.accounts.open(id), ege);
  await page.waitForSelector(`[data-edit-entry="${borcId}"]`);
  await page.click(`[data-edit-entry="${borcId}"]`);
  await page.waitForSelector(`${TOP} input[name=amount]`);
  await page.click(`${TOP} input[name=amount]`, { clickCount: 3 });
  await page.keyboard.type("500", { delay: 80 });
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible input[name=amount]"));
  await shot("02-v251-oturum");
  await page.keyboard.press("Escape");
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 180000 });
  await page.waitForSelector("#adm-devir [data-devir-kalici-rapor] [data-devir-rapor] tbody tr");
  const rapor2 = await must("yenilenmiş rapor", api.get(`/api/admin/devir/rapor?company=${co}&year=${YIL}`));
  ok((await page.$eval("#adm-devir [data-devir-kalici-rapor] [data-devir-yedek-adi]", el => el.getAttribute("title"))) === rapor2.yedek && rapor2.yedek !== rapor1.yedek, "Bitir: ekrandaki rapor yenilemenin raporu");
  await shot("03-v251-yenilendi");
  const egeAcilis = acilislar(liveOf(co)).cari.filter(row => row.cari === "Ege Mimarlık");
  const toplam = Math.round(egeAcilis.reduce((sum, row) => sum + (row.kind === "debt" ? row.tutar : -row.tutar), 0) * 100) / 100;
  const kalemler = egeAcilis.filter(row => row.tur === "kalem").map(row => row.tutar).sort((a, b) => a - b);
  ok(toplam === 2300 && kalemler.includes(1200) && kalemler.includes(600), `yeni yılın Ege açılışı 2.300, fatura kalemleri 1.200 / 600 (${JSON.stringify(egeAcilis.map(row => [row.kind, row.tutar, row.tur]))})`);

  // ---------- 4) Arşivi Aç: şerit 'Devir Yenilendi', Ege 2.300 ----------
  const [popup] = await Promise.all([context.waitForEvent("page"), page.click(`#adm-devir [data-devir-arsiv-ac="${YIL}"]`)]);
  await popup.waitForSelector("#hof-archive-bar [data-archive-renewed]:not([hidden])", { timeout: 30000 });
  ok(label002 === "" || (await text(popup, "#hof-archive-bar [data-archive-company]")) === label002, `arşiv şeridinde 002 (${await text(popup, "#hof-archive-bar [data-archive-company]")})`);
  const egeArsiv = await popup.evaluate(id => HOF.api(`/api/workspace/accounts/${id}`).then(data => data.totals?.balance), ege);
  ok(Number(egeArsiv) === 2300, `arşivde Ege 2.300 (${egeArsiv})`);
  await shot("04-v251-arsiv", popup);
  await popup.close();

  // ---------- 5) Çalışma yılı: çek künyesi, seçicide devir kalemi, KDV notu ----------
  await fresh(page, `${BASE}/`);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  await page.evaluate(id => HOF.cheques.open({ id }), cheque);
  await page.waitForSelector("[data-chq-collection-archive]");
  ok(/^Arşiv 2026 · BNK-2026-\d+$/.test(await text(page, "[data-chq-collection-archive]")), `2.5.1'de tahsile verilen çekin künyesi: ${await text(page, "[data-chq-collection-archive]")}`);
  await shot("05-v251-cek-kunye");
  await page.keyboard.press("Escape");
  await page.evaluate(id => HOF.accounts.open(id), ege);
  await page.waitForSelector('[data-entry="in"]');
  await page.click('[data-entry="in"]');
  await page.waitForSelector(`${TOP} select[name=invoiceId]`);
  const secenekler = await page.$$eval(`${TOP} select[name=invoiceId] option`, list => list.map(node => ({ value: node.value, label: node.textContent.trim() })));
  const kalemSec = secenekler.filter(item => item.value.startsWith(`devir-${YIL}-kalem-inv:`));
  const s12 = kalemSec.find(item => item.label.includes("Kalan ₺600,00"));
  ok(kalemSec.length === 2 && kalemSec.every(item => item.label.startsWith(`Arşiv ${YIL} · `)) && kalemSec.some(item => item.label.includes("Kalan ₺1.200,00")) && Boolean(s12), `seçicide 2.5.1 faturalarının iki kalemi: ${kalemSec.map(item => item.label).join(" | ")}`);
  await page.selectOption(`${TOP} select[name=invoiceId]`, s12?.value || "");
  await page.click(`${TOP} input[name=amount]`, { clickCount: 3 });
  await page.keyboard.type("300", { delay: 80 });
  await shot("06-v251-secici");
  await page.click(`${TOP} button[type=submit]`);
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop.is-visible select[name=invoiceId]"), null, { timeout: 30000 });
  const liste = (await must("açık faturalar", api.get(at(`/api/workspace/invoices?tab=all&status=issued&pay=open&side=sale&account=${ege}&limit=200`, co)))).devirKalemleri || [];
  ok(Number(liste.find(item => item.id === s12?.value)?.remaining) === 300 && liste.some(item => item.id !== s12?.value && Number(item.remaining) === 1200), `S-12 kalemi 600 → 300, S-11 1.200 kalır (${JSON.stringify(liste.map(item => item.remaining))})`);
  const bagli = read(liveOf(co), "SELECT ROUND(amount, 2) AS tutar FROM account_entries WHERE account_id = ? AND kind = 'in' AND invoice_id = ? AND devir_run = ''", ege, s12?.value || "");
  ok(bagli.length === 1 && bagli[0].tutar === 300, `veri tabanı: S-12 kalemine yalnız bu 300 bağlı (${JSON.stringify(bagli)})`);
  const egeSon = (await must("Ege", api.get(at(`/api/workspace/accounts/${ege}`, co)))).totals.balance;
  ok(egeSon === 2000, `Ege 2.300 − 300 = 2.000 (${egeSon})`);
  for (let i = 0; i < 4 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  }
  const RCN = `${TOP} .hof-rc [data-devir-arsiv-not]`;
  await page.evaluate(() => HOF.reportCenter.open("kdv-ozeti", { params: { preset: "lastMonth", from: "2026-12-01", to: "2026-12-31" } }));
  await page.waitForSelector(RCN, { timeout: 30000 });
  ok((await text(page, RCN)).startsWith(`Bu dönemin hareketleri ${YIL} arşivinde`), `KDV Özeti Aralık 2026 (2.5.1'de mahsuplu): arşiv notu (${(await text(page, RCN)).slice(0, 80)})`);
  await shot("07-v251-kdv-not");

  // ---------- 6) Devri Geri Al penceresi: dönülecek yedek başlığıyla (yürütülmez) ----------
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector("#adm-devir [data-devir-geri-al]");
  await page.click("#adm-devir [data-devir-geri-al]");
  await page.waitForSelector(`${TOP} [data-devir-geri-al-form]`);
  const onBilgi = await must("geri al ön bilgi", api.get(`/api/admin/devir/geri-al/on-bilgi?company=${encodeURIComponent(co)}`));
  // 2.5.3 DZ1 (M3): metin okunur ad + yedeği alan kişi ("… — Devir Öncesi Yedek (2026) · <kişi>"); ham ad title'da (senaryo-d5t2-yenile ile aynı ölçü).
  const yedekBaslik = await text(page, `${TOP} [data-devir-yedek-baslik]`);
  const yedekBaslikAd = await page.$eval(`${TOP} [data-devir-yedek-baslik]`, el => el.getAttribute("title"));
  const yedekAlan = String(onBilgi.yedek?.alan || "").trim();
  ok(yedekBaslik.includes(`Devir Öncesi Yedek (${YIL})`) && (!yedekAlan || yedekBaslik.endsWith(`· ${yedekAlan}`)) && yedekBaslikAd === onBilgi.yedek?.ad && onBilgi.yedek?.ad === rapor1.yedek, `Geri Al: dönülecek yedek ilk devrin yedeği, okunur adıyla (${yedekBaslik}; ${yedekBaslikAd})`);
  ok((await text(page, `${TOP} [data-devir-geri-al-yenilendi]`)).includes("ilk devirden önceki yedeğe döner"), "Geri Al: yenilendiği söylenir");
  await shot("08-v251-geri-al");
  await page.keyboard.press("Escape");

  // ---------- 7) F: Şirket Verisini Sıfırla (2.5.1 verisi, devirli; kilit 04.01.2027) ----------
  await must("kilit 04.01.2027", api.put(at("/api/admin/period-lock", co), { lockedUntil: "2027-01-04" }));
  await fresh(page, `${BASE}/admin.html#companies`);
  await page.waitForSelector(`#adm-companies tr[data-company="${co}"] [data-c-reset]`);
  await page.click(`#adm-companies tr[data-company="${co}"] [data-c-reset]`);
  await page.waitForSelector(`${TOP} input[name=confirm]`);
  ok((await text(page, TOP)).includes("Dönem kilidi devir tabanına (31.12.2026) iner"), "F: giriş metni devir tabanını söyler");
  await page.fill(`${TOP} input[name=confirm]`, (label002 || "002").split(" · ")[0]);
  await page.fill(`${TOP} input[name=password]`, PASS);
  await page.click(`${TOP} button[type=submit]`);
  await page.waitForFunction(() => [...document.querySelectorAll(".hof-toast")].some(node => /sıfırlandı/.test(node.textContent)), null, { timeout: 60000 });
  const toast = await page.$$eval(".hof-toast", list => list.map(node => node.textContent.replace(/\s+/g, " ").trim()).find(value => /sıfırlandı/.test(value)) || "");
  ok(toast.includes("Dönem kilidi 31.12.2026'ya (devir tabanı) indirildi.") && !toast.includes("kaldırıldı"), `F: ileti (${toast.slice(0, 200)})`);
  await shot("09-v251-sifirla");
  ok(fs.existsSync(archiveOf(co)), "arşiv dosyası yerinde");
  ok(errors.length === 0, `sayfa hatası yok (${errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
  await shot("hata").catch(() => {});
} finally {
  await browser.close();
  await app?.close().catch(() => {});
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t2-v251: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
