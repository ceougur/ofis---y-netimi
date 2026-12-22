// (1) süren uyarı Özet'ten düşer mi  (2) B1'in eski kodda önceden Kullananlar'a girilmiş hâli  (3) açılır liste işlemden sonra kapanır mı
import { dbKur, psql, sun, giris, iki, metin, TARAYICI, B } from "./ortak.mjs";
const t = await TARAYICI();
for (const [ad, kok] of iki) {
  const db = `dk_x_${ad}`; await dbKur(db, "dk_sema");
  await psql(db, `insert into lisans.events(at,type,actor,machine,license_id,detail) select now()-(g*2||' days')::interval-interval '3 hours','trial.started','servis',md5('yeni'||g),'D'||g,'{}' from generate_series(1,12) g;`);
  const s = await sun(kok, db); const c = await t.newContext(); const p = await c.newPage(); await giris(p, s.adres); await p.waitForSelector(".stats"); await p.waitForTimeout(300);
  const ev = await metin(p, "#content .card .ev");
  console.log(ad, "Özet satır", ev.length, "| süren 'durduruldu' satırı", ev.filter(x => /durduruldu/.test(x)).length);
  await p.goto(`${s.adres}/admin#hareketler`); await p.waitForSelector("#eventList .ev"); const hv = await metin(p, ".ev");
  console.log(ad, "Hareketler toplam", hv.length, "| ilk 'durduruldu' sırası", hv.findIndex(x => /durduruldu/.test(x)) + 1);
  await p.click(".tabs a[data-view=kullananlar]"); await p.waitForSelector("#installList .row"); await p.click(".tabs a[data-view=ozet]"); await p.waitForSelector(".stats"); await p.waitForTimeout(400);
  await psql(db, "select lisans.fill_installation(m(2),'Yeni Ofis','Veli Örnek','veli@ornek.test','0500 000 00 99');");
  await p.click(".tabs a[data-view=kullananlar]"); await p.waitForSelector("#installList .row");
  await p.click(`#installList .row[data-machine="${await psql(db, "select m(2);")}"]`); await p.waitForSelector(".kv");
  console.log(ad, "Kullananlar önceden açılmışsa kart:", (await metin(p, ".kv dd")).slice(0, 3));
  s.kapat(); await c.close();
}
await t.close();
