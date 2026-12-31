// 2.5.2 D5 TUR 2 — DEVİRSİZ DOSYADA EKRAN DEĞİŞMEZ (tasarım docs/devir/2.5.2-DEVAM/d5t2-tasarim.md, NASIL BOZULUR 'devirsiz'): D5 TUR 2'nin dokunduğu her ekran devirsiz şirkette
// tabanın kodu (t252-d5t2-taban) ile bu kodda AYNI DOM'u verir ve devir isteği (yeni) atmaz. Yöntem: veri bir kez programın KENDİ API'siyle üretilir (ders 17), klasör iki kopyaya alınır;
// iki kod (ESKI = tabanın kopyası, YENI = bu ağaç) AYNI veriyle, AYNI sahte saatle açılır; her ekranın HTML'i ve sayfanın devir istekleri karşılaştırılır.
// Ekranlar: ana sayfa (sayfa şeridi '+ Sayfa', arşiv şeridi yok), Kasa, Banka › Hareketler, Rapor Merkezi › KDV Özeti, cari '+ Tahsilat' (Kapatılacak Fatura seçicisi), çek kartı (Bankada
// Tahsilde), Yönetim › Yıl Sonu Devri (durum), Yönetim › Şirketler › Verisini Sıfırla (giriş metni), Yönetim › Yedekler › Devir Yedekleri; yönetici olmayan kullanıcının ana sayfası (istek sayısı).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ? Devirsiz dosyada not / künye / seçici satırı / sıfırlama cümlesi ekleyen, '+ Sayfa'yı gizleyen, Devri Yenile düğmesini gösteren ya da devir
// ucu çağıran kod: HTML ya da istek listesi eskiden FARKLI çıkar. (Bilinçli fark: yönetici olmayan kullanıcı şirket menüsü için arsiv-bilgi okur — +1 istek; rapor 'hız'da.)
// Çalıştırma: ESKI=<tabanın kod kopyası> LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t2-devirsiz.mjs   (ÇIKTI=<json> farkları ve istekleri yazar)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const YENI = path.resolve(HERE, "..", "..");
const ESKI = process.env.ESKI ? path.resolve(process.env.ESKI) : "";
if (!ESKI) {
  console.log("ESKI=<tabanın kod kopyası> gerekli (git archive t252-d5t2-taban client server test package.json)");
  process.exit(2);
}
const PASS = "Prova-Admin-2026!";
const PASS_M = "Muhasebe-Kisi-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-d5t2-devirsiz-"));
const options = { logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const call = (target, method, url, body) =>
  target.evaluate(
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

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
async function login(context, port, user, pass) {
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.fill("#hof-auth input[name=username]", user);
  await page.fill("#hof-auth input[name=password]", pass);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
  return page;
}
const newContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
  return context;
};
// Bekleyen istek kalmayınca (0,6 sn sessizlik) ekran oturmuş sayılır.
const settle = async (page, inflight) => {
  let quiet = 0;
  for (let i = 0; i < 200 && quiet < 6; i += 1) {
    await page.waitForTimeout(100);
    quiet = inflight.n === 0 ? quiet + 1 : 0;
  }
};
// HTML: veri aynı kopyadan geldiği için kayıt kimlikleri aynıdır; yalnız pencere / alan öğelerinin her açılışta rastgele üretilen ek kimliği (hof-modal-title-xxxxx,
// hof-f-<alan>-xxxxx) "#" yapılır — başka hiçbir şey değiştirilmez.
const html = (page, sel) =>
  page
    .$eval(sel, node => node.outerHTML.replace(/\s+/g, " ").trim())
    .then(value => value.replace(/\b(hof-modal-title|hof-modal-desc|hof-f-[A-Za-z0-9_]+)-[a-z0-9]{4,8}\b/g, "$1-#"))
    .catch(() => "(yok)");
// İlk veri: programın kendi başlangıç ekranından Excel yükleme (sayfa şeridi bunun ardından görünür).
const veriYukle = async (target, file) => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(file);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};

