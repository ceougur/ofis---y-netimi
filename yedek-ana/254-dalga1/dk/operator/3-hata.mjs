import { sun, giris, iki, metin, TARAYICI, B, dbKur } from "./ortak.mjs";
const t = await TARAYICI();
for (const [ad, kok] of iki) {
  const db = `dk_h_${ad}`; await dbKur(db, "dk_sema");
  for (const [is, hata, gecikme] of [["overview", 503], ["installations", 503], ["events", 503], ["events", "kes"], ["events", 0, 6000], ["installations", 0, 6000]]) {
    const s = await sun(kok, db, { hata: hata ? { [is]: hata } : {}, gecikme: gecikme ? { [is]: gecikme } : {} }); const c = await t.newContext(); const p = await c.newPage(); const h = await giris(p, s.adres);
    const t0 = Date.now(); await p.waitForFunction(() => !document.querySelector("#content .loading"), null, { timeout: 20000 }); const sure = Date.now() - t0; await p.waitForTimeout(200);
    console.log(ad, is, hata || `gecikme ${gecikme}`, "→", sure > 3000 ? `${Math.round(sure / 1000)} sn bekledi` : "hemen", "| kutu", (await metin(p, ".stat")).length, "aranacak", (await metin(p, ".attn")).length, "hareket", (await metin(p, ".ev")).length, "altyapı", (await metin(p, ".infra-card")).length, "| metin:", (await p.innerText("#content")).slice(0, 90).replace(/\n/g, " "));
    s.kapat(); await c.close();
  }
  // Yenile sırasında bir yanıt düşerse eldeki ekran
  const s = await sun(kok, db); const c = await t.newContext(); const p = await c.newPage(); await giris(p, s.adres); await p.waitForSelector(".stats"); s.ayar.hata.events = 503; await p.click("#refreshButton"); await p.waitForTimeout(900); console.log(ad, "Yenile + events 503 → kutu", (await metin(p, ".stat")).length); s.kapat(); await c.close();
  // Oturum düştü: yavaş 401 yeni girişi bozar mı
  { const s = await sun(kok, db); const c = await t.newContext(); const p = await c.newPage(); await giris(p, s.adres); await p.waitForSelector(".stats"); for (const k of ["overview", "installations", "events"]) s.ayar.hata[k] = 401; s.ayar.gecikme.events = 2500; await p.click("#refreshButton"); await p.waitForSelector("#login:not([hidden])"); s.ayar.hata = {}; 
    await p.waitForTimeout(300); await p.type("#loginPassword", "op-parola-1", { delay: 120 }); const once = await p.inputValue("#loginPassword"); await p.waitForTimeout(2000); console.log(ad, "401 geç yanıt: yazılan parola", once.length, "→ kalan", (await p.inputValue("#loginPassword")).length); s.kapat(); await c.close(); }
}
await t.close();
