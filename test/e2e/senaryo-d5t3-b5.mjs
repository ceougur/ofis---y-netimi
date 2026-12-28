// 2.5.2 D5 TUR 3 — İş 5: B5 / K1 EKRAN GÖZLEMİ (kod değişikliği YOK; D4c TUR 3'ün sunucu düzeltmesinin EKRANDA aynı göründüğü — tasarım notu §5).
// AYNI şirket (002), AYNI veri: devirden ÖNCE ve SONRA ekranlar kullanıcı gibi açılır, ekrandaki metin karşılaştırılır:
//   Rapor Merkezi › Açık Faturalar (satırlar + Açık Alacak / Açık Borç + 'Fatura Tutarı' sütunu), Rapor Merkezi › Alacak Yaşlandırma, ana sayfanın özet kartları (Toplam Alacak /
//   Toplam Borç / Nakit Kasa 'Bugün'), Yönetim › Şirketler › Birleşik Rapor (Şirketler Özeti satırı).
// Veri: d4c3-b5-ortak b5Verisi (D4c TUR 3'ün ders 59 verisi; beklenen sayılar test/devir-d4c3-b5.test.mjs'te ELLE: Açık Alacak 800, Açık Borç 720, satış faturası Fatura Tutarı 1.200 /
//   Kalan 800 / Vadesi Gelmemiş; Alacak Yaşlandırma 'Açık Faturalı Müşteri' 1.000 = fatura 800 + Faturasız 200) + ALIŞTAN İADE devir kalemi (ayrı tedarikçi: alış 2 × 100 + KDV = 240,
//   iadesi 1 × 100 + KDV = 120, açık): devirden sonra iade belgesi Açık Faturalar'da devirden önceki gibi görünmeli.
// K1 (ayrı klasör, bugün 01.01.2027 = K+1): ana sayfanın Nakit Kasa kartında 'Bugün' yalnız 1 Ocak'ın gerçek girişi (+250) — devir açılışı (50.000) sayılmaz; devirden önce = sonra.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Devir kalemini iki kez sayan ekran: Açık Borç 1.440 (≠ 720); bağı düşmeyen: Kalan 1.200 (≠ 800); kalemin Fatura Tutarı yerine kalanını
//   gösteren: 800 / 800 (≠ 1.200 / 800); asıl vade yerine devir günüyle yaşlandıran: 'Vadesi Gelmemiş' yerine gecikmiş; devir açılışını Bugün'e sayan K1: Bugün +50.250 (≠ +250).
//   İadeyi devirde kaybeden: iade satırı sonra YOK. Ayırt edemediği: ekranın biçim farkı olmayan yanlış toplamlar zaten sunucu testinde (test/devir-d4c3-b5.test.mjs).
// Sahte saat (ders 13); lisans servisi yok (ders 30); en üstteki pencere (ders 39).
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-d5t3-b5.mjs   (EKRAN_DIR=<klasör>; DEPO=<kod kopyası>)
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
const { at, takas } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { b5Verisi } = await imp("test/fixtures/d4c3-b5-ortak.mjs");
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-d5t3-b5");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const TZ = process.env.TZ || "";
const PASS = "Prova-Admin-2026!";
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const gozlem = (yer, value) => console.log(`GOZLEM ${JSON.stringify({ tz: TZ, yer, deger: value })}`);
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const roots = [];
const apps = [];