// ---------- Veri (bir kez; ESKİ kodun sunucusu — yeni kod kendi kopyasını açılışta göçürür; tersi olursa eski kod yeni şemayı yalnız okur) ----------
const { createApp: createTohum } = await import(pathToFileURL(path.join(ESKI, "server", "app.mjs")).href);
const { basicScenario } = await import(pathToFileURL(path.join(YENI, "test", "fixtures", "devir-d4b2-ortak.mjs")).href);
const { buildXlsx } = await import(pathToFileURL(path.join(YENI, "server", "lib", "xlsx-write.mjs")).href);
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const seedDir = path.join(root, "tohum");
const ids = {};
{
  const app = createTohum({ ...options, dataDir: path.join(seedDir, "data"), backupDir: path.join(seedDir, "backups") });
  const { port } = await app.listen(0, "127.0.0.1");
  const context = await newContext();
  const page = await login(context, port, "admin", PASS);
  await veriYukle(page, startXlsx);
  const api = { post: (url, body = {}) => call(page, "POST", url, body), get: url => call(page, "GET", url), put: (url, body = {}) => call(page, "PUT", url, body) };
  Object.assign(ids, await basicScenario(api));
  ids.inv = (await must("Aralık faturası", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.c, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-31" }, force: true }))).id;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Tahsil Hesabı", kind: "demand", currency: "TRY", useCheque: true, useNote: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  ids.cheque = (await must("çek", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.c, amount: "300", issueDate: "2026-11-10", dueDate: "2027-01-25", serialNo: "DVS-1", bank: "Ziraat" }))).id;
  await must("tahsile", api.post(`/api/workspace/cheques/${ids.cheque}/actions`, { action: "bank-deposit", date: "2026-12-10", bankAccountId: bank }));
  const user = await must("muhasebe", api.post("/api/admin/users", { username: "muhasebe1", name: "Muhasebe Bir", role: "muhasebe", password: PASS_M, mustChangePassword: false }));
  ids.user = user.id;
  await context.close();
  await app.close();
}

