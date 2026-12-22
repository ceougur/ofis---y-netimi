// 1.000 sınırı + Özet'ten düşen uyarı + süre (500 kurulum, 1.000+ hareket).
import { dbKur, psql, sun, giris, iki, metin, TARAYICI, B } from "./ortak.mjs";
const t = await TARAYICI();
// (A) süren uyarı + 12 yeni olay · (B) 1.000 kaydın hepsi Özet'te gösterilmeyen tür, altında 45 günlük lisans kaydı
const DURUM = {
  A: `insert into lisans.events(at,type,actor,machine,license_id,detail) select now()-(g||' hours')::interval,'trial.started','servis',md5('yeni'||g),'D'||g,'{}' from generate_series(1,12) g;`,
  B: `update lisans.events set at=at-interval '200 days'; insert into lisans.events(at,type,actor,license_id,detail) values(now()-interval '45 days','license.created','operator','LIS-B','{}');
     insert into lisans.events(at,type,actor,machine,license_id,detail) select now()-(d||' days')::interval-(k||' minutes')::interval,'check.unknown','servis',md5('bilinmeyen'||k),'X','{}' from generate_series(0,39) d, generate_series(1,30) k;`,
};
for (const [d, sql] of Object.entries(DURUM)) for (const [ad, kok] of iki) {
  const db = `dk_s_${ad}`; await dbKur(db, "dk_sema"); await psql(db, sql);
  const s = await sun(kok, db); const c = await t.newContext(); const p = await c.newPage(); await giris(p, s.adres); await p.waitForSelector(".stats"); await p.waitForTimeout(300);
  const ev = await metin(p, "#content .card .ev"); const son = await p.$$eval("#content > section:last-of-type", x => x.map(e => e.innerText.replace(/\s+/g, " ").slice(0, 160)));
  console.log(d, ad, "Özet satır", ev.length, "durduruldu", ev.filter(x => /durduruldu/.test(x)).length, "lisans", ev.filter(x => /Lisans oluşturuldu/.test(x)).length, son);
  await p.goto(`${s.adres}/admin#hareketler`); await p.waitForSelector("#eventList .ev"); const hv = await metin(p, ".ev");
  console.log("   Hareketler", hv.length, "durduruldu", hv.filter(x => /durduruldu/.test(x)).length, "lisans oluşturuldu", hv.filter(x => /Lisans oluşturuldu/.test(x)).length, await metin(p, "#eventNote"));
  s.kapat(); await c.close();
}
await dbKur("dk_buyuk", "dk_sema");
await psql("dk_buyuk", `insert into lisans.installations(machine,version,office_name,contact,phone,note,first_seen,last_seen,trial_id,trial_started_at,trial_expires_at)
  select m(g),'2.5.3',case when g%3=0 then '' else 'Uydurma Ofis '||g end,'Kişi '||g,'0500 000 '||g,'not',now()-interval '100 days',now()-(g||' hours')::interval,'T'||g,now()-interval '100 days',now()+((g%200-100)||' days')::interval from generate_series(100,586) g;
  insert into lisans.events(at,type,actor,machine,license_id,detail) select now()-(g||' hours')::interval,case when g%2=0 then 'license.stop_sent' else 'trial.started' end,'servis',m(100+(g%5)),'L'||(g%5),'{"contact":"Kişi"}' from generate_series(1,1200) g;`);
for (const tur of [1, 2]) for (const [ad, kok] of iki) {
  const s = await sun(kok, "dk_buyuk"); const c = await t.newContext(); const p = await c.newPage(); await giris(p, s.adres); await p.waitForSelector(".stats");
  const r = {};
  for (const [v, sec] of [["ozet", ".stats"], ["kullananlar", "#installList .row"], ["hareketler", "#eventList .ev"]]) {
    r[v] = [];
    for (let i = 0; i < 5; i++) {
      await p.evaluate(() => (location.hash = "ayarlar")); await p.waitForTimeout(250);
      r[v].push(await p.evaluate(async ([v, sec]) => { const t0 = performance.now(); location.hash = v; while (!document.querySelector(sec)) await new Promise(k => setTimeout(k, 4)); await new Promise(k => requestAnimationFrame(() => setTimeout(k, 0))); return Math.round(performance.now() - t0); }, [v, sec]));
    }
  }
  const b = a => s.ayar.cagri.filter(x => x.action === a).at(-1)?.bayt;
  console.log("süre", tur, ad, JSON.stringify(r), "bayt overview", b("overview"), "installations", b("installations"), "events", b("events"));
  s.kapat(); await c.close();
}
await t.close();
