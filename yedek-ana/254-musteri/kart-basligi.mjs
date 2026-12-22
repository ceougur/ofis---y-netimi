// Müşteri isteği 3 (D BM-254-MUSTERI-3): kayıt kartının büyük başlığı (kaydın adı) hangi sütundan geliyor? Uydurma, örnek veri.
// Kullanım: KOK=<program kökü> RESIM=<klasör> node kart-basligi.mjs
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const KOK = process.env.KOK;
const { startTestServer, loginAdmin, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const SEKME = "SATILIK DAİRE";
const BASLIK = ["İLAN TARİHİ", "EMLAK TİPİ", "METREKARE (M²)", "ODA SAYISI", "BİNA YAŞI", "KAT", "ISINMA", "ASANSÖR", "OTOPARK", "DURUM", "FİYAT", "TELEFON", "MÜLK SAHİBİ", "ADRES", "CEPHE", "DIŞ ÖZELLİKLER"];
const SATIR = [
  ["19.12.2026", "DAİRE", "157M²", "4+1", "0", "ZEMİN ÜSTÜ", "MERKEZİ", "VAR", "YERALTI", "BOŞ", "6.500.000", "", "ÖRNEK SAHİP BİR", "ÇAMLIK SİTESİ", "GÜNEY", ""],
  ["19.12.2026", "DAİRE", "140M²", "4+1", "0", "DÜKKAN+2", "MERKEZİ", "VAR", "2 ADET", "BOŞ", "7.250.000", "", "ÖRNEK SAHİP İKİ", "GÜL APARTMANI", "KUZEY", ""],
  ["18.12.2026", "DAİRE", "155M²", "4+1", "12", "3/4", "DOĞALGAZ", "", "", "KİRACILI", "4.100.000", "", "", "LALE SOKAK 12", "", ""],
];
const server = await startTestServer();
const browser = await chromium.launch();
try {
  const admin = await loginAdmin(server);
  const staged = (await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "SATILIK DAİRE.xlsx", sheets: [{ name: SEKME, matrix: [BASLIK, ...SATIR] }] })).data.data;
  console.log("yükleme", (await admin.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace" })).status);
  const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 }, locale: "tr-TR" })).newPage();
  page.setDefaultTimeout(6000);
  await page.goto(server.base);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector(".dynamic-table tbody tr");
  let n = 0;
  const kart = async (ad, metin) => {
    await page.locator(".dynamic-table tbody tr", { hasText: metin }).first().click();
    await page.waitForTimeout(900);
    const bas = await page.$eval(".detail-header .detail-title", x => x.innerText.trim()), ust = await page.$eval(".detail-header .eyebrow", x => x.innerText.trim());
    console.log(`${ad}\n   BAŞLIK: ${bas}\n   ÜST SATIR: ${ust}`);
    if (process.env.RESIM) await page.screenshot({ path: path.join(process.env.RESIM, `baslik-${++n}.png`) });
  };
  await kart("1 Excel kaydı, Mülk Sahibi dolu", "ÇAMLIK SİTESİ");
  await kart("2 Excel kaydı, Mülk Sahibi BOŞ", "LALE SOKAK 12");
  const yeni = async degerler => {
    await page.click(".hof-toolbar-new");
    await page.waitForSelector(".hof-modal-backdrop.is-visible .hof-form");
    if (!n || n === 2) console.log("   Yeni Kayıt formunun alanları:", (await page.$$eval(".hof-modal-backdrop.is-visible .hof-form label", l => l.map(x => x.innerText.replace(/\s+/g, " ").trim()))).join(" | "));
    for (const [ad, deger] of Object.entries(degerler)) {
      const kutu = page.locator(".hof-modal-backdrop.is-visible .hof-form label", { hasText: new RegExp(`^\\s*${ad.replace(/[()²]/g, ".")}`) }).first().locator("input, textarea, select").first();
      await kutu.click();
      await page.keyboard.type(deger, { delay: 15 });
      await page.keyboard.press("Tab");
    }
    await page.locator(".hof-modal-backdrop.is-visible button[type=submit]").last().click();
    await page.waitForSelector(".hof-toast:has-text('Yeni kayıt oluşturuldu')");
    await page.reload();
    await page.waitForSelector(".dynamic-table tbody tr");
  };
  await yeni({ "EMLAK TİPİ": "DAİRE", "ODA SAYISI": "3+1", "MÜLK SAHİBİ": "ÖRNEK SAHİP ÜÇ", "ADRES": "HAVUZLU SİTE" });
  await kart("3 yeni kayıt, Mülk Sahibi + Adres yazıldı", "HAVUZLU SİTE");
  await yeni({ "EMLAK TİPİ": "DAİRE", "ODA SAYISI": "2+1", "ADRES": "PARK KONAKLARI" });
  await kart("4 yeni kayıt, yalnız Adres yazıldı (Mülk Sahibi boş)", "PARK KONAKLARI");
  await yeni({ "EMLAK TİPİ": "VİLLA", "FİYAT": "9.900.000" });
  await kart("5 yeni kayıt, ikisi de boş", "VİLLA");
} finally {
  await browser.close();
  await server.close();
}
