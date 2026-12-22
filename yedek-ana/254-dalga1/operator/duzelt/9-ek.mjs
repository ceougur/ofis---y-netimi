// Düzeltmenin üç hâli: (1) Kullananlar önceden açıkken gelen bilgi + yalnız not → bilgi durur; (2) yalnız kurulum listesi / yalnız hareketler okunamıyor → ekranda ne yazar; (3) 1.000 sınırı → Özet cümlesi
import { dbKur, psql, sun, giris, iki, metin, TARAYICI, B } from "./ortak.mjs";
const t = await TARAYICI();
for (const [ad, kok] of iki) {
  const db = `ana_e_${ad}`; await dbKur(db, "dk_sema"); const s = await sun(kok, db); const c = await t.newContext({ viewport: { width: 1280, height: 900 } }); const p = await c.newPage(); const h = await giris(p, s.adres); await p.waitForSelector(".stats");
  await p.click(".tabs a[data-view=kullananlar]"); await p.waitForSelector("#installList .row");
  await psql(db, "select lisans.fill_installation(m(2),'Yeni Ofis','Veli Örnek','veli@ornek.test','0500 000 00 99');");
  await p.click(`#installList .row[data-machine="${await psql(db, "select m(2);")}"]`); await p.waitForSelector(".kv"); console.log(ad, "1 kart:", (await metin(p, ".kv dd")).slice(0, 3));
  await p.click("[data-do=edit]"); await p.fill("[name=note]", "arandı"); await p.click("#modalBody button[type=submit]"); await p.waitForSelector(".kv"); await p.waitForTimeout(400);
  console.log(ad, "1 VT  :", await psql(db, "select office_name,contact,phone,email,note from lisans.installations where machine=m(2);"));
  await p.evaluate(() => { const k = document.querySelector("#modalClose"); if (k?.offsetParent) k.click(); });
  for (const is of ["installations", "events"]) { s.ayar.hata = { [is]: 503 }; await p.click(".tabs a[data-view=ozet]"); await p.waitForSelector(".stats, .empty"); await p.waitForTimeout(500); console.log(ad, "2", is, "kutular:", await metin(p, ".stat"), "| boş:", await metin(p, ".empty"), "| hareket", (await metin(p, ".ev")).length); await p.screenshot({ path: `./tmp/${ad}-${is}-yok.png`, fullPage: true }); await p.click(".tabs a[data-view=ayarlar]"); await p.waitForTimeout(300); }
  s.ayar.hata = {}; await psql(db, "delete from lisans.events; insert into lisans.events(at,type,actor,machine,license_id,detail) select now()-(g||' minutes')::interval,'check.unknown','program',md5('b'||(g%30)),'Y'||(g%30),'{}' from generate_series(1,1100) g;");
  await p.click(".tabs a[data-view=ozet]"); await p.waitForSelector(".stats"); await p.waitForTimeout(500); console.log(ad, "3 sınır:", await metin(p, ".empty"), "| hareket", (await metin(p, ".ev")).length);
  await psql(db, "delete from lisans.events;"); await p.click("#refreshButton"); await p.waitForTimeout(700); console.log(ad, "3 hiç kayıt yok:", await metin(p, ".empty"), "| hata", h.filter(x => !/inline|503/.test(x)));
  s.kapat(); await c.close();
}
await t.close();
