// DENEME: WebKit sayfa yenilenirken neden çöküyor? Çöküş raporu + tek tek dışarıda bırakma (başlık, analiz penceresi, dosya seçimi, ağ adresi).
import { agAdresi, ayar, bekle, cokusRaporu, PASS, programAc } from "./motor-ortak.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";
const modal = ".hof-modal-backdrop.is-visible";
const kos = async (ad, { coopSil = false, adres = "127.0.0.1", analiz = "excel", rapor = false, tur = 1 } = {}) => {
  const sonuclar = [];
  for (let n = 0; n < tur; n += 1) {
    ayar.coopSil = coopSil; const { app, excel, BASE } = await programAc(adres); const browser = await tarayiciAc(); const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" })).newPage(); let s = "";
    const giris = async () => { await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click('#hof-auth button[type="submit"]')]); };
    try {
      await giris(); await page.waitForSelector("#hof-start .hof-drop", { timeout: 10000 });
      await (await page.$("#hof-start .hof-drop input[type=file]")).setInputFiles(excel); await page.waitForSelector(`${modal} .hof-mapping`, { timeout: 15000 });
      await Promise.all([page.waitForEvent("load", { timeout: 15000 }), page.click(`${modal} [data-mode="replace"]`)]);
      if (analiz === "excel" || analiz === "yeni-oturum") { await page.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 }); await page.click(".hof-analysis-result [data-general]"); await bekle(1000); } else await bekle(150);
      let p = page;
      if (analiz === "yeni-oturum") { p = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" })).newPage(); await p.goto(`${BASE}/`); await p.fill("#hof-auth input[name=username]", "admin"); await p.fill("#hof-auth input[name=password]", PASS); await Promise.all([p.waitForEvent("load", { timeout: 15000 }), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector(".dynamic-table tbody tr", { timeout: 15000 }); await bekle(800); p.evaluate(() => { window.HOF.runAnalysis(); }).catch(() => null); await p.waitForSelector(".hof-analysis-result:not([hidden])", { timeout: 20000 }); await p.click(".hof-analysis-result [data-done], .hof-analysis-result [data-general]"); await bekle(1000); }
      s = await p.reload({ timeout: 12000 }).then(() => "yüklendi", e => `ÇÖKTÜ/TAKILDI (${String(e.message).split("\n")[0]})`);
    } catch (e) { s = `HATA ${String(e.message).split("\n")[0]}`; }
    sonuclar.push(s); await Promise.race([browser.close().catch(() => null), bekle(3000)]); await app.close?.();
  }
  console.log(`DENEY ${ad}: ${sonuclar.join(" | ")}`); if (rapor) await cokusRaporu();
};
await kos("temel", { rapor: true });
await kos("başlık (cross-origin-opener-policy) yok", { coopSil: true, tur: 2 });
await kos("ağ adresinden (ofisteki ikinci bilgisayar gibi)", { adres: agAdresi(), tur: 2 });
await kos("analiz penceresi beklenmeden yenile", { analiz: "yok", tur: 2 });
await kos("dosya seçilmemiş yeni oturumda analiz penceresi", { analiz: "yeni-oturum", tur: 2 });
console.log(`motor ${motorAdi} bitti`); process.exit(0);
