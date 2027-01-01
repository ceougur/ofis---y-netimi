// 2.5.8 S-258-91 = A — taksit indiriminin uç hâlleri. Kart 12.000, 6 × 2.000 (ilk vade 05.12), indirim 1.200. Beklenen sayılar ELLE yazıldı; devredilmemiş = devredilmiş.
// "NASIL BOZULUR?": 1) taksitleri yazılmamış kartta indirim borca gider, kart onu saymaz; 2) indirimden önce yazılmış yanlış kayıt (tahsilat, karttan tahsilat, iade, Alacak Yaz, Mahsup Et) silinince, düzeltilince
// indirim eski paylarında kalır; silinen geri yüklenince ilk hâline dönmez; 3) fatura taksitsiz kaydedilip yeniden taksitlendirilince indirim karta bağlanmaz; 4) indirimin günü kartın açılışından önceye ya da
// kartın / faturanın günü indirimden sonraya alınır; 5) indirim kartın kalanından büyük yapılır; 6) indirimden SONRA yazılmış kayıt silinince ya da eski kaydın yalnız notu değişince paylar yer
// değiştirir (değiştirmemeli); 7) indirimden önceki para eski borca gitmişken o borç silinir, azaltılır, geri gelir: para karta geçer / karttan çıkar.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Yalnız ilk açık taksitleri dolduran: eşit hücrelerinde 1.800 yerine 800 / 2.000. Son taksitten düşeni de eşit bölen: "son" hücrelerinde 2.000 × 5, 800 beklenir.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { DEVIR_GUNU, OCAK, borcKarti, borcYaz, cek, elle, kart, karttan, kos, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { kisi } from "./fixtures/yetki-258-ortak.mjs";
import { createLogger } from "../server/lib/logger.mjs";

