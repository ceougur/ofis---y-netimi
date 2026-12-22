// Müşteri isteği 1 (D BM-254-MUSTERI-1): tablonun sütun sırası kendiliğinden değişiyor mu? Uydurma kişi adı yok; örnek veri.
// Kullanım: KOK=<program kökü> RESIM=<klasör> node sutun-sirasi.mjs
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const KOK = process.env.KOK;
const { startTestServer, loginAdmin, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
const { chromium } = createRequire("/home/user/ofis---y-netimi/package.json")("playwright");
const SEKME = "SATILIK DAİRE";
const BASLIK = ["İLAN TARİHİ", "EMLAK TİPİ", "METREKARE (M²)", "ODA SAYISI", "BİNA YAŞI", "KAT", "ISINMA", "ASANSÖR", "OTOPARK"];
const SATIR = [
  ["19.12.2026", "DAİRE", "157M²", "4+1", "0", "ZEMİN ÜSTÜ", "MERKEZİ", "VAR", "YERALTI"],
  ["19.12.2026", "DAİRE", "140M²", "4+1", "0", "DÜKKAN+2", "MERKEZİ", "VAR", "2 ADET"],
  ["18.12.2026", "DAİRE", "155M²", "4+1", "12", "3/4", "DOĞALGAZ", "", ""],
];
const server = await startTestServer();
const browser = await chromium.launch();
try {
  const admin = await loginAdmin(server);
  const staged = (await admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "ornek.xlsx", sheets: [{ name: SEKME, matrix: [BASLIK, ...SATIR] }] })).data.data;
  const commit = await admin.post("/api/workspace/dataset/commit", { stageId: staged.stageId, mode: "replace" });
  console.log("yükleme", commit.status);
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: "tr-TR" })).newPage();
  page.setDefaultTimeout(6000);
  await page.goto(server.base);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForSelector(".dynamic-table thead th");
  const basliklar = () => page.$$eval(".dynamic-table thead th", list => list.map(th => th.innerText.replace(/\s+/g, " ").trim()));
  const yaz = async ad => {
    await page.waitForTimeout(1200);
    const bas = await basliklar();
    const ayni = JSON.stringify(bas.map(b => b.toLocaleUpperCase("tr-TR"))) === JSON.stringify(BASLIK);
    console.log(`${ad}\n   ${ayni ? "AYNI SIRA" : "SIRA DEĞİŞTİ"}: ${bas.join(" | ")}`);
    if (process.env.RESIM) await page.screenshot({ path: path.join(process.env.RESIM, `${ad.replace(/[^0-9A-Za-z]+/g, "-").slice(0, 40)}.png`) });
  };
  await yaz("1 ilk yukleme");
  const yeni = async degerler => {
    await page.click(".hof-toolbar-new");
    await page.waitForSelector(".hof-modal-backdrop.is-visible .hof-form");
    for (const [ad, deger] of Object.entries(degerler)) {
      const kutu = page.locator(".hof-modal-backdrop.is-visible .hof-form label", { hasText: new RegExp(`^\\s*${ad.replace(/[()²]/g, ".")}`) }).first().locator("input, textarea, select").first();
      await kutu.click();
      await page.keyboard.type(deger, { delay: 20 });
      await page.keyboard.press("Tab");
    }
    if (process.env.RESIM) await page.screenshot({ path: path.join(process.env.RESIM, "form.png") });
    await page.locator(".hof-modal-backdrop.is-visible button[type=submit]").last().click();
    await page.waitForSelector(".hof-toast:has-text('Yeni kayıt oluşturuldu')");
    const son = (await admin.get("/api/workspace/records")).data.data[0];
    console.log("   kayıtta saklanan alanlar:", Object.keys(son.values).filter(a => !a.startsWith("__")).join(" | "));
    await page.reload();
    await page.waitForSelector(".dynamic-table thead th");
  };
  await yeni({ "İLAN TARİHİ": "21.12.2026", "EMLAK TİPİ": "DAİRE", "METREKARE (M²)": "125M²", "ODA SAYISI": "3+1", "BİNA YAŞI": "0", "KAT": "ZEMİN+3", "ISINMA": "MERKEZ", "ASANSÖR": "VAR", "OTOPARK": "VAR" });
  await yaz("2 butun alanlari dolu yeni kayit");
  await yeni({ "EMLAK TİPİ": "DAİRE", "ODA SAYISI": "3+1", "KAT": "2" });
  await yaz("3 uc alani dolu yeni kayit");
  const kayit = (await admin.get("/api/workspace/records")).data.data[0];
  const duz = await admin.post("/api/workspace/overrides", { sourceName: kayit.sourceName, caseKey: kayit.caseKey, changes: { "İLAN TARİHİ": "22.12.2026" }, field: "İLAN TARİHİ", value: "22.12.2026" });
  console.log("   eksik tarihi sonradan yazma yanıtı", duz.status);
  await page.reload();
  await page.waitForSelector(".dynamic-table thead th");
  await yaz("4 eksik tarih sonradan yazildi");
  const kolonlar = (await admin.get(`/api/workspace/sources/columns?tab=${encodeURIComponent(SEKME)}`)).data.data;
  console.log("   Yeni Kayıt formunun alan sırası:", kolonlar.columns.join(" | "));
} finally {
  await browser.close();
  await server.close();
}
