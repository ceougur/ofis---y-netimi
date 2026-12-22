import { dbKur, psql, sun, giris, iki, metin, TARAYICI, B } from "./ortak.mjs"; import fs from "node:fs";
await dbKur("dk_sema"); await psql("dk_sema", fs.readFileSync(`${B}/betik/tohum.sql`, "utf8"));
const t = await TARAYICI();
for (const [ad, kok] of iki) {
  await dbKur(`dk_${ad}`, "dk_sema"); const s = await sun(kok, `dk_${ad}`); const c = await t.newContext({ viewport: { width: 1280, height: 900 } }); const p = await c.newPage(); const h = await giris(p, s.adres);
  await p.waitForSelector(".stats"); await p.waitForTimeout(300); console.log(`\n=== ${ad} ÖZET`); console.log(await metin(p, ".stat")); console.log(await metin(p, ".attn")); console.log(await metin(p, ".attention-missing")); console.log(await metin(p, ".ev"));
  await p.screenshot({ path: `${B}/cikti/${ad}-ozet.png`, fullPage: true });
  for (const v of ["kullananlar", "hareketler"]) { await p.goto(`${s.adres}/admin#${v}`); await p.waitForSelector(v === "kullananlar" ? "#installList .row, #installList .empty" : "#eventList"); console.log(`--- ${v}`, await metin(p, ".chip")); console.log((await metin(p, v === "kullananlar" ? "#installList > .rows > .row, .old-trials > summary" : ".ev")).slice(0, 25)); await p.screenshot({ path: `${B}/cikti/${ad}-${v}.png`, fullPage: true }); }
  await p.goto(`${s.adres}/admin#lisanslar`); await p.click('[data-act=open-license][data-id="LIS-A"]'); await p.waitForSelector("[data-history] .ev"); console.log("--- lisans kartı", (await metin(p, "[data-history] .ev")).length, (await metin(p, "[data-history] .ev")).slice(-3)); await p.screenshot({ path: `${B}/cikti/${ad}-lisans.png` });
  console.log("HATALAR", h, "img", await p.$$eval("#content img, #modal img", x => x.length)); s.kapat(); await c.close();
}
await t.close();
