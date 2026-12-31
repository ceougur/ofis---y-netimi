// DENEME: hof-home.css gecikince betikler onu bekliyor mu? (yeni ana ekranın "biçem geldi mi" denetimi). Her motor aynı ölçümle: giriş ekranı, 12 yenileme.
import { ayar, bekle, bugunkuIstemci, programAc } from "./motor-ortak.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";
for (const [cesit, ek] of [["bugünkü", { publicDir: bugunkuIstemci() }], ["çözüm adayı", {}]]) {
  const { app, BASE } = await programAc("127.0.0.1", ek); const browser = await tarayiciAc();
  for (const ms of [0, 50, 500, 1500]) {
    ayar.bicemGecikme = ms; const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "tr-TR" })).newPage(); let eski = 0; const N = 12; let iz = "";
    for (let i = 0; i < N; i += 1) { if (i) await page.reload(); else await page.goto(`${BASE}/`); await page.waitForSelector("#hof-auth input[name=username]", { timeout: 15000 }); const yeni = await page.evaluate(() => document.documentElement.classList.contains("hof-home")); if (!yeni) eski += 1; iz += yeni ? "." : "X"; }
    console.log(`DENEY ${motorAdi}, ${cesit}, hof-home.css ${ms} ms gecikmeli: eski ekran ${eski} / ${N} ${iz}`); await page.close();
  }
  await Promise.race([browser.close().catch(() => null), bekle(2500)]); await app.close?.();
}
console.log(`motor ${motorAdi} bitti`); process.exit(0);