async function kur(nowIso, tag) {
  const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), `destekofis-d5t3-b5-${tag}-`));
  roots.push(root);
  const startXlsx = path.join(root, "baslangic.xlsx");
  writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
  const app = createApp({ dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: nowIso, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false });
  apps.push(app);
  const { port } = await app.listen(0, "127.0.0.1");
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await withRealDate(() => context.clock.setFixedTime(new Date(nowIso)));
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  return { app, BASE: `http://127.0.0.1:${port}`, page, errors, startXlsx };
}
const apiOf = target => {
  const call = async (method, url, body) =>
    target.evaluate(
      async ([method, url, body]) => {
        const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
        const json = await res.json().catch(() => null);
        return { status: res.status, data: json && "ok" in json ? (json.data ?? json) : json };
      },
      [method, url, body],
    );
  return { get: url => call("GET", url), post: (url, body = {}) => call("POST", url, body), put: (url, body = {}) => call("PUT", url, body) };
};
const must = async (label, promise) => {
  const res = await promise;
  if (res.status !== 200) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const text = (target, sel) => target.$eval(sel, node => node.innerText.replace(/[ \t]+/g, " ").trim()).catch(() => "");
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};
const veriYukle = async (target, file) => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(file);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
async function girisVeSirket(s, name) {
  const { page, BASE } = s;
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", PASS);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await veriYukle(page, s.startXlsx);
  const api = apiOf(page);
  const created = await must("002", api.post("/api/companies", { name }));
  const co = created.company?.id || created.id;
  await must("seçim 002", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/`);
  await veriYukle(page, s.startXlsx);
  return { api, co };
}
const kapatPencereler = async page => {
  for (let i = 0; i < 5 && (await page.$(MODAL)); i += 1) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
  }
};
// Rapor Merkezi raporu: başlıklar, satırlar, alt toplam, özet (ekrandan).
async function rapor(page, id) {
  await kapatPencereler(page);
  await page.evaluate(reportId => window.HOF.reportCenter.open(reportId), id);
  await page.waitForFunction(
    sel => {
      const main = document.querySelector(`${sel} [data-rc-main]`);
      return main && main.getAttribute("aria-busy") !== "true" && main.querySelector(".hof-rc-table, .hof-empty") && !/Rapor hazırlanıyor/.test(main.innerText);
    },
    MODAL,
    { timeout: 30000 },
  );
  return page.$eval(`${TOP} [data-rc-main]`, main => {
    const cells = row => [...row.querySelectorAll("th, td")].map(cell => cell.innerText.replace(/\s+/g, " ").trim());
    const table = main.querySelector(".hof-rc-table");
    return {
      basliklar: table ? cells(table.querySelector("thead tr") || document.createElement("tr")) : [],
      satirlar: table ? [...table.querySelectorAll("tbody tr")].map(cells) : [],
      toplam: table ? [...table.querySelectorAll("tfoot tr")].map(cells) : [],
      ozet: [...main.querySelectorAll(".hof-rc-summary")].map(node => node.innerText.replace(/\s+/g, " ").trim()),
    };
  });
}
async function kartlar(s) {
  await fresh(s.page, `${s.BASE}/`);
  await s.page.waitForSelector("#hof-pulse", { timeout: 60000 });
  // Kartlar tek tek dolar: biri "Yükleniyor" iken okunursa önce ↔ sonra karşılaştırması ekranın hızını ölçer (2.5.7 adayında düştü).
  await s.page.waitForFunction(() => { const t = document.getElementById("hof-pulse")?.innerText || ""; return /Toplam Alacak/.test(t) && !/Yükleniyor/.test(t); }, null, { timeout: 30000 });
  return text(s.page, "#hof-pulse");
}
async function sirketlerOzeti(s, name) {
  await fresh(s.page, `${s.BASE}/admin.html#companies`);
  await s.page.waitForSelector("#adm-company-report", { timeout: 20000 });
  await s.page.waitForTimeout(600);
  await s.page.click("#adm-company-report");
  await s.page.waitForSelector("#adm-company-report-out table", { timeout: 20000 });
  return s.page.$eval(
    "#adm-company-report-out table",
    (node, wanted) => {
      const heads = [...node.querySelectorAll("thead th")].map(cell => cell.innerText.trim());
      const row = [...node.querySelectorAll("tbody tr")].map(tr => [...tr.querySelectorAll("td")].map(cell => cell.innerText.replace(/\s+/g, " ").trim())).find(cells => cells[0]?.includes(wanted)) || [];
      return Object.fromEntries(heads.map((head, i) => [head, row[i] ?? ""]));
    },
    name,
  );
}
async function ekranlar(s, name, tag) {
  // Ana sayfadan başlanır (önceki tur Yönetim'de bitmiş olabilir; Rapor Merkezi ana sayfadadır).
  await fresh(s.page, `${s.BASE}/`);
  await s.page.waitForFunction(() => Boolean(window.HOF?.reportCenter?.open), null, { timeout: 60000 });
  const acik = await rapor(s.page, "acik-faturalar");
  await s.page.screenshot({ path: path.join(OUT, `${tag}-acik-faturalar.png`) });
  const yas = await rapor(s.page, "alacak-yaslandirma");
  await s.page.screenshot({ path: path.join(OUT, `${tag}-alacak-yaslandirma.png`) });
  await kapatPencereler(s.page);
  const pulse = await kartlar(s);
  await s.page.screenshot({ path: path.join(OUT, `${tag}-ozet-kartlari.png`) });
  const ozet = await sirketlerOzeti(s, name);
  await s.page.screenshot({ path: path.join(OUT, `${tag}-sirketler-ozeti.png`) });
  return { acik, yas, pulse, ozet };
}
const satirIcerir = (satirlar, ...parcalar) => satirlar.find(cells => parcalar.every(part => cells.join(" | ").includes(part))) || null;
// Başlıklar ekranda büyük harfle (CSS) okunur: karşılaştırma Türkçe büyük harfle.
const sutun = (r, ad, cells) => (cells ? cells[r.basliklar.map(head => head.toLocaleUpperCase("tr-TR")).indexOf(ad.toLocaleUpperCase("tr-TR"))] ?? "" : "");

try {
  // ---------- (A) bugün 05.01.2027: B5 verisi + alıştan iade; devirden önce ve sonra ----------
  const A = await kur("2027-01-05T10:00:00+03:00", "a");
  const { api, co } = await girisVeSirket(A, "B5 Şirketi");
  const post = (label, url, body) => must(label, api.post(at(url, co), body));
  // b5Verisi ÖNCE: iade belgesi satış serisinden numara alır (FIS…); satış faturası 12.12, iade 15.12 — numara / tarih sırası uyuşur.
  await b5Verisi(api, co);
  const iadeTed = (await post("iade tedarikçisi", "/api/workspace/accounts", { name: "İade Tedarikçisi", type: "supplier" })).id;
  const alis = await post("iade edilecek alış", "/api/workspace/invoices", { kind: "purchase", number: "IAD2026000000007", accountId: iadeTed, issueDate: "2026-12-05", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-02-05" }, force: true });
  const alisId = alis.invoice?.id || alis.id;
  const detay = await must("alış ayrıntısı", api.get(at(`/api/workspace/invoices/${alisId}`, co)));
  const satirId = (detay.invoice || detay).lines?.[0]?.id;
  const iade = await post("alıştan iade", "/api/workspace/invoices", { kind: "purchase_return", originalId: alisId, issueDate: "2026-12-15", lines: [{ originLineId: satirId, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
  const iadeNo = (iade.invoice || iade).number || "";
  // 2.5.2 UD #4586 İş 6 (BM-CI1172-B5; test düzeni — program değişmez): ortak fikstür (b5Verisi) Aralık 2026 KDV mahsubunu yapar, alış (05.12) ve alıştan iade (15.12) ondan SONRA
  // girilir — S-DKD2-2 = A (mahsuptan sonra değişmiş KDV ayı devri durdurur) gereği devir 409 'kdv-mahsup-sonrasi-degisti' ile durur. Programın kendi yolu: Aralık mahsubu Geri Al →
  // yeniden mahsup (devrin durdurma iletisinin söylediği); ikisinin de yanıtı 200 (ders 3).
  const mahsuplar = await must("KDV mahsupları (Aralık 2026)", api.get(at("/api/workspace/tax/vat-offset?month=2026-12", co)));
  const aralik = (mahsuplar.offsets || []).find(row => row.month === "2026-12" && row.status === "active");
  if (!aralik) throw new Error(`Aralık 2026'nın etkin KDV mahsubu yok: ${JSON.stringify(mahsuplar.offsets || []).slice(0, 400)}`);
  ok(aralik.stale === true, `Aralık 2026 mahsubu alış / iadeden sonra 'Güncel Değil' (stale ${aralik.stale})`);
  await post("Aralık 2026 mahsubunu geri al", `/api/workspace/tax/vat-offset/${aralik.id}/reverse`, {});
  const yeniden = await post("Aralık 2026 yeniden mahsup", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  ok(Boolean(yeniden.offset?.id) && (yeniden.offsets || []).filter(row => row.month === "2026-12" && row.status === "active").map(row => row.id).join() === yeniden.offset.id, `Aralık 2026 yeniden mahsup edildi (${JSON.stringify(yeniden.offset || {}).slice(0, 200)})`);
  const once = await ekranlar(A, "B5 Şirketi", "a1-devirsiz");
  const done = await takas(api, { company: co });
  ok(done.job.state === "done", `002 devri tamam (${done.job.state} ${JSON.stringify(done.job.nedenler || []).slice(0, 300)})`);
  const sonra = await ekranlar(A, "B5 Şirketi", "a2-devirli");
  gozlem("acik-faturalar-basliklar", once.acik.basliklar);
  for (const [yer, value] of [["acik-faturalar", "acik"], ["alacak-yaslandirma", "yas"]]) {
    gozlem(`${yer}-once`, { satirlar: once[value].satirlar, toplam: once[value].toplam, ozet: once[value].ozet });
    gozlem(`${yer}-sonra`, { satirlar: sonra[value].satirlar, toplam: sonra[value].toplam, ozet: sonra[value].ozet });
  }
  gozlem("ozet-kartlari", { once: once.pulse, sonra: sonra.pulse });
  gozlem("sirketler-ozeti", { once: once.ozet, sonra: sonra.ozet });

  // Açık Faturalar: satış faturası Fatura Tutarı 1.200 / Kalan 800 / Vadesi Gelmemiş; alış 720; iade satırı; özet; devirden önce = sonra.
  for (const [tag, r] of [["devirsiz", once.acik], ["devirli", sonra.acik]]) {
    const satis = satirIcerir(r.satirlar, "Açık Faturalı Müşteri");
    const alisSatir = satirIcerir(r.satirlar, "TDR2026000000042");
    ok(Boolean(satis) && sutun(r, "Fatura Tutarı", satis).includes("1.200,00") && satis.join(" | ").includes("800,00") && satis.join(" | ").includes("Vadesi Gelmemiş"), `${tag} Açık Faturalar: satış Fatura Tutarı ${sutun(r, "Fatura Tutarı", satis)}, kalan 800, Vadesi Gelmemiş (${JSON.stringify(satis)})`);
    ok(Boolean(alisSatir) && alisSatir.filter(cell => cell.includes("720,00")).length >= 2, `${tag} Açık Faturalar: alış 720 / 720 (${JSON.stringify(alisSatir)})`);
    ok(r.satirlar.filter(cells => cells.join(" | ").includes("TDR2026000000042")).length === 1, `${tag}: alış kalemi bir kez`);
    gozlem(`iade-satiri-${tag}`, satirIcerir(r.satirlar, "İade Tedarikçisi") ? r.satirlar.filter(cells => cells.join(" | ").includes("İade Tedarikçisi")) : null);
  }
  // İade görmüş alış (K'den önce 240 → iade 120 → açık 120): 2.5.2'de D4c TUR 3'ün BİLİNEN SINIRI ('Fatura Tutarı' devredilen tutar: devirli 120 / 120) vardı;
  // 2.5.3 P4b (B 214) devirli Açık Faturalar'da özgün tutarı gösterir → devirsiz 240 / 120 = devirli 240 / 120; Kalan, vade, gecikme ve dilim AYNI.
  const iadeOnce = satirIcerir(once.acik.satirlar, "IAD2026000000007");
  const iadeSonra = satirIcerir(sonra.acik.satirlar, "IAD2026000000007");
  ok(Boolean(iadeOnce) && sutun(once.acik, "Fatura Tutarı", iadeOnce) === "₺240,00" && sutun(once.acik, "Kalan", iadeOnce) === "₺120,00", `devirsiz iade görmüş alış: Fatura Tutarı 240, Kalan 120 (${JSON.stringify(iadeOnce)})`);
  ok(Boolean(iadeSonra) && sutun(sonra.acik, "Fatura Tutarı", iadeSonra) === "₺240,00" && sutun(sonra.acik, "Kalan", iadeSonra) === "₺120,00", `devirli iade görmüş alış: Fatura Tutarı 240 (= devirsiz; 2.5.3 P4b B 214: özgün tutar), Kalan 120 (${JSON.stringify(iadeSonra)})`);
  const fTutarSiz = (r, rows) => rows.map(cells => cells.filter((_, i) => i !== r.basliklar.map(head => head.toLocaleUpperCase("tr-TR")).indexOf("FATURA TUTARI")));
  ok(JSON.stringify(fTutarSiz(once.acik, once.acik.satirlar)) === JSON.stringify(fTutarSiz(sonra.acik, sonra.acik.satirlar)), "Açık Faturalar satırları (Fatura Tutarı dışında) devirden önce = sonra (iade görmüş alış dahil)");
  ok(JSON.stringify(once.acik.satirlar) === JSON.stringify(sonra.acik.satirlar) && JSON.stringify(once.acik.toplam) === JSON.stringify(sonra.acik.toplam), `Açık Faturalar satırları ve TOPLAM Fatura Tutarı dahil devirden önce = sonra (P4b B 214) (${JSON.stringify(once.acik.toplam)} · ${JSON.stringify(sonra.acik.toplam)})`);
  ok(JSON.stringify(once.acik.satirlar.filter(cells => cells !== iadeOnce)) === JSON.stringify(sonra.acik.satirlar.filter(cells => cells !== iadeSonra)), "iade görmemiş satırlar Fatura Tutarı dahil birebir");
  ok(JSON.stringify(fTutarSiz(once.acik, once.acik.toplam)) === JSON.stringify(fTutarSiz(sonra.acik, sonra.acik.toplam)) && JSON.stringify(once.acik.ozet) === JSON.stringify(sonra.acik.ozet), `Açık Faturalar Kalan toplamları ve özet önce = sonra (${JSON.stringify(sonra.acik.ozet)})`);
  ok(sonra.acik.ozet.join(" ").includes("800,00") && sonra.acik.ozet.join(" ").includes("Açık Borç"), `devirli Açık Alacak 800 görünür (${sonra.acik.ozet.join(" ")})`);
  // Alacak Yaşlandırma: müşteri 1.000 = fatura 800 + Faturasız 200; önce = sonra.
  const yasSonra = satirIcerir(sonra.yas.satirlar, "Açık Faturalı Müşteri");
  ok(Boolean(yasSonra) && yasSonra.join(" | ").includes("1.000,00") && yasSonra.join(" | ").includes("800,00") && yasSonra.join(" | ").includes("200,00"), `devirli Alacak Yaşlandırma: 1.000 = 800 + 200 (${JSON.stringify(yasSonra)})`);
  ok(JSON.stringify(once.yas.satirlar) === JSON.stringify(sonra.yas.satirlar) && JSON.stringify(once.yas.toplam) === JSON.stringify(sonra.yas.toplam), "Alacak Yaşlandırma devirden önce = sonra");
  // Ana sayfa kartları ve Şirketler Özeti: önce = sonra.
  // Fatura kutusu Faturalar penceresinin Açık Bakiye'sidir: devredilen belgeler arşivdedir, kutuya girmez (2.5.6'da da böyle; karar 2.5.8 listesinde). Öbür kutular aynı kalır.
  const faturasiz = pulse => pulse.replace(/\nFatura\n[^\n]*\n[^\n]*/, "\nFatura");
  ok(faturasiz(once.pulse) === faturasiz(sonra.pulse), `özet kartları (Fatura dışında) önce = sonra (${sonra.pulse.replace(/\n/g, " / ").slice(0, 300)})`);
  ok(/\nFatura\n₺800,00\nAçık satış faturası\n/.test(once.pulse), "Fatura kutusu devirden önce açık 800'ü gösterir");
  ok(JSON.stringify(once.ozet) === JSON.stringify(sonra.ozet), `Şirketler Özeti satırı önce = sonra (${JSON.stringify(sonra.ozet).slice(0, 400)})`);
  ok(A.errors.length === 0, `sayfa hatası yok (${A.errors.join(" | ").slice(0, 300)})`);
  console.log(`IADE-NO ${JSON.stringify({ tz: TZ, iadeNo })}`);

  // ---------- (K1) bugün 01.01.2027 = K+1: Nakit Kasa 'Bugün' yalnız gerçek giriş (+250) ----------
  const K = await kur("2027-01-01T10:00:00+03:00", "k1");
  const k1 = await girisVeSirket(K, "K1 Şirketi");
  await b5Verisi(k1.api, k1.co, { k1: true });
  const pulseOnce = await kartlar(K);
  await K.page.screenshot({ path: path.join(OUT, "k1-devirsiz-ozet-kartlari.png") });
  const doneK = await takas(k1.api, { company: k1.co });
  ok(doneK.job.state === "done", `K1 devri tamam (${doneK.job.state})`);
  const pulseSonra = await kartlar(K);
  await K.page.screenshot({ path: path.join(OUT, "k1-devirli-ozet-kartlari.png") });
  gozlem("k1-ozet-kartlari", { once: pulseOnce, sonra: pulseSonra });
  const kasaBugun = value => (value.match(/Bugün[^\n]*/g) || []).join(" / ");
  ok(kasaBugun(pulseSonra) === kasaBugun(pulseOnce) && /\+\s?₺?250|\+250/.test(kasaBugun(pulseSonra)) && !/50\.2|50\.250/.test(kasaBugun(pulseSonra)), `K1: 'Bugün' önce = sonra, +250 (önce ${kasaBugun(pulseOnce)} · sonra ${kasaBugun(pulseSonra)})`);
  ok(K.errors.length === 0, `K1 sayfa hatası yok (${K.errors.join(" | ").slice(0, 300)})`);

  // ---------- (C) bugün 05.01.2027, AYRI dosya: PEŞİN ödenmiş alışın açık İADESİ (tedarikçiden iade alacağı) — D4c TUR 3 BİLİNEN SINIRI 2'nin ekrandaki hâli ----------
  // Alış 2 × 100 + KDV = 240 peşin (06.12.2026), iadesi 1 × 100 + KDV = 120 açık (16.12.2026) → devirsiz Açık Faturalar'da 'Alacak (Alıştan İade)' Kalan 120.
  // YALNIZ GÖZLEM: devirli hâli GOZLEM / BULGU satırına yazılır (sunucu işi — rapor 'D4a TUR 14'E'); denetlenen: devirsiz satır ve carinin bakiyesi (devirli = devirsiz).
  const C = await kur("2027-01-05T10:00:00+03:00", "c");
  const c = await girisVeSirket(C, "İade Şirketi");
  const postC = (label, url, body) => must(label, c.api.post(at(url, c.co), body));
  await postC("kasa açılışı", "/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" });
  const ted = (await postC("peşin iade tedarikçisi", "/api/workspace/accounts", { name: "Peşin İade Tedarikçisi", type: "supplier" })).id;
  const pesin = await postC("peşin alış", "/api/workspace/invoices", { kind: "purchase", number: "IAD2026000000008", accountId: ted, issueDate: "2026-12-06", lines: [{ name: "Parça", qty: 2, unitPrice: 100, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: 240, method: "cash" }], cheques: [], endorse: [], rest: "none" }, force: true });
  const pesinId = pesin.invoice?.id || pesin.id;
  const pesinDetay = await must("peşin alış ayrıntısı", c.api.get(at(`/api/workspace/invoices/${pesinId}`, c.co)));
  await postC("peşin alıştan iade", "/api/workspace/invoices", { kind: "purchase_return", originalId: pesinId, issueDate: "2026-12-16", lines: [{ originLineId: (pesinDetay.invoice || pesinDetay).lines?.[0]?.id, qty: 1 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
  await postC("Aralık mahsubu", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  // Carinin bakiyesi Açık Faturalar'ın Cari Bakiyesi sütunu değil — cari kartının yanıtından (sunucunun hesapladığı).
  const bakiye = async () => {
    const card = await must("cari kartı", c.api.get(at(`/api/workspace/accounts/${ted}`, c.co)));
    const totals = (card.account || card).totals || {};
    return JSON.stringify({ bakiye: totals.balance ?? null, borc: totals.debit ?? null, alacak: totals.credit ?? null });
  };
  await fresh(C.page, `${C.BASE}/`);
  await C.page.waitForFunction(() => Boolean(window.HOF?.reportCenter?.open), null, { timeout: 60000 });
  const cOnce = await rapor(C.page, "acik-faturalar");
  await C.page.screenshot({ path: path.join(OUT, "c1-devirsiz-iade-alacagi.png") });
  const cYasOnce = await rapor(C.page, "alacak-yaslandirma");
  const bakiyeOnce = await bakiye();
  const doneC = await takas(c.api, { company: c.co });
  ok(doneC.job.state === "done", `C devri tamam (${doneC.job.state} ${JSON.stringify(doneC.job.nedenler || []).slice(0, 300)})`);
  await fresh(C.page, `${C.BASE}/`);
  await C.page.waitForFunction(() => Boolean(window.HOF?.reportCenter?.open), null, { timeout: 60000 });
  const cSonra = await rapor(C.page, "acik-faturalar");
  await C.page.screenshot({ path: path.join(OUT, "c2-devirli-iade-alacagi.png") });
  const cYasSonra = await rapor(C.page, "alacak-yaslandirma");
  await C.page.screenshot({ path: path.join(OUT, "c3-devirli-iade-yaslandirma.png") });
  const bakiyeSonra = await bakiye();
  const iadeC1 = satirIcerir(cOnce.satirlar, "Peşin İade Tedarikçisi");
  const iadeC2 = satirIcerir(cSonra.satirlar, "Peşin İade Tedarikçisi");
  gozlem("iade-alacagi-acik-faturalar", { once: { satirlar: cOnce.satirlar, toplam: cOnce.toplam, ozet: cOnce.ozet }, sonra: { satirlar: cSonra.satirlar, toplam: cSonra.toplam, ozet: cSonra.ozet } });
  gozlem("iade-alacagi-yaslandirma", { basliklar: cYasOnce.basliklar, once: { satirlar: cYasOnce.satirlar, ozet: cYasOnce.ozet }, sonra: { satirlar: cYasSonra.satirlar, ozet: cYasSonra.ozet } });
  gozlem("iade-alacagi-cari-bakiye", { once: bakiyeOnce, sonra: bakiyeSonra });
  ok(Boolean(iadeC1) && sutun(cOnce, "Kalan", iadeC1) === "₺120,00" && iadeC1.join(" | ").includes("Alıştan İade"), `devirsiz: açık iade alacağı 'Alacak (Alıştan İade)' Kalan 120 (${JSON.stringify(iadeC1)})`);
  ok(!bakiyeOnce.includes("null") && bakiyeOnce === bakiyeSonra, `C: carinin bakiyesi devirli = devirsiz (${bakiyeOnce} · ${bakiyeSonra})`);
  if (!iadeC2 || sutun(cSonra, "Kalan", iadeC2) !== "₺120,00") console.log(`BULGU ${JSON.stringify({ tz: TZ, yer: "iade-alacagi", devirsiz: iadeC1, devirli: iadeC2, ozetOnce: cOnce.ozet, ozetSonra: cSonra.ozet })}`);
  ok(C.errors.length === 0, `C sayfa hatası yok (${C.errors.join(" | ").slice(0, 300)})`);
} catch (error) {
  failed += 1;
  console.log(`  ✗ beklenmeyen: ${error.stack || error.message}`);
} finally {
  await browser.close();
  for (const app of apps) await app.close().catch(() => {});
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true });
}
console.log(`\nsenaryo-d5t3-b5: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