async function snapshot(label, codeRoot) {
  const dir = path.join(root, label);
  cpSync(seedDir, dir, { recursive: true });
  const { createApp } = await import(pathToFileURL(path.join(codeRoot, "server", "app.mjs")).href);
  const app = createApp({ ...options, dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups") });
  const { port } = await app.listen(0, "127.0.0.1");
  const out = { ekran: {}, istek: {} };
  const errors = [];
  try {
    const context = await newContext();
    const page = await login(context, port, "admin", PASS);
    const inflight = { n: 0 };
    const devirIstek = [];
    page.on("request", request => {
      inflight.n += 1;
      if (/\/api\/admin\/devir\//.test(request.url())) devirIstek.push(new URL(request.url()).pathname);
    });
    page.on("requestfinished", () => (inflight.n -= 1));
    page.on("requestfailed", () => (inflight.n -= 1));
    page.on("pageerror", error => errors.push(error.message));
    const step = async (name, fn) => {
      devirIstek.length = 0;
      out.ekran[name] = await fn();
      out.istek[name] = [...devirIstek];
    };
    await step("ana sayfa", async () => {
      await page.reload();
      await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
      await settle(page, inflight);
      return { serit: await html(page, "#hof-archive-bar"), sayfalar: await html(page, ".hof-pages-add"), sirket: await html(page, "#hof-company") };
    });
    await step("Kasa", async () => {
      await page.click('#hof-sidecard [data-action="cash"]');
      await page.waitForSelector(TOP);
      await settle(page, inflight);
      const value = await html(page, TOP);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return value;
    });
    await step("Banka Hareketler", async () => {
      await page.evaluate(() => HOF.bank.open({ tab: "movements" }));
      await page.waitForSelector(TOP);
      await settle(page, inflight);
      const value = await html(page, TOP);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return value;
    });
    await step("KDV Özeti", async () => {
      await page.evaluate(() => HOF.reportCenter.open("kdv-ozeti", { params: { preset: "lastMonth", from: "2026-12-01", to: "2026-12-31" } }));
      await page.waitForSelector(`${TOP} .hof-rc`);
      await settle(page, inflight);
      const value = await html(page, `${TOP} .hof-rc`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return value;
    });
    await step("Cari Tahsilat Seçici", async () => {
      await page.evaluate(id => HOF.accounts.open(id), ids.c);
      await page.waitForSelector('[data-entry="in"]');
      await settle(page, inflight);
      await page.click('[data-entry="in"]');
      await page.waitForSelector(`${TOP} form`);
      await settle(page, inflight);
      const value = await html(page, `${TOP} select[name=invoiceId]`);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return value;
    });
    await step("Çek Kartı", async () => {
      await page.evaluate(id => HOF.cheques.open({ id }), ids.cheque);
      await page.waitForFunction(() => /Bankada Tahsilde/.test(document.querySelector(".hof-modal-backdrop.is-visible:nth-last-child(1 of .hof-modal-backdrop.is-visible)")?.textContent || ""));
      await settle(page, inflight);
      const value = await html(page, TOP);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      return value;
    });
    await step("Yıl Sonu Devri", async () => {
      await page.goto(`http://127.0.0.1:${port}/admin.html#devir`);
      await page.waitForSelector("#adm-devir [data-devir-durum]");
      await settle(page, inflight);
      return html(page, "#adm-devir");
    });
    await step("Verisini Sıfırla", async () => {
      await page.goto("about:blank");
      await page.goto(`http://127.0.0.1:${port}/admin.html#companies`);
      await page.waitForSelector('#adm-companies tr[data-company="sirket-001"] [data-c-reset]');
      await settle(page, inflight);
      await page.click('#adm-companies tr[data-company="sirket-001"] [data-c-reset]');
      await page.waitForSelector(`${TOP} input[name=confirm]`);
      await settle(page, inflight);
      const value = await html(page, TOP);
      await page.keyboard.press("Escape");
      return value;
    });
    await step("Devir Yedekleri", async () => {
      await page.goto("about:blank");
      await page.goto(`http://127.0.0.1:${port}/admin.html#backups`);
      await page.waitForTimeout(500);
      await settle(page, inflight);
      await page.waitForSelector("#adm-devir-backups-body");
      return html(page, "#adm-devir-backups-body");
    });
    await context.close();
    // Yönetici olmayan kullanıcı: ana sayfanın devir istekleri.
    const contextM = await newContext();
    const pageM = await contextM.newPage();
    pageM.setDefaultTimeout(30000);
    const istekM = [];
    const inflightM = { n: 0 };
    pageM.on("request", request => {
      inflightM.n += 1;
      if (/\/api\/admin\/devir\//.test(request.url())) istekM.push(new URL(request.url()).pathname);
    });
    pageM.on("requestfinished", () => (inflightM.n -= 1));
    pageM.on("requestfailed", () => (inflightM.n -= 1));
    await pageM.goto(`http://127.0.0.1:${port}/`);
    await pageM.fill("#hof-auth input[name=username]", "muhasebe1");
    await pageM.fill("#hof-auth input[name=password]", PASS_M);
    await Promise.all([pageM.waitForEvent("load"), pageM.click('#hof-auth button[type="submit"]')]);
    await pageM.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await settle(pageM, inflightM);
    out.istek["yetkisiz ana sayfa"] = istekM;
    out.ekran["yetkisiz ana sayfa"] = { serit: await html(pageM, "#hof-archive-bar"), sayfalar: await html(pageM, ".hof-pages-add") };
    await contextM.close();
  } finally {
    await app.close().catch(() => {});
  }
  out.hata = errors;
  return out;
}

let eski = null;
let yeni = null;
try {
  eski = await snapshot("eski", ESKI);
  yeni = await snapshot("yeni", YENI);
  for (const name of Object.keys(eski.ekran)) {
    const a = JSON.stringify(eski.ekran[name]);
    // 2.5.5: Rapor Merkezi'nin sol listesine üç rapor eklendi, bir ad kısaldı. Bilinen farklar tek tek geri alınır (her biri tam bir kez bulunmalı); kalan sayfa eskiyle aynı olmalı.
    let b = JSON.stringify(yeni.ekran[name]);
    if (name === "KDV Özeti" && !a.includes("Mali Tablolar")) {
      const madde = (id, ad) => JSON.stringify(` <button type="button" class="hof-rc-item " data-report="${id}" aria-current="false">${ad}</button>`).slice(1, -1);
      const grup = JSON.stringify('<div class="hof-rc-group"><p><span aria-hidden="true">•</span>Mali Tablolar</p>').slice(1, -1);
      const farklar = [
        ["<b>67</b> hazır rapor<small>11 bölüm", "<b>64</b> hazır rapor<small>10 bölüm"],
        [`${grup}${madde("gelir-tablosu", "Gelir Tablosu").trim()}${madde("bilanco", "Bilanço").trim()}</div>`, ""],
        [madde("buyuk-defter", "Büyük Defter").trim(), ""],
        [">Tablo Verisi</button>", ">Tablo Verisi (açık veri oturumu)</button>"]
      ];
      for (const [simdi, once] of farklar) {
        const kez = b.split(simdi).length - 1;
        ok(kez === 1, `KDV Özeti: 2.5.5'in bilinen liste farkı bir kez var (${simdi.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()}) — ${kez}`);
        b = b.replace(simdi, () => once);
      }
    }
    ok(a === b && !a.includes('"(yok)"') === !b.includes('"(yok)"'), `${name}: DOM eskiyle aynı (${a.length} karakter)`);
    if (a !== b) {
      let i = 0;
      while (i < a.length && a[i] === b[i]) i += 1;
      console.log(`      ilk fark ${i}: ESKİ …${a.slice(Math.max(0, i - 80), i + 160)}…\n                YENİ …${b.slice(Math.max(0, i - 80), i + 160)}…`);
    }
    // İstekler: YENİ kodun her devir isteği ESKİ kodda da var (çoklu küme); bilinçli tek fark yönetici olmayan kullanıcının şirket menüsü (arsiv-bilgi +1).
    const yetkisiz = name === "yetkisiz ana sayfa";
    // 2.5.4 (devir 3.4): Yıl Sonu Devri sayfası son Devri Geri Al'ın sonucunu okur (yalnız okuma, +1 istek; başka sayfada OKUNMAZ).
    const sonucOkur = name === "Yıl Sonu Devri" ? ["/api/admin/devir/geri-al/sonuc"] : [];
    const kalan = [...eski.istek[name], ...(yetkisiz ? ["/api/admin/devir/arsiv-bilgi"] : []), ...sonucOkur];
    const fazla = yeni.istek[name].filter(url => {
      const at = kalan.indexOf(url);
      if (at < 0) return true;
      kalan.splice(at, 1);
      return false;
    });
    ok(fazla.length === 0 && (!yetkisiz || yeni.istek[name].includes("/api/admin/devir/arsiv-bilgi")), `${name}: devir istekleri YENİ ${JSON.stringify(yeni.istek[name])} ⊆ ESKİ ${JSON.stringify(eski.istek[name])}${yetkisiz ? " + arsiv-bilgi" : ""}`);
  }
  ok(eski.ekran["ana sayfa"].sayfalar !== "(yok)" && eski.ekran["ana sayfa"].serit === "(yok)", "denetim dişli: devirsizde '+ Sayfa' var, arşiv şeridi yok");
  ok(Object.entries(eski.ekran).every(([, value]) => JSON.stringify(value) !== JSON.stringify("(yok)")), "denetim dişli: her ekran okundu (boş karşılaştırma yok)");
  ok(yeni.hata.length === 0 && eski.hata.length === 0, `sayfa hatası yok (${[...eski.hata, ...yeni.hata].join(" | ").slice(0, 300)})`);
  if (process.env.CIKTI) fs.writeFileSync(process.env.CIKTI, JSON.stringify({ eski, yeni }, null, 1));
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
} finally {
  await browser.close();
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t2-devirsiz: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
