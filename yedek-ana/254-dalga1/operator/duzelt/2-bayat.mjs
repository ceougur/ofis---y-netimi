// Özet açıkken başka yerden (program) bilgi gelir; operatör sonra ofisi açar ve yalnız NOT yazar.
import { dbKur, psql, sun, giris, iki, metin, TARAYICI, B } from "./ortak.mjs";
const t = await TARAYICI();
for (const yol of ["kullananlar", "ozet"]) for (const [ad, kok] of iki) {
  const db = `dk_b_${ad}`; await dbKur(db, "dk_sema"); const s = await sun(kok, db); const c = await t.newContext(); const p = await c.newPage(); const h = await giris(p, s.adres); await p.waitForSelector(".stats"); await p.waitForTimeout(300);
  const no = yol === "ozet" ? 4 : 2; const m = await psql(db, `select m(${no});`);
  if (yol === "ozet") await psql(db, `update lisans.installations set contact='',email='',office_name='' where machine=m(4);`); // telefonu var, adı yok → satır
  if (yol === "ozet") { await p.click("#refreshButton"); await p.waitForTimeout(500); }
  await psql(db, `select lisans.fill_installation(m(${no}),'Yeni Ofis','Veli Örnek','veli@ornek.test','0500 000 00 99');`);
  if (yol === "kullananlar") { await p.click('.tabs a[data-view=kullananlar]'); await p.waitForSelector("#installList .row"); console.log(ad, yol, "satır:", await metin(p, `#installList .row[data-machine="${m}"]`)); }
  await p.click(`[data-act=open-installation][data-machine="${m}"]`); await p.waitForSelector(".kv"); console.log(ad, yol, "kart:", (await metin(p, ".kv dd")).slice(0, 3));
  await p.click('[data-do=edit]'); await p.fill('[name=note]', "arandı, salı dönecek"); await p.click('#modalBody button[type=submit]'); await p.waitForSelector(".kv"); await p.waitForTimeout(400);
  console.log(ad, yol, "VT  :", await psql(db, `select office_name,contact,phone,email,note from lisans.installations where machine=m(${no});`), "| hata", h.filter(x => !x.includes("inline")));
  s.kapat(); await c.close();
}
await t.close();
