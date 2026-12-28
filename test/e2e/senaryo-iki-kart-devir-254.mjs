// 2.5.4 (BM-254-IKI-KART) — EKRAN: iki taksit kartlı müşteri, yıl sonu devrinden sonra. Aynı kayıtlar iki dosyada (biri devredilmiş, öbürü devredilmemiş): cari kartı, kart pencereleri, Taksitler listesi
// ve ekrandan girilen + Tahsilat aynı sayıları gösterir. Veri: 01.12 kart A 900 = 3 × 300, 05.12 kart seçilmeden 600, 20.12 kart B 600 = 2 × 300 (15.01, 15.02); ekran günü 20.01.2027.
// DERS 59: ödemeyi iki karta dağıtan (eski) kod: gecikmiş 300 yerine 0, A 600 / B 300 — kırmızı. Payı yeni yılın parasına da uygulayan: ekrandan girilen 300'den sonra B'nin 15.01'i açık kalır — kırmızı.
// Çalıştırma: LANG=tr_TR.UTF-8 node test/e2e/senaryo-iki-kart-devir-254.mjs   (EKRAN_DIR=<klasör>)
import "../fixtures/surec-saati-sabah.mjs";
import fs, { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { buildXlsx } from "../../server/lib/xlsx-write.mjs";
import { boot } from "../banka-210-ortak.mjs";
import { ROOT, readAll, restart, takas } from "../fixtures/devir-d4b2-ortak.mjs";
import { islemler, saat } from "../fixtures/para-254-ortak.mjs";
import { ADMIN_PASSWORD } from "../helpers.mjs";
import { withRealDate } from "../fixtures/gercek-saat.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const OUT = process.env.EKRAN_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), "artifacts", "senaryo-iki-kart-devir-254");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const gecici = mkdtempSync(path.join(tmpdir(), "iki-kart-ekran-"));
const tablo = path.join(gecici, "baslangic.xlsx");
writeFileSync(tablo, buildXlsx([{ name: "Kayıtlar", columns: ["Ad Soyad", "Telefon"], rows: [{ "Ad Soyad": "Örnek Kişi", Telefon: "0532 000 00 09" }] }], { title: "Kayıtlar" }));
const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const AD = "Deniz Yapı";
const taksitli = (count, firstDue) => ({ cash: [], rest: "installments", installments: { count, firstDue, everyMonths: 1 } });
let gecen = 0;
let kalan = 0;
const ok = (kosul, ad) => {
  if (kosul) gecen += 1;
  else kalan += 1;
  console.log(`  ${kosul ? "✓" : "✗"} ${ad}`);
};
const duz = metin => metin.replace(/\s+/g, " ").trim();
const uyu = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await chromium.launch({ env: { ...process.env, LANG: "tr_TR.UTF-8" } });

/** Bir dosya: kayıtlar (programın API'si), istenirse devir, sonra ekran. Dönüş: ekranda okunanlar. */
async function yuru(devirli) {
  const ad = devirli ? "devirli" : "devirsiz";
  const s = saat("2026-12-01");
  let side = await boot({ now: s.now });
  const context = await browser.newContext({ viewport: { width: 1366, height: 960 }, locale: "tr-TR", deviceScaleFactor: 1 });
  try {
    const an = s.now(); // süreç saatiyle okunur, sayfaya gerçek Date ile yazılır
    await withRealDate(() => context.clock.setFixedTime(an));
    await context.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => document.head.appendChild(Object.assign(document.createElement("style"), { textContent: "#hof-license-bar,.hof-license-notice{display:none!important}" })));
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const hatalar = [];
    page.on("pageerror", error => hatalar.push(error.message));
    const gir = async () => {
      await page.goto(`${side.server.base}/`);
      await page.waitForSelector("#hof-auth input[name=username], #hof-sidecard");
      if (!(await page.$("#hof-auth input[name=username]"))) return;
      await page.fill("#hof-auth input[name=username]", "admin");
      await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
      await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
    };
    await gir();
    await page.waitForSelector("#hof-start .hof-drop");
    await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(tablo);
    await page.waitForSelector(`${MODAL} .hof-mapping`);
    await Promise.all([page.waitForEvent("load"), page.click(`${MODAL} [data-mode="replace"]`)]);
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    // İlk yüklemenin tanıma penceresi kendiliğinden kapanır; kayıtlar ondan sonra girilir.
    await page.waitForFunction(() => !/Verinizi tanıyoruz/.test(document.body.innerText), null, { timeout: 60000 });
    await uyu(1500);
    let p = islemler(side.api, ROOT);
    const C = await p.cari(AD);
    await p.fatura(C, "2026-12-01", 3, taksitli(3, "2027-02-01"));
    s.gun("2026-12-05");
    await p.kayit(C, "in", 600, "2026-12-05");
    s.gun("2026-12-20");
    await p.fatura(C, "2026-12-20", 2, taksitli(2, "2027-01-15"));
    s.gun("2027-01-05");
    if (devirli) {
      const { job } = await takas(side.api);
      if (job.state !== "done") throw new Error(`devir: ${JSON.stringify(job.nedenler || job).slice(0, 600)}`);
      // İlk şirkette yeni yıl dosyası program yeniden başlayınca devreye girer.
      side = await restart(side, { now: s.now });
      p = islemler(side.api, ROOT);
      const { n } = readAll(path.join(side.server.dataDir, "destekofis.sqlite"), "SELECT COUNT(*) AS n FROM plans WHERE devir_run <> ''")[0];
      if (n !== 2) throw new Error(`yeni yıl dosyası devrede değil: devirle gelen kart ${n}`);
    }
    s.gun("2027-01-20");
    await side.api.post("/api/workspace/bank/setup/dismiss", {});
    const yeniAn = s.now(); // süreç saatiyle okunur, sayfaya gerçek Date ile yazılır
    await withRealDate(() => context.clock.setFixedTime(yeniAn));
    await gir();
    await page.waitForSelector("#hof-sidecard", { timeout: 60000 });
    await page.waitForFunction(() => window.HOF?.accounts?.open && window.HOF?.plans?.open);
    const ac = async (tur, id) => {
      for (let i = 0; i < 6 && (await page.$(MODAL)); i += 1) {
        await page.keyboard.press("Escape");
        await uyu(400);
      }
      if (await page.$(MODAL)) {
        await page.screenshot({ path: path.join(OUT, `kapanmayan-${ad}.png`) });
        throw new Error(`önceki pencere kapanmadı: ${duz(await page.$eval(TOP, node => node.innerText)).slice(0, 300)}`);
      }
      await page.evaluate(([alan, kimlik]) => window.HOF[alan].open(kimlik), [tur, id]);
      await page.waitForSelector(`${TOP} table`);
      await uyu(900);
    };
    const okunan = {};
    const oku = async asama => {
      const cari = await p.oku(C);
      const { plans } = await p.ok("cari", side.api.get(p.w(`accounts/${C}`)));
      await ac("accounts", C);
      await page.screenshot({ path: path.join(OUT, `${asama}-cari-${ad}.png`) });
      const kart = duz(await page.$eval(TOP, node => node.innerText));
      const kartlar = [];
      for (const plan of [...plans].sort((a, b) => b.total - a.total)) {
        await ac("plans", plan.id);
        await page.screenshot({ path: path.join(OUT, `${asama}-kart-${plan.total}-${ad}.png`) });
        kartlar.push(duz(await page.$$eval(`${TOP} table`, nodes => nodes[0].innerText)));
        await p.taksitler(plan.id).then(r => kartlar.push(r.kalan));
      }
      okunan[asama] = { gecikmis: cari.gecikmis, bakiye: cari.bakiye, cariEkrani: (/₺([\d.,]+) Gecikmiş Borç/.exec(kart) || [])[1] || "yok", kartlar };
    };
    await oku("1-once");
    // Ekrandan + Tahsilat 300 (kart seçilmeden, klavyeyle).
    await ac("accounts", C);
    await page.click(`${TOP} [data-entry="in"]`);
    // İki kart var: program hangi karta yazılacağını sorar (kartların Kalan'ı ve sıradaki vadesi soruda); "Taksit Dışı Tahsilat" seçilir.
    await page.waitForSelector(`${TOP} [data-plain]`);
    okunan.soru = duz((await page.$$eval(`${TOP} .hof-acc-choice small`, nodes => nodes.map(node => node.textContent))).join(" | "));
    await page.screenshot({ path: path.join(OUT, `2-hangi-kart-${ad}.png`) });
    await page.click(`${TOP} [data-plain]`);
    await page.waitForSelector(`${TOP} input[name="amount"]`);
    await uyu(500);
    await page.focus(`${TOP} input[name="amount"]`);
    await page.keyboard.type("300", { delay: 90 });
    await page.screenshot({ path: path.join(OUT, `2-tahsilat-formu-${ad}.png`) });
    await page.keyboard.press("Enter");
    const bitis = Date.now() + 15000;
    while (Date.now() < bitis && (await p.oku(C)).bakiye !== 60000) await uyu(200);
    await uyu(800);
    await oku("3-sonra");
    await ac("plans");
    await page.screenshot({ path: path.join(OUT, `4-taksitler-${ad}.png`) });
    okunan.taksitler = duz(await page.$eval(TOP, node => node.innerText)).replace(/.*?(No\b)/, "$1");
    ok(hatalar.length === 0, `${ad}: ekran hatası yok ${hatalar.join(" | ")}`);
    await p.mutabakat(ad);
    return okunan;
  } finally {
    await context.close();
    await side.server.close();
  }
}
try {
  const siz = await yuru(false);
  const li = await yuru(true);
  for (const [asama, bakiye, gecikmis, kalanlar] of [["1-once", 90000, "30000/0", [30000, 60000]], ["3-sonra", 60000, "0/0", [30000, 30000]]]) {
    for (const [ad, r] of [["devirsiz", siz], ["devirli", li]]) {
      const kartKalan = r[asama].kartlar.filter(x => typeof x === "number");
      ok(r[asama].bakiye === bakiye && r[asama].gecikmis === gecikmis && JSON.stringify(kartKalan) === JSON.stringify(kalanlar), `${asama} ${ad}: bakiye ${r[asama].bakiye / 100}, gecikmiş ${r[asama].gecikmis}, kartların kalanı ${kartKalan.map(x => x / 100).join(" / ")} (ekranda gecikmiş: ${r[asama].cariEkrani})`);
    }
    ok(JSON.stringify(li[asama].kartlar) === JSON.stringify(siz[asama].kartlar), `${asama}: iki kart penceresinin taksit tablosu devirsizle aynı`);
    ok(li[asama].cariEkrani === siz[asama].cariEkrani, `${asama}: cari kartında gecikmiş aynı (${li[asama].cariEkrani})`);
    console.log("   ", JSON.stringify(li[asama].kartlar));
  }
  ok(li.soru === siz.soru && siz.soru.startsWith("Kalan ₺300,00 · sıradaki 01.04.2027 | Kalan ₺600,00 · sıradaki 15.01.2027"), `+ Tahsilat'ın kart sorusu aynı: ${li.soru}`);
  ok(li.taksitler === siz.taksitler, "Taksitler listesi devirsizle aynı");
  console.log("   ", li.taksitler.slice(0, 500));
} catch (error) {
  kalan += 1;
  console.log(`  ✗ HATA ${error.stack}`);
} finally {
  await browser.close();
  fs.rmSync(gecici, { recursive: true, force: true });
}
console.log(`\n${gecen} geçti, ${kalan} kaldı`);
process.exit(kalan ? 1 : 0);