const TAKSIT = { count: 6, firstDue: "2026-12-05", everyMonths: 1 };
const indirim = (gun, spread = "equal") => elle(gun, async (p, o) => { o.i = (await p.ok("indirim", p.api.post(p.w(`plans/${o.k[0]}/discount`), { amount: "1200", spread }))).entryId; });
const KARTLAR = {
  "Mevcut Borç": [borcYaz("01.11", 12000), borcKarti("05.11", "05.11", 12000, 6, "05.12")],
  "Yeni Borç": [kart("05.11", 6, 2000, "05.12")],
  Fatura: [elle("05.11", async (p, o) => {
    const f = await p.fatura(o.C, "2026-11-05", 12, { rest: "installments", installments: TAKSIT }, { fiyat: 1000 });
    o.f.push(f);
    o.k.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId);
  })],
  "faturalı Mevcut Borç": [elle("01.11", async (p, o) => { o.f.push(await p.fatura(o.C, "2026-11-01", 12, { rest: "open" }, { fiyat: 1000 })); }), borcKarti("05.11", "05.11", 12000, 6, "05.12")],
};
// Yanlış kayıt: [yaz, sil, düzelt → 400 TL]. Adı kaydın türüdür.
const satirAdresi = o => `accounts/${o.C}/entries/${o.y}`;
const cariSatiri = kind => [
  async (p, o) => { o.y = (await p.kayit(o.C, kind, 4000, "2026-12-08")).entryId; },
  (p, o) => p.ok("sil", p.api.del(p.w(`${satirAdresi(o)}?cashForce=1`))),
  (p, o) => p.ok("düzelt", p.api.put(p.w(satirAdresi(o)), { kind, amount: "400", date: "2026-12-08", note: "x", similarOk: true, cashForce: true })),
];
const YANLIS = {
  Tahsilat: cariSatiri("in"),
  "Alacak Yaz": cariSatiri("credit"),
  "karttan tahsilat": [
    async (p, o) => { await p.karttan(o.C, 4000, "2026-12-08", o.k[0]); o.y = (await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)))).entries.find(row => row.amount === 4000).id; },
    (p, o) => p.ok("sil", p.api.del(p.w(`plans/${o.k[0]}/entries/${o.y}?cashForce=1`))),
    (p, o) => p.ok("düzelt", p.api.put(p.w(`plans/${o.k[0]}/entries/${o.y}`), { amount: "400", date: "2026-12-08", cashForce: true })),
  ],
  iade: [async (p, o) => { o.y = await p.iade(o.C, o.f[0], "2026-12-08", 4); }, (p, o) => p.iptal(o.y)],
  "Mahsup Et": [
    async (p, o) => {
      const alis = await p.fatura(o.C, "2026-12-08", 4, { rest: "open" }, { kind: "purchase", fiyat: 1000 });
      o.y = (await p.ok("mahsup", p.api.post(p.w(`invoices/${o.f[0].id}/offsets`), { counterType: "invoice", counterId: alis.id, amount: "4000", date: "2026-12-08" }))).offsetId;
      o.alis = alis.id;
    },
    async (p, o) => { await p.ok("mahsup kaldır", p.api.del(p.w(`invoices/${o.f[0].id}/offsets/${o.y}`))); await p.iptal(o.alis); },
  ],
};
const geriYukle = elle("12.12", async (p, o) => {
  const cop = p.w("x").replace("/api/workspace/x", "/api/admin/trash");
  const { id } = (await p.ok("Silinenler", p.api.get(cop))).find(row => row.ref === o.y || row.id.endsWith(`:${o.y}`));
  await p.ok("geri yükle", p.api.post(cop.replace("/trash", "/trash/restore"), { id, cashForce: true }));
});
const alti = (ilk, orta, son = orta) => [ilk, orta, orta, orta, orta, son];
const H = {};
for (const [tur, kur] of Object.entries(KARTLAR)) for (const [ad, [yaz, sil, duzelt]] of Object.entries(YANLIS)) {
  if (ad === "iade" && !/atura/.test(tur)) continue;
  if (ad === "Mahsup Et" && tur !== "faturalı Mevcut Borç") continue;
  if (tur === "faturalı Mevcut Borç" && ad !== "iade" && ad !== "Mahsup Et") continue;
  const baz = [...kur, elle("08.12", yaz)];
  H[`${tur}: yanlış ${ad} silinir, eşit`] = { adim: [...baz, indirim("10.12"), elle("11.12", sil)], bekle: [alti(1800, 1800), 3600] };
  H[`${tur}: yanlış ${ad} silinir, son taksitten`] = { adim: [...baz, indirim("10.12", "last"), elle("11.12", sil)], bekle: [alti(2000, 2000, 800), 4000] };
  if (!duzelt) continue;
  H[`${tur}: ${ad} 400'e düzeltilir`] = { adim: [...baz, indirim("10.12"), elle("11.12", duzelt)], bekle: [alti(1400, 1800), 3200] };
  H[`${tur}: yanlış ${ad} silinip geri yüklenir`] = { adim: [...baz, indirim("10.12"), elle("11.12", sil), geriYukle], bekle: [[0, 0, 1700, 1700, 1700, 1700], 0] };
}
const faturayiKaydet = (gun, payment) => elle(gun, async (p, o) => {
  const d = await p.ok("fatura", p.api.get(p.w(`invoices/${o.f[0].id}`)));
  const sonuc = await p.ok("düzenle", p.api.post(p.w(`invoices/${o.f[0].id}/edit`), { kind: "sale", accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: 12, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], ...payment }, similarOk: true, force: true, cashForce: true }));
  if (sonuc.planId) o.k[0] = sonuc.planId;
});
Object.assign(H, {
  "fatura taksitsiz kaydedilir, sonra yeniden 6 taksit": { adim: [...KARTLAR.Fatura, indirim("10.12"), faturayiKaydet("11.12", { rest: "open" }), faturayiKaydet("12.12", { rest: "installments", installments: TAKSIT })], bekle: [alti(1800, 1800), 3600] },
  "aynısı, son taksitten": { adim: [...KARTLAR.Fatura, indirim("10.12", "last"), faturayiKaydet("11.12", { rest: "open" }), faturayiKaydet("12.12", { rest: "installments", installments: TAKSIT })], bekle: [alti(2000, 2000, 800), 4000] },
  "yanlış çek silinir": { adim: [...KARTLAR["Yeni Borç"], cek("08.12", 4000, "15.12"), indirim("10.12"), elle("11.12", (p, o) => p.ok("çek silinir", p.api.del(p.w(`cheques/${o.c[0]}`))))], bekle: [alti(1800, 1800), 3600] },
  // Eski kaydın yalnız notu değişince paylar yerinde durur: 500 ödenmişken altı taksite 200'er bölünmüş, sonra 3.000 ödenmiştir.
  "eski tahsilatın yalnız notu değişir": {
    adim: [...KARTLAR["Yeni Borç"], elle("08.12", async (p, o) => { o.y = (await p.kayit(o.C, "in", 500, "2026-12-08")).entryId; }), indirim("10.12"), karttan("11.12", 0, 3000),
      elle("12.12", (p, o) => p.ok("not", p.api.put(p.w(satirAdresi(o)), { kind: "in", amount: "500", date: "2026-12-08", note: "elden", similarOk: true })))],
    bekle: [[0, 100, 1800, 1800, 1800, 1800], 100],
  },
  // İndirimden SONRA yazılmış tahsilat silinince paylar yerinde durur (indirim o gün açık altı taksite bölünmüştü).
  "indirimden sonra yazılan tahsilat silinir": { adim: [...KARTLAR["Mevcut Borç"], indirim("08.12"), elle("10.12", YANLIS.Tahsilat[0]), elle("11.12", YANLIS.Tahsilat[1])], bekle: [alti(1800, 1800), 3600] },
});
// 4.000'lik eski borç (Borç Yaz ya da açık fatura) o günkü 4.000 tahsilatla kapanmıştı; indirim altı açık taksite bölünür. Sonra eski borç silinir / 1.000'e iner: para karta geçer.
const eskiBorc = elle("01.11", async (p, o) => { o.y = (await p.kayit(o.C, "debt", 4000, "2026-11-01")).entryId; });
const eskiFatura = elle("01.11", async (p, o) => { o.f.push(await p.fatura(o.C, "2026-11-01", 4, { rest: "open" }, { fiyat: 1000 })); });
const faturaBire = elle("11.12", async (p, o) => {
  const d = await p.ok("fatura", p.api.get(p.w(`invoices/${o.f[0].id}`)));
  await p.ok("düzenle", p.api.post(p.w(`invoices/${o.f[0].id}/edit`), { kind: "sale", accountId: o.C, number: d.number, issueDate: d.issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, similarOk: true, force: true }));
});
const borcSil = elle("11.12", (p, o) => p.ok("sil", p.api.del(p.w(satirAdresi(o)))));
const borcBire = elle("11.12", (p, o) => p.ok("düzelt", p.api.put(p.w(satirAdresi(o)), { kind: "debt", amount: "1000", date: "2026-11-01", note: "x", similarOk: true })));
const KAPALI = [...KARTLAR["Yeni Borç"], tahsilat("08.12", 4000), indirim("10.12")];
Object.assign(H, {
  "eski borç silinir": { adim: [eskiBorc, ...KAPALI, borcSil], bekle: [[0, 0, 1700, 1700, 1700, 1700], 0] },
  "eski borç silinip geri yüklenir": { adim: [eskiBorc, ...KAPALI, borcSil, geriYukle], bekle: [alti(1800, 1800), 3600] },
  "eski borç 1.000'e iner": { adim: [eskiBorc, ...KAPALI, borcBire], bekle: [[0, 760, 1760, 1760, 1760, 1760], 760] },
  "eski fatura iptal edilir": { adim: [eskiFatura, ...KAPALI, elle("11.12", (p, o) => p.iptal(o.f[0].id))], bekle: [[0, 0, 1700, 1700, 1700, 1700], 0] },
  "eski fatura 1.000'e iner": { adim: [eskiFatura, ...KAPALI, faturaBire], bekle: [[0, 760, 1760, 1760, 1760, 1760], 760] },
});

