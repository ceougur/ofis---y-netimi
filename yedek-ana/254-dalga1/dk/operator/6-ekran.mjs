// Telefon / dar / koyu görünüm, uzun ofis adı, klavye.
import { dbKur, psql, sun, giris, iki, TARAYICI, B } from "./ortak.mjs";
const t = await TARAYICI();
const uzun = "Uzunofisadı".repeat(10);
for (const [ad, kok] of iki) for (const [ek, w, sema] of [["telefon", 375, "light"], ["koyu", 1280, "dark"], ["dar", 320, "dark"]]) {
  const db = `dk_e_${ad}`;
  await dbKur(db, "dk_sema");
  await psql(db, `update lisans.installations set office_name='${uzun}' where machine=m(21);
    update lisans.events set detail='{"reason":"in_use"}',type='license.rejected' where type='license.stop_sent' and id%2=0;`);
  const s = await sun(kok, db);
  const c = await t.newContext({ viewport: { width: w, height: 800 }, colorScheme: sema });
  const p = await c.newPage();
  await giris(p, s.adres); await p.waitForSelector(".stats"); await p.waitForTimeout(300);
  const o = [];
  for (const v of ["ozet", "kullananlar", "hareketler", "kart"]) {
    if (v === "kart") {
      await p.goto(`${s.adres}/admin#lisanslar`); await p.click('[data-act=open-license][data-id="LIS-A"]'); await p.waitForSelector("[data-history] .ev");
    } else if (v !== "ozet") { await p.goto(`${s.adres}/admin#${v}`); await p.waitForTimeout(400); }
    await p.$$eval("details", x => x.forEach(d => (d.open = true)));
    const tasma = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const govde = v === "kart" ? await p.$eval("#modalBody", b => b.scrollWidth - b.clientWidth) : "";
    o.push(`${v}: taşma ${tasma} ${govde}`);
    if (v === "kart") await p.$eval("#modalBody .history", x => x.scrollIntoView());
    await p.screenshot({ path: `${B}/cikti/${ad}-${ek}-${v}.png` });
  }
  console.log(ad, ek, w, o.join(" | "));
  if (ad === "yeni") console.log("  açılır satır", await p.$eval("#modalBody summary", x => [getComputedStyle(x).color, x.getBoundingClientRect().height, getComputedStyle(x).fontSize].join(" ")));
  if (ad === "yeni" && ek === "koyu") {
    await p.$$eval("details", x => x.forEach(d => (d.open = false)));
    await p.focus("#modalClose");
    const d = [];
    for (let i = 0; i < 16; i++) {
      await p.keyboard.press("Tab");
      d.push(await p.evaluate(() => { const a = document.activeElement; return (document.querySelector("#modal").contains(a) ? "" : "DIŞARI:") + (a.tagName === "SUMMARY" ? "SUMMARY" : a.id || a.innerText?.slice(0, 14)); }));
    }
    console.log("  Sekme", d.join(" > "));
    await p.focus("#modalBody summary"); await p.keyboard.press("Enter");
    console.log("  Enter → görünen gün", await p.$$eval("#modalBody details[open] .ev-day", x => x.length));
  }
  s.kapat(); await c.close();
}
await t.close();
