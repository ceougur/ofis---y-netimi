// DENEME: Safari'nin deneme motorunda (WebKit) stokta "Ürünü Aç" düğmesi kaçıncı basışta kaydediyor? Son kutu klavyeyle yazılır, düğme <ms> basılı tutulur. Masaüstü (fare) ve iPad (dokunma).
import { devices } from "playwright";
import { bekle, bugunkuIstemci, PASS, programAc } from "./motor-ortak.mjs";
import { motorAdi, tarayiciAc } from "./tarayici.mjs";
const modal = ".hof-modal-backdrop.is-visible"; const dugme = `${modal} form button[type="submit"]`;
for (const [cesit, ek] of [["bugünkü", { publicDir: bugunkuIstemci() }], ["çözüm adayı", {}]]) {
  const { app, BASE } = await programAc("127.0.0.1", ek); const browser = await tarayiciAc();
  for (const cihaz of ["fare", "dokunma"]) try {
    const { defaultBrowserType: _, ...ipad } = devices["iPad Pro 11 landscape"]; const page = await (await browser.newContext(cihaz === "fare" ? { viewport: { width: 1440, height: 1000 }, locale: "tr-TR" } : { ...ipad, locale: "tr-TR" })).newPage();
    await page.goto(`${BASE}/`); await page.fill("#hof-auth input[name=username]", "admin"); await page.fill("#hof-auth input[name=password]", PASS); await page.click('#hof-auth button[type="submit"]'); await page.waitForSelector("#hof-sidecard", { state: "attached", timeout: 20000 }); await bekle(1500);
    for (const [i, ms] of (cihaz === "fare" ? [0, 30, 60, 120, 250, 500] : [0, 0, 0]).entries()) {
      const urun = `${cihaz} ${i}x`;
      await page.evaluate(m => [...document.querySelectorAll(`${m} .hof-modal-close`)].reverse().forEach(b => b.click()), modal); await bekle(700);
      await page.evaluate(() => document.querySelector('#hof-sidecard [data-action="stock"]').click()); await page.waitForSelector(".hof-stock-modal [data-act=new]"); await bekle(400);
      await page.evaluate(() => document.querySelector(".hof-stock-modal [data-act=new]").click()); await page.waitForSelector(`${modal} select[name="unit"]`); await bekle(500);
      await page.fill(`${modal} input[name="name"]`, urun); await page.selectOption(`${modal} select[name="unit"]`, "Kg"); await page.click(`${modal} input[name="unitPrice"]`); await page.keyboard.type("100", { delay: 40 });
      await page.locator(dugme).scrollIntoViewIfNeeded(); await bekle(300);
      let basis = 0;
      for (; basis < 3;) {
        if (!(await page.locator(dugme).count())) break; basis += 1; const k = await page.locator(dugme).last().boundingBox(); const x = k.x + k.width / 2, y = k.y + k.height / 2;
        if (cihaz === "dokunma") await page.touchscreen.tap(x, y); else { await page.mouse.move(x, y, { steps: 5 }); await page.mouse.down(); if (ms) await bekle(ms); await page.mouse.up(); }
        await bekle(1200);
      }
      const veri = await page.evaluate(async () => (await (await fetch("/api/workspace/stock")).json())); const var_ = JSON.stringify(veri).includes(`"${urun}"`);
      console.log(`DENEY ${motorAdi} ${browser.version()}, ${cesit}, ${cihaz}${cihaz === "fare" ? ` ${ms} ms basılı` : ""}: ${var_ ? "kaydoldu" : "KAYDOLMADI"} · ${basis}. basışta`);
    }
    await page.close();
  } catch (e) { console.log(`HATA ${motorAdi}, ${cesit}, ${cihaz}: ${String(e.message).slice(0, 300)}`); }
  await Promise.race([browser.close().catch(() => null), bekle(2500)]); await app.close?.();
}
console.log(`motor ${motorAdi} bitti`); process.exit(0);
