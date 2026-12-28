// son-mm1 (2.5.2; MM-1 + UX-13 — S-MS-1 = A) EKRAN: Devri Yenile'nin Bitir'i ön denetimde durunca Yıl Sonu Devri'nde 'Devri Yenileme Durdu' ekranı oturum AÇIKKEN — nedenler (başlıkta GERÇEK neden
// sayısı = özetin sayısı), 'Düzeltme Oturumuna Dön' (Git ile aynı yer ve görünüm — ders 57), Bitir, Vazgeç; Dön → aynı oturum, oturuma girilen fatura duruyor; oturumda giderilir → Bitir → Devir Yenilendi.
// Akış (002; insan hızı + klavye — ders 12): 002 devri → Devri Yenile penceresi (klavye) → oturum → 28.12.2026 alış faturası (500,00 + %20) → şeritten Bitir → durma ekranı (masaüstü + 390 px ekran
// görüntüsü) → Dön → oturumda Aralık mahsubu Geri Al + yeniden → Bitir → 'Devir Yenilendi'; yeni arşivde 28.12 faturası 1 (veri tabanından — ders 3).
// DERS 59 — HANGİ YANLIŞ KOD BU TESTİ GEÇERDİ?
//   - Durmada oturumu kapatan kod: 'durdu' kartı ve Dön düğmesi yok ('stopped' kartı çizilir) — beklenen kart ve düğme aranır; Dön'den sonra fatura 1 (kapanan oturumda 404).
//   - Özeti sayan başlık: özet '1 neden' derken başlık 2 — başlık = özetteki sayı beklenir.
//   - Dön'ü ghost / küçük düğme yapan kod: Git'le hesaplanmış stil (yazı ailesi, punto, kalınlık, yükseklik, çerçeve, zemin, renk) birebir beklenir.
//   - Devrin iletisini gösteren kod: kartta 'Ön İzleme' / 'devir başlatılmadı' aranır.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-son-mm1.mjs   (EKRAN_DIR=<klasör> ekran görüntüleri; DEPO=<eski kod kopyası> eski kodla)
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
const { takas, dataDigest, fileSha } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { YIL, read, yenileVerisi } = await imp("test/fixtures/d4c2-yenile-ortak.mjs");
const { archiveFileOf } = await imp("server/lib/devir/archives.mjs");

const OUT = process.env.EKRAN_DIR || path.join(HERE, "artifacts", "senaryo-son-mm1");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const PASS = "Prova-Admin-2026!";
const NOW_ISO = "2027-01-05T10:00:00+03:00";
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "destekofis-son-mm1-"));
// İlk veri sayfası (programın başlangıç ekranından Excel) — sayfa şeridi ('+ Sayfa') ancak veri sayfası olunca görünür; oturum / arşivde yokluğu buna göre anlamlıdır.
const { buildXlsx } = await imp("server/lib/xlsx-write.mjs");
const startXlsx = path.join(root, "baslangic.xlsx");
writeFileSync(startXlsx, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const options = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), logLevel: "warn", scheduleBackups: false, now: { time: NOW_ISO, fixed: true }, env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" }, startLicenseTimers: false };
let app = null;
let port = 0;
let restarts = 0;
async function open() {
  app = createApp({ ...options });
  app.onRestartRequest(async () => {
    await app.close();
    restarts += 1;
    await open();
  });
  ({ port } = await app.listen(port, "127.0.0.1"));
}
await open();
const BASE = `http://127.0.0.1:${port}`;