describe("2.5.8 S-258-91 — indirimden önceki kayıt hiç yazılmamış gibi (devirli = devirsiz)", { timeout: 900_000 }, () => {
  const r = {};
  before(async () => {
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler: H, okumalar: [OCAK], raporlu: false });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [taksitler, gecikmis] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const o = r[devirli][OCAK][ad];
    const k = o.kartlar.find(row => row.kalan > 0) || o.kartlar[0];
    const kalan = taksitler.reduce((sum, x) => sum + x * 100, 0);
    assert.deepEqual(k.satirlar.map(x => Number(x.split("→")[1]) / 100).filter((_, i) => i < 6), taksitler, "taksitlerin kalanı");
    assert.deepEqual([k.kalan, o.bakiye, o.gecikmis / 100], [kalan, kalan, gecikmis], "kartın Kalan'ı, müşterinin borcu, 20.01 Gecikmiş");
  });
});

describe("2.5.8 S-258-91 — kabul edilmeyen indirimler nedenini yazar, hiçbir şey yazılmaz", { timeout: 300_000 }, () => {
  let side, p, sirket;
  const s = saat("2026-12-10");
  before(async () => {
    side = await boot({ log: createLogger("silent"), now: s.now });
    sirket = (await side.api.post("/api/companies", { name: "Ret" })).data.company.id;
    p = islemler(side.api, sirket);
  });
  after(() => side.server.close());
  const kartOf = id => p.ok("kart", p.api.get(p.w(`plans/${id}`)));
  const bakiye = async C => (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).totals.balance;
  const indir = (k, amount = "1200") => p.api.post(p.w(`plans/${k}/discount`), { amount, spread: "equal" });
  const duzelt = (o, ek) => p.api.put(p.w(`accounts/${o.C}/entries/${o.i}`), { kind: "credit", amount: "1200", date: "2026-12-10", note: "x", similarOk: true, ...ek });
  async function kur(ad, tur = "MB") {
    const o = { C: await p.cari(ad) };
    if (tur === "F") {
      o.f = await p.fatura(o.C, "2026-11-05", 12, { rest: "installments", installments: TAKSIT }, { fiyat: 1000 });
      o.k = (await p.ok("fatura", p.api.get(p.w(`invoices/${o.f.id}`)))).planId;
    } else {
      await p.kayit(o.C, "debt", 12000, "2026-11-01");
      o.k = await p.borcKarti(o.C, "2026-11-05", 12000, 6, "2026-12-05");
    }
    o.i = (await p.ok("indirim", indir(o.k))).entryId;
    return o;
  }
  const ret = async (r, code, ileti) => {
    const { status } = r;
    assert.deepEqual([status, r.code || r.data?.code], [409, code], JSON.stringify(r.data || r).slice(0, 300));
    assert.match(r.error || r.data?.error, ileti);
  };

  it("taksitleri yazılmamış Mevcut Borç kartı: önce bölün; bölününce indirim yazılır ve sınır 700 olur", async () => {
    const C = await p.cari("Bölünmemiş");
    await p.kayit(C, "debt", 1200, "2026-11-01");
    const { id } = await p.ok("kart", p.api.post(p.w("plans"), { accountId: C, name: "Kart", total: "1200", mode: "manual", registeredOn: "2026-11-05", coversBalance: true }));
    await ret(await indir(id, "500"), "discount-unplanned", /^Kartın 1\.200,00 TL tutarı daha taksitlere bölünmemiş\. Önce Otomatik Dağıt ya da \+ Taksit ile bölün, sonra indirimi yazın\.$/);
    assert.equal(await bakiye(C), 1200);
    await p.ok("bir taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: "2026-12-20", amount: "700" }));
    await ret(await indir(id, "500"), "discount-unplanned", /^Kartın 500,00 TL tutarı/);
    await p.ok("dağıt", p.api.post(p.w(`plans/${id}/distribute`), { count: 2, firstDue: "2026-12-20", everyMonths: 1 }));
    await p.ok("indirim", indir(id, "500"));
    const { totals: t, collectLeft } = await kartOf(id);
    assert.deepEqual([t.discount, t.remaining, collectLeft, await bakiye(C)], [500, 700, 700, 700]);
    const fazla = await p.api.post(p.w(`plans/${id}/entries`), { kind: "in", amount: "900", method: "cash", date: "2026-12-10", similarOk: true });
    assert.equal(fazla.status, 409, "900 alınmaz");
  });
  for (const tur of ["MB", "F"]) it(`indirimin günü kartın açılışından önceye alınmaz; sonraki gün olur (${tur})`, async () => {
    const o = await kur(`Gün ${tur}`, tur);
    await ret(await duzelt(o, { date: "2026-11-01" }), "discount-day", /^Taksit indiriminin günü, kartın açıldığı 05\.11\.2026 gününden önce olamaz\.$/);
    await p.ok("05.11", duzelt(o, { date: "2026-11-05" }));
    const { totals: t, collectLeft, items } = await kartOf(o.k);
    assert.deepEqual([t.discount, collectLeft, ...items.map(x => x.remaining)], [1200, 10800, ...Array(6).fill(1800)]);
  });
  it("kartın günü indirimden sonraya alınmaz; fatura gününde de aynı", async () => {
    const mb = await kur("Kart günü");
    await p.ok("20.11", duzelt(mb, { date: "2026-11-20" }));
    await ret(await p.api.put(p.w(`plans/${mb.k}`), { registeredOn: "2026-11-21" }), "discount-day", /^Kartta 20\.11\.2026 günlü taksit indirimi var; kartın günü ondan sonraya alınamaz\./);
    await p.ok("20.11", p.api.put(p.w(`plans/${mb.k}`), { registeredOn: "2026-11-20" }));
    assert.equal((await kartOf(mb.k)).totals.discount, 1200);
    const o = await kur("Fatura günü", "F");
    const d = await p.ok("fatura", p.api.get(p.w(`invoices/${o.f.id}`)));
    const govde = issueDate => ({ kind: "sale", accountId: o.C, number: d.number, issueDate, updatedAt: d.updatedAt, lines: [{ name: "Hizmet", qty: 12, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: TAKSIT }, similarOk: true, force: true });
    const once = await duzelt(o, { date: "2026-11-20" });
    assert.equal(once.status, 200, JSON.stringify(once.data || once).slice(0, 200));
    await ret(await p.api.post(p.w(`invoices/${o.f.id}/edit`), govde("2026-11-21")), "discount-day", /^Kartta 20\.11\.2026 günlü taksit indirimi var/);
    assert.equal(await bakiye(o.C), 10800);
  });
  it("indirim kartın kalanından büyük yapılmaz; kalanı kadar olur", async () => {
    const o = await kur("Büyük");
    await p.karttan(o.C, 2000, "2026-12-10", o.k);
    await ret(await duzelt(o, { amount: "20000" }), "discount-over", /^İndirim kartın kalanından \(10\.000,00 TL\) büyük olamaz\.$/);
    await ret(await duzelt(o, { amount: "10000.01" }), "discount-over", /büyük olamaz/);
    await p.ok("10.000", duzelt(o, { amount: "10000" }));
    const { totals: t, collectLeft } = await kartOf(o.k);
    assert.deepEqual([t.discount, t.remaining, collectLeft ?? 0, await bakiye(o.C)], [10000, 0, 0, 0]);
  });
  // S-258-19 = A: ret kalır, kartın günü, kalanı ve kimliği yazılmaz; indirimin kendi satırını düzeltebilir.
  it("taksit kartlarını görmeyen kişi indirim satırını düzeltirken kartın gününü ve kalanını görmez", async () => {
    const o = await kur("Görmeyen");
    const { client, id } = await kisi(side.server, side.api, "kartsiz", "muhasebe", { remove: ["plans.view"] });
    await p.ok("şirket yetkisi", side.api.put(`/api/companies/access/${id}`, { companies: [sirket] }));
    const dene = async ek => {
      const r = await client.put(p.w(`accounts/${o.C}/entries/${o.i}`), { kind: "credit", amount: "1200", date: "2026-12-10", note: "x", similarOk: true, ...ek });
      const govde = JSON.stringify([r.data, r.error, r.code]);
      assert.doesNotMatch(govde, /05\.11\.2026|2026-11-05|12\.000|12000|planId|remaining/, govde.slice(0, 300));
      return r;
    };
    await ret(await dene({ date: "2026-11-01" }), "discount-day", /^Taksit indiriminin günü, kartın açıldığı günden önce olamaz\.$/);
    await ret(await dene({ amount: "20000" }), "discount-over", /^İndirim kartın kalanından büyük olamaz\.$/);
    assert.equal((await client.put(p.w(`accounts/${o.C}/entries/${o.i}`), { kind: "credit", amount: "1000", date: "2026-12-10", note: "x", similarOk: true })).status, 200);
    assert.equal((await kartOf(o.k)).totals.discount, 1000);
  });
});
