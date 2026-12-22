// Her işlemden sonra: Kullananlar sekmeleri = satır sayısı = Özet kutuları = gerçek SQL'den ayrı hesap.
import { dbKur, psql, sun, giris, metin, TARAYICI, B } from "./ortak.mjs";
const t = await TARAYICI();
const db = "dk_akis";
await dbKur(db, "dk_sema");
const s = await sun("/root/destek-ortam/ana-yk/site-om", db);
const c = await t.newContext({ viewport: { width: 1280, height: 900 } });
const p = await c.newPage();
const h = await giris(p, s.adres);
await p.waitForSelector(".stats");
const m = n => psql(db, `select m(${n});`);
let fark = 0;
const BEK = `with x as (select lisans.installation_json(i,l) j, i.trial_expires_at te from lisans.installations i left join lateral lisans.best_license(i.machine) l on true),
 y as (select j->>'state' s from x where not (j->>'state'='trial_expired' and j->>'officeName'='' and j->>'contact'='' and j->>'phone'='' and j->>'email'=''
   and (j->>'note'='' or j->>'note' ~ '^Kişisel bilgiler silindi \\(KVKK\\) · [0-9.]{10}$')
   and (now() at time zone 'Europe/Istanbul')::date >= ((te at time zone 'Europe/Istanbul')::date + interval '2 months')::date))
 select count(*)||','||count(*) filter (where s='trial')||','||count(*) filter (where s='trial_expired')||','||count(*) filter (where s='licensed')||','||count(*) filter (where s in ('blocked','license_expired','none')) from y;`;
async function git(v) {
  await p.evaluate(() => { const k = document.querySelector("#modalClose"); if (k?.offsetParent) k.click(); });
  await p.click(`.tabs a[data-view=${v}]`);
  await p.waitForFunction(() => !document.querySelector("#content .loading"));
  await p.waitForTimeout(250);
}
const cipler = async () => (await p.$$eval(".chip b", x => x.map(e => e.textContent))).join(",");
async function olc(ad) {
  await p.waitForTimeout(500);
  const v0 = await p.evaluate(() => location.hash.slice(1) || "ozet");
  const yerinde = v0 === "kullananlar" ? await cipler() : "-";
  await git("kullananlar");
  const k = await cipler();
  const satir = await p.$$eval("#installList > .rows > .row", x => x.length);
  await git("ozet");
  const o = (await p.$$eval(".stat strong", x => x.map(e => e.textContent))).slice(0, 4).join(",");
  const b = await psql(db, BEK);
  const ok = k === b && o === b.split(",").slice(0, 4).join(",") && String(satir) === b.split(",")[0] && (yerinde === "-" || yerinde === b);
  if (!ok) fark++;
  console.log(ok ? "OK  " : "FARK", ad, "| VT", b, "| yerinde", yerinde, "| Kullananlar", k, "satır", satir, "| Özet", o);
}
async function ac(n, giz) {
  await git("kullananlar");
  if (giz) await p.click(".old-trials > summary");
  await p.click(`#installList .row[data-machine="${await m(n)}"]`);
  await p.waitForSelector(".kv");
}
async function lisansAc(id) {
  await git("lisanslar");
  await p.click(`[data-act=open-license][data-id="${id}"]`);
  await p.waitForSelector(".kv");
}
const yap = ad => p.click(`[data-do=${ad}]`);
const gonder = async () => { await p.click("#modalBody button[type=submit]"); await p.waitForTimeout(700); };
await git("kullananlar"); await olc("başlangıç");
await ac(10, true); await yap("edit"); await p.fill("[name=phone]", "0500 000 00 10"); await gonder(); await olc("gizliye telefon");
await ac(10); await yap("edit"); await p.fill("[name=phone]", ""); await gonder(); await olc("telefon boşaltıldı");
await ac(11, true); await yap("extend-trial"); await gonder(); await olc("gizli denemeyi uzat");
await ac(22, true); await yap("give"); await p.fill("[name=customer]", "Yeni Müşteri"); await gonder(); await olc("gizliye lisans ver");
await ac(13); await yap("trial-block"); await gonder(); await olc("denemeyi engelle");
await ac(13); await yap("trial-unblock"); await gonder(); await olc("engeli kaldır");
await ac(13); await yap("forget"); await gonder(); await olc("KVKK (eski deneme)");
await ac(1); await yap("forget"); await gonder(); await olc("KVKK (süren deneme)");
console.log("aranacak", await metin(p, ".attn b"), await metin(p, ".attention-missing"));
await lisansAc("LIS-A"); await yap("block"); await gonder(); await olc("lisans engelle");
await lisansAc("LIS-A"); await yap("unblock"); await gonder(); await olc("lisans engeli kaldır");
await lisansAc("LIS-A"); await yap("release"); await gonder(); await olc("bilgisayardan ayır");
await lisansAc("LIS-B"); await yap("delete"); await gonder(); await olc("boştaki lisansı kaldır");
await git("hareketler"); console.log((await metin(p, ".ev")).slice(0, 4));
await git("kullananlar");
const kod = (await m(10)).toUpperCase().match(/.{4}/g).join("-");
for (const [ad, q] of [["tam", kod], ["kısmi", kod.slice(0, 14)], ["boşluk", "   "]]) {
  await p.fill("#installSearch", q);
  const r = [];
  for (const ch of await p.$$(".chip")) { await ch.click(); r.push(`${await p.$$eval("#installList > .rows > .row", x => x.length)}${(await p.$(".old-trials")) ? "+g" : ""}`); }
  console.log("arama", ad, r.join(" "));
}
await p.fill("#installSearch", kod); await p.click("#installList .row"); await p.waitForSelector(".kv"); await p.waitForTimeout(300);
console.log("gizli kart geçmiş satırı", (await metin(p, "[data-history] .ev")).length);
console.log("TOPLAM FARK", fark, h.filter(x => !x.includes("inline")));
s.kapat(); await t.close();