const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });
const newContext = async () => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
  await withRealDate(() => context.clock.setFixedTime(new Date(NOW_ISO)));
  await context.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
  });
  return context;
};
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
// Sayfanın oturumuyla API (program yeniden başlarken ağ hatası: yarım sn arayla yeniden denenir).
const apiOf = target => {
  const call = async (method, url, body) => {
    for (let i = 0; ; i += 1) {
      try {
        return await target.evaluate(
          async ([method, url, body]) => {
            const res = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
            const json = await res.json().catch(() => null);
            return { status: res.status, code: json?.code || "", data: json && "ok" in json ? (json.data ?? json) : json };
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
let passed = 0;
let failed = 0;
const ok = (cond, label) => {
  if (cond) passed += 1;
  else failed += 1;
  console.log(`  ${cond ? "✓" : "✗"} ${label}`);
};
const text = (page, sel) => page.$eval(sel, node => node.textContent.replace(/\s+/g, " ").trim()).catch(() => "");
const typeHuman = async (page, sel, value) => {
  await page.click(sel);
  await page.keyboard.type(value, { delay: 60 });
};
const style = (page, sel) =>
  page.$eval(sel, node => {
    const s = getComputedStyle(node);
    return { font: s.fontFamily, size: s.fontSize, weight: s.fontWeight, height: Math.round(node.getBoundingClientRect().height), radius: s.borderRadius, border: s.borderTopWidth + " " + s.borderTopStyle, bg: s.backgroundColor, color: s.color };
  });
const sameStyle = (a, b) => Boolean(a && b) && ["font", "size", "weight", "radius", "border", "bg", "color"].every(key => a[key] === b[key]) && Math.abs(a.height - b.height) <= 1;
const login = async (page, user, pass) => {
  await page.goto(`${BASE}/`);
  await page.fill("#hof-auth input[name=username]", user);
  await page.fill("#hof-auth input[name=password]", pass);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const dirOf = company => app.companies.dirsOf(app.companies.get(company)).dataDir;
const veriYukle = async target => {
  await target.waitForSelector("#hof-start .hof-drop");
  await (await target.$("#hof-start .hof-drop input[type=file]")).setInputFiles(startXlsx);
  await target.waitForSelector(`${MODAL} .hof-mapping`, { timeout: 30000 });
  await Promise.all([target.waitForEvent("load", { timeout: 30000 }), target.click(`${MODAL} [data-mode="replace"]`)]);
  await target.waitForSelector("#hof-sidecard", { timeout: 60000 });
};
const liveOf = company => path.join(dirOf(company), "destekofis.sqlite");
const archiveOf = company => archiveFileOf(dirOf(company), YIL);
const errors = [];
// Aynı adrese yalnız # farkıyla gitmek sayfayı yeniden yüklemez (şirket seçimi okunmaz) → önce boş sayfa.
const fresh = async (target, url) => {
  await target.goto("about:blank");
  await target.goto(url);
};

const context = await newContext();
const page = await context.newPage();
page.setDefaultTimeout(30000);
page.on("pageerror", error => errors.push(`pageerror ${error.message}`));
const shot = (name, target = page) => target.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });

const KOD = /yenile:|devir:|on-denetim|undefined|\bnull\b|NaN|\[object|\b(?:Error|error|failed|not found|Internal)\b/;
const papi = target => ({
  get: url => target.evaluate(url => HOF.api(url).then(data => ({ status: 200, data }), error => ({ status: error.status || -1, message: error.message })), url),
  post: (url, body = {}) => target.evaluate(([url, body]) => HOF.api(url, { method: "POST", body }).then(data => ({ status: 200, data }), error => ({ status: error.status || -1, message: error.message })), [url, body]),
});
const DURDU = '#adm-devir [data-devir-yenile-durum="durdu"]';
async function serittenBitir() {
  await page.click("#hof-archive-bar [data-renew-finish]");
  await page.waitForSelector(`${TOP} [data-answer="yes"]`);
  await Promise.all([page.waitForURL(/admin\.html/), page.click(`${TOP} [data-answer="yes"]`)]);
}

try {
  await login(page, "admin", PASS);
  await veriYukle(page);
  const api = apiOf(page);
  const created = (await must("002", api.post("/api/companies", { name: "Yenile Şirketi" }))).company;
  const co = created.id;
  await must("seçim 002", api.post("/api/companies/select", { id: co }));
  await fresh(page, `${BASE}/`);
  await veriYukle(page);
  const ids = await yenileVerisi(api, co);
  const done0 = await takas(api, { company: co });
  ok(done0.job.state === "done", `002 devri tamam (${done0.job.state})`);
  const liveBefore = dataDigest(liveOf(co));
  const archiveBefore = fileSha(archiveOf(co));

  // ---------- Devri Yenile (klavye) → oturum ----------
  await fresh(page, `${BASE}/admin.html#devir`);
  await page.waitForSelector(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.click(`#adm-devir [data-devir-yenile="${YIL}"]`);
  await page.waitForSelector(`${TOP} [data-devir-yenile-form]`);
  await typeHuman(page, `${TOP} textarea[name=gerekce]`, "Geç gelen Aralık faturası");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Space");
  await page.click(`${TOP} [data-devir-yenile-onay]`);
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="oturum"]', { timeout: 120000 });
  const gitStil = await style(page, "#adm-devir [data-devir-yenile-git]");
  const gitYer = await page.$eval("#adm-devir [data-devir-yenile-git]", node => [...node.parentElement.children].indexOf(node));
  await page.waitForFunction(() => !document.querySelector(".hof-modal-backdrop"));
  await page.waitForTimeout(400);
  await shot("01-oturum-acik");

  // ---------- Oturum: 28.12 alış faturası → şeritten Bitir ----------
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click("#adm-devir [data-devir-yenile-git]")]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  const isId = new URL(page.url()).searchParams.get("yenile");
  const p = papi(page);
  const ted = await p.post("/api/workspace/accounts", { name: "Geç Gelen Tedarikçi", type: "supplier" });
  ok(ted.status === 200, `oturumda tedarikçi (${ted.status} ${ted.message || ""})`);
  const fat = await p.post("/api/workspace/invoices", { kind: "purchase", accountId: ted.data?.id, number: "GEC-1", issueDate: "2026-12-28", lines: [{ name: "Malzeme", qty: 1, unitPrice: 500, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true });
  ok(fat.status === 200, `oturumda 28.12.2026 alış faturası 500,00 + %20 (${fat.status} ${fat.message || ""})`);
  await serittenBitir();

  // ---------- Durma ekranı: oturum açık ----------
  await page.waitForSelector(DURDU, { timeout: 180000 });
  const is1 = await must("durmuş iş", api.get(`/api/admin/devir/yenile/${isId}`));
  ok(is1.state === "oturum", `sunucu: iş oturumda (${is1.state} ${is1.asama})`);
  const kart = await text(page, DURDU);
  console.log(`CUMLE ${JSON.stringify({ yer: "durdu-kart", metin: kart })}`);
  ok((await text(page, `${DURDU} h3`)) === "Devri Yenileme Durdu", "başlık 'Devri Yenileme Durdu'");
  const acik = await text(page, `${DURDU} [data-devir-yenile-acik]`);
  ok(acik.includes("düzeltme oturumunuz açık ve girdiğiniz düzeltmeler duruyor") && acik.includes("Bitir'e yeniden basın"), `açık oturum cümlesi: ${acik}`);
  ok(!/Ön İzleme|devir başlatılmadı|yedek de alınmadı|devri yeniden onaylayın/.test(kart), "kartta devrin cümleleri yok");
  ok(!KOD.test(kart), "kartta iç kod / İngilizce yok");
  const sayi = Number(await text(page, `${DURDU} [data-devir-nedenler="durdurur"] .hof-devir-sayi`));
  const ozet = await text(page, `${DURDU} [data-devir-neden-ozet]`);
  const ozetSayi = Number(/durduran (\d+) neden/.exec(ozet)?.[1]);
  const sirali = (await page.$$(`${DURDU} [data-devir-nedenler="durdurur"] [data-sira]`)).length;
  ok(sayi === 1 && ozetSayi === 1 && sirali === 1, `UX-13: başlık ${sayi} = özet ${ozetSayi} = sıralı neden ${sirali}`);
  ok(ozet.includes("Düzeltme Oturumuna Dön") && ozet.includes("Canlı veriniz ve arşiv değişmedi"), `özet dört alan: ${ozet.slice(0, 200)}`);
  const donSel = `${DURDU} [data-devir-yenile-don]`;
  ok((await text(page, donSel)) === "Düzeltme Oturumuna Dön", "Düzeltme Oturumuna Dön düğmesi");
  const donStil = await style(page, donSel);
  ok(sameStyle(donStil, gitStil), `ders 57: Dön ile Git aynı görünür (${JSON.stringify(donStil)} / ${JSON.stringify(gitStil)})`);
  ok((await page.$eval(donSel, node => [...node.parentElement.children].indexOf(node))) === gitYer, "Dön Git ile aynı yerde (eylem satırının başı)");
  ok((await page.$eval(donSel, node => node.getAttribute("href"))).includes(`yenile=${isId}`), "Dön aynı oturuma gider");
  ok(Boolean(await page.$(`${DURDU} [data-devir-yenile-bitir]`)) && Boolean(await page.$(`${DURDU} [data-devir-yenile-vazgec]`)), "Bitir ve Vazgeç erişilebilir");
  ok(sameStyle(await style(page, `${DURDU} [data-devir-yenile-bitir]`), await style(page, `${DURDU} [data-devir-yenile-vazgec]`)), "ders 57: Bitir ve Vazgeç aynı görünür");
  ok(dataDigest(liveOf(co)) === liveBefore && fileSha(archiveOf(co)) === archiveBefore, "canlı ve arşiv bayt bayt aynı");
  await shot("02-durdu-masaustu");
  await page.screenshot({ path: path.join(OUT, "02b-durdu-masaustu-tam.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const dar = await page.$eval(donSel, node => ({ sag: Math.round(node.getBoundingClientRect().right), gen: document.documentElement.clientWidth, kaydir: document.documentElement.scrollWidth }));
  console.log(`DAR ${JSON.stringify(dar)}`);
  ok(dar.sag <= dar.gen, `390 px: Dön ekranın içinde (${JSON.stringify(dar)})`);
  await page.screenshot({ path: path.join(OUT, "03-durdu-390-tam.png"), fullPage: true });
  await page.setViewportSize({ width: 1366, height: 960 });

  // ---------- Dön → aynı oturum, fatura duruyor; oturumda giderilir → Bitir → yenilenir ----------
  await Promise.all([page.waitForURL(/yenile=yenile-/), page.click(donSel)]);
  await page.waitForSelector("#hof-archive-bar[data-renew-bar]");
  ok(new URL(page.url()).searchParams.get("yenile") === isId, "aynı oturum açıldı");
  const liste = await papi(page).get("/api/workspace/invoices?tab=purchase");
  const gec = (liste.data?.invoices || []).filter(row => String(row.issueDate || row.issue_date || "").startsWith("2026-12-28")).length;
  ok(liste.status === 200 && gec === 1, `oturumda 28.12 faturası duruyor (${liste.status}; ${gec})`);
  await shot("04-oturuma-donuldu");
  const p2 = papi(page);
  const rev = await p2.post(`/api/workspace/tax/vat-offset/${ids.mahsup}/reverse`);
  ok(rev.status === 200, `oturumda Aralık mahsubu geri alındı (${rev.status} ${rev.message || ""})`);
  const redo = await p2.post("/api/workspace/tax/vat-offset", { month: "2026-12" });
  ok(redo.status === 200, `oturumda Aralık mahsubu yeniden (${redo.status} ${redo.message || ""})`);
  await serittenBitir();
  await page.waitForSelector('#adm-devir [data-devir-yenile-durum="done"]', { timeout: 180000 });
  ok((await text(page, '#adm-devir [data-devir-yenile-durum="done"] h3')) === "Devir Yenilendi", "Devir Yenilendi");
  await shot("05-yenilendi");
  const n = read(archiveOf(co), "SELECT COUNT(*) AS n FROM invoices WHERE issue_date = '2026-12-28'")[0].n;
  ok(n === 1, `yeni arşivde 28.12 faturası ${n}`);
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
console.log(`\nsenaryo-son-mm1: ${passed} denetim geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);
