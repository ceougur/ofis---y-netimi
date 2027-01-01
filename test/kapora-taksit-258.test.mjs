// 2.5.8 Kapora ve taksit: "Önce Avansı Düş" (docs/devir/2.5.8-TEKLIF-PLANI.md kural 9–11, bölüm 8b; S-258-44, 51, 55, 56 = A; N17–N19, N28). Beklenen sayılar elle yazıldı.
// "NASIL BOZULUR?": 1) kapora ilk taksitten düşer, sonraki aylar 6.000 kalır; 2) eski borca giden para da düşülür; 3) faturadan SONRA alınan para kapora sayılır; 4) Düzenle kutulu kartı "elle değişmiş" sanıp
// farkı son taksite yazar; 5) dokunmadan kaydet kartı yeniden böler; 6) kutusuz fatura değişir; 7) geç yazılan fatura ile sonradan düzeltilen fatura farklı kart verir; 8) kapora faturayı bütünüyle
// kapatınca 0 TL'lik kart açılır ya da fatura bir daha taksitlenemez; 9) ekranın söylediği tutar kaydedilenden farklıdır; 10) iade geri alınınca kapora payı son taksite yazılır; 11) biten kart
// "Tamamlandı" olmaz; 12) Otomatik Dağıt kaporayı yeni ilk taksite yazar; 13) açık hesap faturada cümle vadeye bakmadan kaporanın bütününü söyler; 14) iki iadeden ilki geri alınınca ikincisi kaporadan kesilmiş kalır;
// 15) kutusuz faturada sonradan alınan para avans sayılır; 16) Otomatik Dağıt'tan sonra Düzenle taksitleri kartın üstüne çıkarır.
// ESKİ KODDA (14c952281) KIRMIZI: kart her örnekte 5 × 6.000 olur.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Avansın bütününü düşen: eski borç 3.000 iken 5 × 5.000 (beklenen 5 × 5.600). Bakiyeye bakan: geç yazılan faturada 5 × 4.000 (beklenen 5 × 5.000). Tarihi vade sanan:
// kapora fatura gününde ve eski kart sürerken 5 × 5.000 beklenir, kapora önceyse 5 × 5.600.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { W, bekle, hata, kur } from "./fixtures/teklif-258.mjs";
import { duzenleGovdesi, faturaGovdesi } from "./fixtures/siparis-fatura-258.mjs";

let k;
let sira = 0;
beforeEach(async () => {
  k = await kur({ time: "2026-10-05T09:00:00" }); // saat yalnız ileri gider: her örnek kendi dosyasında
});
afterEach(async () => {
  const { ok, checks } = bekle(await k.admin.get(`${W}/ledger/integrity`));
  await k.server.close();
  assert.equal(ok, true, JSON.stringify((checks || []).filter(row => !row.ok)).slice(0, 800));
});
const gun = ad => `2026-${ad.slice(3)}-${ad.slice(0, 2)}`;
const saat = ad => k.server.clock.set(new Date(`${gun(ad)}T09:00:00`));
const musteri = async () => (await k.cari(`Kapora ${(sira += 1)} Ltd`)).id;
const kayit = async (cari, kind, amount, ad, extra = {}) => bekle(await k.admin.post(`${W}/accounts/${cari}/entries`, { kind, amount, date: gun(ad), ...(kind === "in" ? { method: "cash" } : { dueDate: gun(ad) }), ...extra }));
const govde = (cari, toplam, { kutu, tarih = "05.10", adet = 5, ilk = "10.11", pesin = 0 } = {}) => ({
  kind: "sale", profile: "KAGIT", accountId: cari, issueDate: gun(tarih), status: "issued", lines: [{ name: "Mutfak", qty: 1, unit: "Adet", unitPrice: toplam, vatRate: 0 }],
  payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: adet ? "installments" : "open", ...(adet ? { installments: { count: adet, firstDue: gun(ilk), everyMonths: 1 } } : {}), ...(kutu === undefined ? {} : { deductAdvance: kutu }) },
});
const hesapla = async (body, existingId = "") => bekle(await k.admin.post(`${W}/invoices/calc`, { ...body, existingId })).advance;
/** Ön hesabın söylediği kart = kaydedilen kart (ekranda ikinci hesap yok). */
const kes = async (cari, toplam, secim = {}) => {
  const body = govde(cari, toplam, secim);
  const on = await hesapla(body);
  const f = bekle(await k.admin.post(`${W}/invoices`, body));
  assert.equal(on?.split ?? 0, f.planId ? (await kart(f)).bolunen : 0);
  return f;
};
/** elle: taksitleri elle değişmiş kart; formun söylediği bölünecek tutar taksitlerin toplamı olmak zorunda değildir. */
const duzelt = async (f, degis, toplam, { elle = false } = {}) => {
  const doc = bekle(await k.admin.get(`${W}/invoices/${f.id}`));
  const eski = duzenleGovdesi(doc);
  const body = { ...eski, ...(toplam ? { lines: [{ ...eski.lines[0], unitPrice: toplam }] } : {}), ...degis, payment: { ...eski.payment, ...(degis.payment || {}) } };
  const on = await hesapla(body, f.id);
  const sonra = bekle(await k.admin.post(`${W}/invoices/${f.id}/edit`, body));
  if (body.payment.rest === "installments" && !elle) assert.equal(on?.split ?? 0, sonra.planId ? (await kart(sonra)).bolunen : 0);
  return sonra;
};
const kart = async f => {
  const data = bekle(await k.admin.get(`${W}/plans/${f.planId}`));
  const plan = data.plan || data;
  return { id: plan.id, toplam: plan.totals.total, bolunen: Math.round(plan.items.reduce((sum, item) => sum + item.amount, 0) * 100) / 100, taksit: plan.items.map(item => item.amount), kalan: plan.items.map(item => item.remaining), vade: plan.items.map(item => item.dueDate) };
};
const borc = async cari => {
  const { totals } = bekle(await k.admin.get(`${W}/accounts/${cari}`));
  return [totals.balance, totals.overdueDebt];
};
const bes = tutar => Array(5).fill(tutar);

describe("ilk kayıt", () => {
  for (const [ad, kapora, eski, beklenen, kalanBorc] of [
    ["kapora 5.000, eski borç yok → 5 × 5.000", 5000, 0, bes(5000), 25000],
    ["kapora 5.000, eski borç 3.000 → 2.000 düşer, 5 × 5.600", 5000, 3000, bes(5600), 28000],
    ["kapora 5.000, eski borç 6.000 → düşmez, 5 × 6.000", 5000, 6000, bes(6000), 31000],
  ])
    it(ad, async () => {
        const cari = await musteri();
      if (eski) await kayit(cari, "debt", eski, "15.09");
      await kayit(cari, "in", kapora, "01.10");
      const f = await kes(cari, 30000, { kutu: true });
      const c = await kart(f);
      assert.deepEqual([c.toplam, c.taksit, c.kalan, await borc(cari)], [30000, beklenen, beklenen, [kalanBorc, eski > kapora ? eski - kapora : 0]]);
    });
  it("kapora 30.000 → taksit kartı yok, borç 0; ön hesap nedenini söyler; tutar büyüyünce artan taksitlenir", async () => {
    const cari = await musteri();
    await kayit(cari, "in", 30000, "01.10");
    const body = govde(cari, 30000, { kutu: true });
    assert.deepEqual(await hesapla(body), { usable: 30000, checked: true, amount: 30000, split: 0 });
    const f = bekle(await k.admin.post(`${W}/invoices`, body));
    assert.deepEqual([f.planId || "", f.dueDate, await borc(cari)], ["", "2026-10-05", [0, 0]]);
    const ayni = await duzelt(f, { note: "not" });
    assert.deepEqual([ayni.planId || "", ayni.dueDate], ["", "2026-10-05"]);
    const buyuk = await duzelt(ayni, {}, 36000);
    assert.deepEqual([(await kart(buyuk)).taksit, await borc(cari)], [bes(1200), [6000, 0]]);
  });
  it("işaretsiz: 5 × 6.000, avans ilk taksitten düşer; 12.000 / 12 taksit, 500 avans → 12 × 1.000, işaretli 11.500 kuruşu kuruşuna", async () => {
    const cari = await musteri();
    await kayit(cari, "in", 5000, "01.10");
    const f = await kes(cari, 30000);
    assert.deepEqual([(await kart(f)).taksit, (await kart(f)).kalan, f.payment.deductAdvance], [bes(6000), [1000, 6000, 6000, 6000, 6000], undefined]);
    const [a, b] = [await musteri(), await musteri()];
    for (const id of [a, b]) await kayit(id, "in", 500, "01.10");
    const kutusuz = await kart(await kes(a, 12000, { adet: 12, kutu: false }));
    assert.deepEqual([kutusuz.taksit, kutusuz.kalan[0]], [Array(12).fill(1000), 500]);
    const kutulu = await kart(await kes(b, 12000, { adet: 12, kutu: true }));
    assert.deepEqual([kutulu.taksit, kutulu.bolunen, kutulu.toplam], [[...Array(11).fill(958.33), 958.37], 11500, 12000]);
    assert.deepEqual(await borc(b), [11500, 0]);
  });
  it("eski kart sürerken: kapora fatura gününde alındıysa faturaya, daha önce alındıysa eski taksitlere gider", async () => {
    const [ayniGun, once] = [await musteri(), await musteri()];
    for (const cari of [ayniGun, once]) bekle(await k.admin.post(`${W}/invoices`, govde(cari, 3000, { tarih: "01.09", adet: 3 })));
    await kayit(ayniGun, "in", 5000, "05.10");
    await kayit(once, "in", 5000, "01.10");
    assert.deepEqual((await kart(await kes(ayniGun, 30000, { kutu: true }))).taksit, bes(5000));
    assert.deepEqual((await kart(await kes(once, 30000, { kutu: true }))).taksit, bes(5600));
  });
  it("peşin yazılan para ayrıca düşer; ilk taksit fatura gününde olsa da taksitler aynı bölünür", async () => {
    const cari = await musteri();
    await kayit(cari, "in", 5000, "01.10");
    const c = await kart(await kes(cari, 30000, { kutu: true, pesin: 5000, ilk: "05.10" }));
    // N19: aynı günde düşen kısım ilk taksitten önce kapanır (lib/obligation-queue.mjs, plan-rest'in alt sırası).
    assert.deepEqual([c.toplam, c.taksit, c.kalan, await borc(cari)], [25000, bes(4000), bes(4000), [20000, 0]]);
  });
});

describe("fatura sonradan değişirse (S-258-55 = A)", () => {
  const kaporali = async (secim = { kutu: true }) => {
    const cari = await musteri();
    await kayit(cari, "in", 5000, "01.10");
    return { cari, f: await kes(cari, 30000, secim) };
  };
  it("10.11'de 5.000 ödendi: 36.000 olunca 5 × 6.200, 20.000 olunca 5 × 3.000", async () => {
    const ikisi = [await kaporali(), await kaporali()];
    saat("10.11");
    for (const { cari } of ikisi) await kayit(cari, "in", 5000, "10.11");
    saat("15.11");
    for (const [sira_, toplam, taksit, kalan, son] of [[0, 36000, 6200, [1200, 6200, 6200, 6200, 6200], [26000, 1200]], [1, 20000, 3000, [0, 1000, 3000, 3000, 3000], [10000, 0]]]) {
      const { cari, f } = ikisi[sira_];
      const c = await kart(await duzelt(f, {}, toplam));
      assert.deepEqual([c.toplam, c.taksit, c.kalan, await borc(cari)], [toplam, bes(taksit), kalan, son]);
    }
  });
  it("geç yazılan fatura (05.10 tarihli, 15.11'de): 10.11'deki para kapora sayılmaz, ilk taksiti kapatır", async () => {
    saat("15.11");
    const cari = await musteri();
    await kayit(cari, "in", 5000, "01.10");
    await kayit(cari, "in", 5000, "10.11");
    const c = await kart(await kes(cari, 30000, { kutu: true }));
    assert.deepEqual([c.taksit, c.kalan, await borc(cari)], [bes(5000), [0, 5000, 5000, 5000, 5000], [20000, 0]]);
  });
  it("kutusuz kesildi, 1.000 ödendi, sonra işaretlendi → 5 × 5.000; işaret kaldırılınca yeniden 5 × 6.000", async () => {
    const { cari, f } = await kaporali({ kutu: false });
    saat("10.11");
    await kayit(cari, "in", 1000, "10.11");
    saat("15.11");
    const isaretli = await duzelt(f, { payment: { deductAdvance: true } });
    const c = await kart(isaretli);
    assert.deepEqual([c.taksit, c.kalan, await borc(cari)], [bes(5000), [4000, 5000, 5000, 5000, 5000], [24000, 4000]]);
    const geri = await kart(await duzelt(isaretli, { payment: { deductAdvance: false } }));
    assert.deepEqual([geri.taksit, geri.kalan], [bes(6000), [0, 6000, 6000, 6000, 6000]]);
  });
  it("kapora silinir: kart aynen, düşülmüş 5.000 yeniden borç, vadesi fatura günü; dokunmadan kaydet kartı değiştirmez", async () => {
    const { cari, f } = await kaporali();
    const id = bekle(await k.admin.get(`${W}/accounts/${cari}`)).entries.find(entry => entry.kind === "in").id;
    saat("20.10");
    bekle(await k.admin.del(`${W}/accounts/${cari}/entries/${id}`));
    const once = await kart(f);
    assert.deepEqual([once.taksit, once.kalan, await borc(cari)], [bes(5000), bes(5000), [30000, 5000]]);
    assert.deepEqual([await kart(await duzelt(f, { note: "aradı" })), await borc(cari)], [once, [30000, 5000]]);
    // Yalnız tarihi değişen fatura: düşen avans ve taksitler aynen, vadesi yeni gün (N18).
    const tarih = await kart(await duzelt(f, { issueDate: gun("07.10") }));
    assert.deepEqual([tarih.taksit, tarih.toplam], [bes(5000), 30000]);
  });
  it("önceki tarihle 3.000 borç girilir: kart aynen, 28.000 / 3.000; fatura 31.000 olunca 2.000 düşer: 5 × 5.800", async () => {
    const { cari, f } = await kaporali();
    saat("20.10");
    await kayit(cari, "debt", 3000, "15.09");
    assert.deepEqual([(await kart(f)).kalan, await borc(cari)], [bes(5000), [28000, 3000]]);
    const c = await kart(await duzelt(f, {}, 31000));
    assert.deepEqual([c.taksit, await borc(cari)], [bes(5800), [29000, 0]]);
  });
  it("tutar 1.000 artar, artan peşin yazılırsa taksitlenecek kısım aynıdır ama kart yine bölünür: 3.000 eski borçtan sonra 2.000 düşer, 5 × 5.600", async () => {
    const { cari, f } = await kaporali();
    saat("20.10");
    await kayit(cari, "debt", 3000, "15.09");
    const c = await kart(await duzelt(f, { payment: { cash: [{ amount: 1000, method: "cash", lineKey: "p" }] } }, 31000));
    assert.deepEqual([c.taksit, await borc(cari)], [bes(5600), [28000, 0]]);
  });
  it("elle değiştirilmiş taksitte bugünkü kural sürer: vadeler durur, fark son taksite (S-255-16, S-255-20 = A)", async () => {
    const { f } = await kaporali();
    const ilk = await kart(f);
    const items = bekle(await k.admin.get(`${W}/plans/${f.planId}`));
    const [birinci] = (items.plan || items).items;
    bekle(await k.admin.put(`${W}/plans/${f.planId}/items/${birinci.id}`, { dueDate: gun("20.11") }));
    const artan = await duzelt(f, {}, 31000);
    let c = await kart(artan);
    assert.deepEqual([c.id, c.toplam, c.taksit, c.vade[0]], [ilk.id, 31000, [5000, 5000, 5000, 5000, 6000], "2026-11-20"]);
    c = await kart(await duzelt(artan, {}, 28000));
    assert.deepEqual([c.id, c.toplam, c.taksit], [ilk.id, 28000, [5000, 5000, 5000, 5000, 3000]]);
    // Düşen avans da değişirse (araya eski borç girdi): taksitlere bölünen 26.000'dir.
    await kayit(f.accountId, "debt", 3000, "15.09");
    c = await kart(await duzelt(artan, {}, 29000));
    assert.deepEqual([c.id, c.toplam, c.taksit], [ilk.id, 29000, [5000, 5000, 5000, 5000, 7000]]);
  });
  it("carisi değişen faturada düşen avans yeni carinin parasından bulunur (N18)", async () => {
    const { f } = await kaporali();
    const yeni = await musteri();
    await kayit(yeni, "in", 10000, "01.10");
    const sonra = await duzelt(f, { accountId: yeni });
    assert.deepEqual([(await kart(sonra)).taksit, await borc(yeni)], [bes(4000), [20000, 0]]);
  });
  it("iade bugünkü gibi en yakın taksitten küçültür, kapora payı değişmez; iade iptali geri getirir", async () => {
    const { cari, f } = await kaporali();
    const lineId = bekle(await k.admin.get(`${W}/invoices/${f.id}`)).lines[0].id;
    const iade = bekle(await k.admin.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: gun("05.10"), status: "issued", lines: [{ originLineId: lineId, qty: 0.2 }], payment: { cash: [] } }));
    assert.equal(iade.payableTotal, 6000);
    const c = await kart(f);
    assert.deepEqual([c.kalan.filter(Boolean), await borc(cari)], [[4000, 5000, 5000, 5000], [19000, 0]]);
    bekle(await k.admin.post(`${W}/invoices/${iade.id}/cancel`, { reason: "yanlış" }));
    assert.deepEqual([(await kart(f)).taksit, await borc(cari)], [bes(5000), [25000, 0]]);
  });
});

describe("iade, kilit, dağıtım, biten kart", () => {
  const kaporali = async () => {
    const cari = await musteri();
    await kayit(cari, "in", 5000, "01.10");
    return { cari, f: await kes(cari, 30000, { kutu: true }) };
  };
  const iade = async (f, tutar) => {
    const lineId = bekle(await k.admin.get(`${W}/invoices/${f.id}`)).lines[0].id;
    return bekle(await k.admin.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: gun("05.10"), status: "issued", lines: [{ originLineId: lineId, qty: tutar / 30000 }], payment: { cash: [] } }));
  };
  const durum = async f => {
    const data = bekle(await k.admin.get(`${W}/plans/${f.planId}`));
    const { state, totals, items } = data.plan || data;
    return [state, totals.total, totals.advance ?? 0, totals.remaining, items.map(item => item.amount)];
  };
  const TAM = ["active", 30000, 5000, 25000, bes(5000)];
  const geriAl = {
    "iptal edilince": r => k.admin.post(`${W}/invoices/${r.id}/cancel`, { reason: "yanlış" }),
    "listeden silinince": r => k.admin.del(`${W}/invoices/${r.id}?force=1`),
  };
  for (const [ad, al] of Object.entries(geriAl))
    it(`taksitleri aşan iade ${ad} kart eski hâline döner: 5 × 5.000 (24.000, 27.000, 30.000)`, async () => {
      for (const [tutar, arada] of [[24000, ["active", 6000, 5000, 1000, [1000]]], [27000, ["done", 3000, 3000, 0, []]], [30000, ["done", 0, 0, 0, []]]]) {
        const { cari, f } = await kaporali();
        const r = await iade(f, tutar);
        assert.deepEqual(await durum(f), arada, `${tutar} iade`);
        bekle(await al(r));
        assert.deepEqual([await durum(f), await borc(cari)], [TAM, [25000, 0]], `${tutar} ${ad}`);
      }
    });
  it("30.000 yazılan iade Düzenle ile 6.000 olunca kart baştan 6.000 yazılmış gibidir", async () => {
    const [{ f }, { f: ikiz }] = [await kaporali(), await kaporali()];
    const r = await iade(f, 30000);
    const doc = bekle(await k.admin.get(`${W}/invoices/${r.id}`));
    bekle(await k.admin.post(`${W}/invoices/${r.id}/edit`, { ...duzenleGovdesi(doc), lines: [{ originLineId: doc.lines[0].originLineId, qty: 0.2 }] }));
    await iade(ikiz, 6000);
    assert.deepEqual([await durum(f), (await durum(f))[4]], [await durum(ikiz), [4000, 5000, 5000, 5000]]);
  });
  it("Dönem Kilidi kalkıp yeniden konunca kapora payı son taksite yazılmaz", async () => {
    const kilitle = lockedUntil => k.admin.put("/api/admin/period-lock", { lockedUntil, force: true });
    const ikisi = [[await kaporali(), 27000], [await kaporali(), 30000]];
    saat("10.11");
    bekle(await kilitle("2026-10-31"));
    for (const [{ f }, tutar] of ikisi) {
      const lineId = bekle(await k.admin.get(`${W}/invoices/${f.id}`)).lines[0].id;
      bekle(await k.admin.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: gun("10.11"), status: "issued", lines: [{ originLineId: lineId, qty: tutar / 30000 }], payment: { cash: [] } }));
    }
    const kilitli = await Promise.all(ikisi.map(([{ f }]) => durum(f)));
    assert.deepEqual(kilitli, [["done", 30000, 5000, 0, bes(5000)], ["done", 30000, 5000, 0, bes(5000)]]);
    bekle(await kilitle(""));
    assert.deepEqual(await Promise.all(ikisi.map(([{ f }]) => durum(f))), [["done", 3000, 3000, 0, []], ["done", 0, 0, 0, []]]);
    bekle(await kilitle("2026-10-31"));
    assert.deepEqual(await Promise.all(ikisi.map(([{ f }]) => durum(f))), kilitli);
  });
  // BEKLENTİ BİLEREK DEĞİŞTİ (S-258-102 = A): kapora silinince kartın hiçbir kısmı "avansla ödendi" sayılmaz (önceden 15.11'de alınan para 5.000'e kadar avans görünüyordu). Kalan ve borç aynı.
  it("bütün taksitler ödenince kart Tamamlandı (karttan ya da cariden); kapora silinirse son taksit yeniden açılır", async () => {
    const [karttan, cariden] = [await kaporali(), await kaporali()];
    saat("15.11");
    bekle(await k.admin.post(`${W}/plans/${karttan.f.planId}/entries`, { kind: "in", amount: 25000, method: "cash", date: gun("15.11") }));
    await kayit(cariden.cari, "in", 25000, "15.11");
    const bitti = ["done", 30000, 5000, 0, bes(5000)];
    assert.deepEqual([await durum(karttan.f), await durum(cariden.f)], [bitti, bitti]);
    const liste = async status => bekle(await k.admin.get(`${W}/plans?status=${status}&limit=50`)).plans.map(plan => plan.id);
    assert.deepEqual([(await liste("done")).length, (await liste("active")).length], [2, 0]);
    const kapora = bekle(await k.admin.get(`${W}/accounts/${karttan.cari}`)).entries.find(entry => entry.kind === "in" && entry.amount === 5000);
    bekle(await k.admin.del(`${W}/accounts/${karttan.cari}/entries/${kapora.id}`));
    assert.deepEqual([(await durum(karttan.f)).slice(0, 4), await borc(karttan.cari)], [["active", 30000, 0, 5000], [5000, 0]]);
  });
  it("Otomatik Dağıt yalnız taksitlere düşen 25.000'i böler; kapora silinmişse 30.000'i, kapora kartın tamamıysa bölmez", async () => {
    const { cari, f } = await kaporali();
    const dagit = planId => k.admin.post(`${W}/plans/${planId}/distribute`, { count: 10, firstDue: gun("10.11"), everyMonths: 1 });
    bekle(await dagit(f.planId));
    assert.deepEqual([await durum(f), await borc(cari)], [["active", 30000, 5000, 25000, Array(10).fill(2500)], [25000, 0]]);
    const kapora = bekle(await k.admin.get(`${W}/accounts/${cari}`)).entries.find(entry => entry.kind === "in");
    bekle(await k.admin.del(`${W}/accounts/${cari}/entries/${kapora.id}`));
    bekle(await dagit(f.planId));
    assert.deepEqual([await durum(f), await borc(cari)], [["active", 30000, 0, 30000, Array(10).fill(3000)], [30000, 0]]);
    const baska = await kaporali();
    await iade(baska.f, 27000);
    hata(await dagit(baska.f.planId), 409, "plan-advance-covers");
  });
});

const kesilen = async (kapora, secim = { kutu: true }) => {
  const cari = await musteri();
  const girilen = kapora ? await kayit(cari, "in", kapora, "01.10") : null;
  return { cari, girilen, f: await kes(cari, 30000, secim) };
};
const kartYazisi = async f => {
  const data = bekle(await k.admin.get(`${W}/plans/${f.planId}`));
  const { state, totals, items } = data.plan || data;
  return [state, totals.total, totals.advance ?? 0, totals.remaining, items.map(item => `${item.amount}/${item.remaining}`).join(" ")];
};
const dagit = (f, count, firstDue) => k.admin.post(`${W}/plans/${f.planId}/distribute`, { count, firstDue: gun(firstDue), everyMonths: 1 });

describe("iki iade, silinmiş taksit, dağıtımdan sonra Düzenle (S-258-97 = A)", () => {
  const durum = kartYazisi;
  const iade = async (f, tutar) => {
    const lineId = bekle(await k.admin.get(`${W}/invoices/${f.id}`)).lines[0].id;
    return bekle(await k.admin.post(`${W}/invoices`, { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: gun("05.10"), status: "issued", lines: [{ originLineId: lineId, qty: tutar / 30000 }], payment: { cash: [] } }));
  };
  // 15.000 kapora, 5 × 3.000. 15.000 iade taksitleri bitirir, 3.000 iade kaporadan keser; birincisi yanlıştı.
  for (const [ad, duzelt1, beklenen] of [
    ["iptal edilince", r => k.admin.post(`${W}/invoices/${r.id}/cancel`, { reason: "yanlış" }), ["active", 27000, 15000, 12000, "3000/3000 3000/3000 3000/3000 3000/3000"]],
    ["6.000'e düzeltilince", async r => {
      const doc = bekle(await k.admin.get(`${W}/invoices/${r.id}`));
      return k.admin.post(`${W}/invoices/${r.id}/edit`, { ...duzenleGovdesi(doc), lines: [{ originLineId: doc.lines[0].originLineId, qty: 0.2 }] });
    }, ["active", 21000, 15000, 6000, "3000/3000 3000/3000"]],
  ])
    it(`15.000 ve 3.000 iadeden birincisi ${ad} ikincisi kaporadan değil taksitlerden düşer`, async () => {
      const { f } = await kesilen(15000);
      const r = await iade(f, 15000);
      saat("06.10");
      await iade(f, 3000);
      assert.deepEqual(await durum(f), ["done", 12000, 12000, 0, ""]);
      saat("07.10");
      bekle(await duzelt1(r));
      assert.deepEqual(await durum(f), beklenen);
    });
  // Kutusuz fatura: 5 × 6.000, son taksit silinir, ilk ay ödenir. Ödenen ilk taksiti kapatır; avans değildir.
  for (const [ad, al] of [
    ["cariden 6.000", ({ cari }) => kayit(cari, "in", 6000, "10.11")],
    ["karttan 6.000", ({ f }) => k.admin.post(`${W}/plans/${f.planId}/entries`, { kind: "in", amount: 6000, method: "cash", date: gun("10.11"), similarOk: true })],
    ["Alacak Yaz 6.000", ({ cari }) => kayit(cari, "credit", 6000, "10.11")],
  ])
    it(`kutusuz faturada faturadan sonraki ${ad} avans sayılmaz: Otomatik Dağıt 30.000'i böler, ilk taksit kapanır`, async () => {
      const is = await kesilen(0, {});
      const { items } = (d => d.plan || d)(bekle(await k.admin.get(`${W}/plans/${is.f.planId}`)));
      bekle(await k.admin.del(`${W}/plans/${is.f.planId}/items/${items.at(-1).id}`));
      saat("10.11");
      await al(is);
      assert.deepEqual((await durum(is.f)).slice(1, 4), [30000, 0, 24000]);
      bekle(await dagit(is.f, 5, "10.12"));
      assert.deepEqual(await durum(is.f), ["active", 30000, 0, 24000, "6000/0 6000/6000 6000/6000 6000/6000 6000/6000"]);
    });
  it("kapora silinir, Otomatik Dağıt 5 × 6.000: dokunmadan kaydet değiştirmez; 36.000 olunca son taksit 12.000, 24.000 olunca dört taksit kalır", async () => {
    for (const [tutar, beklenen] of [[36000, "6000/6000 6000/6000 6000/6000 6000/6000 12000/12000"], [24000, "6000/6000 6000/6000 6000/6000 6000/6000"]]) {
      const { cari, girilen, f } = await kesilen(5000);
      bekle(await k.admin.del(`${W}/accounts/${cari}/entries/${girilen.entryId}`));
      bekle(await dagit(f, 5, "10.12"));
      const once = await durum(f);
      assert.deepEqual(once, ["active", 30000, 0, 30000, "6000/6000 6000/6000 6000/6000 6000/6000 6000/6000"]);
      assert.deepEqual(await durum(await duzelt(f, {})), once);
      assert.deepEqual(await durum(await duzelt(f, {}, tutar)), ["active", tutar, 0, tutar, beklenen]);
    }
  });
  it("sonradan eski tarihli 3.000 borç girilir, Otomatik Dağıt 5 × 5.600; fatura 31.000 olunca son taksit 6.600, ilk taksit durur", async () => {
    const { cari, f } = await kesilen(5000);
    await kayit(cari, "debt", 3000, "15.09");
    bekle(await dagit(f, 5, "10.12"));
    assert.deepEqual(await durum(f), ["active", 30000, 2000, 28000, "5600/5600 5600/5600 5600/5600 5600/5600 5600/5600"]);
    assert.deepEqual(await durum(await duzelt(f, {}, 31000)), ["active", 31000, 2000, 29000, "5600/5600 5600/5600 5600/5600 5600/5600 6600/6600"]);
  });
});

// S-258-102 = A: kapora silindiyse düşülmez, taksitlerin toplamı faturayı aşmaz. Kart 30.000: kapora 5.000, 5 × 5.000 (ilki 10.11).
describe("kapora sonradan silinir, azalır, taşınır, karşılıksız çıkar (S-258-102 = A)", () => {
  const satir = ({ cari, girilen }) => `${W}/accounts/${cari}/entries/${girilen.entryId}`;
  const sil = async is => bekle(await k.admin.del(satir(is)));
  const yaz = async (is, degis) => bekle(await k.admin.put(satir(is), { kind: "in", amount: 5000, method: "cash", date: gun("01.10"), similarOk: true, ...degis }));
  const taksitEkle = async ({ f }, amount, ad) => bekle(await k.admin.post(`${W}/plans/${f.planId}/items`, { dueDate: ad, amount }));
  const sonTaksit = async ({ f }, degis) => {
    const data = bekle(await k.admin.get(`${W}/plans/${f.planId}`));
    const { items } = data.plan || data;
    const item = items.at(degis.sira ?? -1);
    bekle(await k.admin.put(`${W}/plans/${f.planId}/items/${item.id}`, { dueDate: item.dueDate, amount: item.amount, ...degis }));
  };
  const alti = (ilk, sonuncu = "6000/6000") => [ilk, ...Array(3).fill("6000/6000"), sonuncu].join(" ");
  const baska = async () => (await k.cari(`Başka ${(sira += 1)} Ltd`)).id;
  // Hepsinde 10.11'de cariden 6.000 alınır, 20.11'de Otomatik Dağıt (5 taksit, ilki 10.12); 11.12'de okunur.
  for (const [ad, degistir, odeme, beklenen, sonBorc] of [
    ["silinir", sil, 6000, [0, 24000, alti("6000/0")], [24000, 0]],
    ["2.000'e iner", is => yaz(is, { amount: 2000 }), 6000, [2000, 22000, "5600/0 5600/5200 5600/5600 5600/5600 5600/5600"], [22000, 0]],
    ["günü faturadan sonraya (12.10) alınır", is => yaz(is, { date: gun("12.10") }), 0, [0, 25000, alti("6000/1000")], [25000, 1000]],
    ["başka cariye taşınır", async is => yaz(is, { accountId: await baska() }), 6000, [0, 24000, alti("6000/0")], [24000, 0]],
    ["durur", () => null, 6000, [5000, 19000, "5000/0 5000/4000 5000/5000 5000/5000 5000/5000"], [19000, 0]],
  ])
    it(`kapora ${ad}, sonra ödeme alınır ve yeniden dağıtılır`, async () => {
      const is = await kesilen(5000);
      saat("12.10");
      await degistir(is);
      saat("10.11");
      if (odeme) await kayit(is.cari, "in", odeme, "10.11");
      saat("20.11");
      bekle(await dagit(is.f, 5, "10.12"));
      saat("11.12");
      assert.deepEqual([await kartYazisi(is.f), await borc(is.cari)], [[sonBorc[1] ? "overdue" : "active", 30000, ...beklenen], sonBorc]);
    });
  // Karttan tahsilat kartın bölünmemiş kısmını da kapatır; kapora duruyorsa yine kaporadır, silindiyse o para taksitlere sayılır.
  for (const [ad, silinir, beklenen, sonBorc] of [
    ["durur", false, [5000, 19000, "5000/0 5000/4000 5000/5000 5000/5000 5000/5000"], 19000],
    ["silinir", true, [0, 24000, alti("6000/0")], 24000],
  ])
    it(`kapora ${ad}, 6.000 karttan alınır ve yeniden dağıtılır; araya giren açık faturada da aynı`, async () => {
      for (const araya of [0, 5000]) {
        const is = await kesilen(5000);
        if (silinir) await sil(is);
        if (araya) await kes(is.cari, araya, { adet: 0, tarih: "06.10" });
        saat("10.11");
        bekle(await k.admin.post(`${W}/plans/${is.f.planId}/entries`, { kind: "in", amount: 6000, method: "cash", date: gun("10.11"), similarOk: true }));
        bekle(await dagit(is.f, 5, "10.12"));
        const [durum, toplam, kapora, , taksitler] = await kartYazisi(is.f);
        // Araya giren 5.000'lik açık fatura kaporayı alırsa kartın kalanı o kadar artar; bölünen tutar ve müşterinin borcu değişmez.
        assert.deepEqual([durum, toplam, kapora, taksitler.split(" ").map(x => Number(x.split("/")[0])), (await borc(is.cari))[0]], ["active", 30000, beklenen[0], bes(silinir ? 6000 : 5000), sonBorc + araya], `${araya}`);
        if (!araya) assert.deepEqual((await kartYazisi(is.f)).slice(2), beklenen);
      }
    });
  it("kapora çekti, karşılıksız çıktı: sonradan alınan 6.000 ilk taksiti kapatır", async () => {
    const cari = await musteri();
    const cek = bekle(await k.admin.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: cari, serialNo: "KP-1", bank: "Akbank", drawer: "Keşideci", amount: 5000, issueDate: gun("01.10"), dueDate: gun("01.11") }));
    const f = await kes(cari, 30000, { kutu: true });
    assert.deepEqual((await kartYazisi(f)).slice(1, 4), [30000, 5000, 25000]);
    saat("05.11");
    bekle(await k.admin.post(`${W}/cheques/${cek.id}/actions`, { action: "bounce", date: gun("05.11"), method: "cash", cashForce: true }));
    saat("10.11");
    await kayit(cari, "in", 6000, "10.11");
    bekle(await dagit(f, 5, "10.12"));
    assert.deepEqual([await kartYazisi(f), await borc(cari)], [["active", 30000, 0, 24000, alti("6000/0")], [24000, 0]]);
  });
  it("fatura gününde alınan para kaporadır: silinip 05.10 tarihiyle yeniden yazılırsa 25.000 bölünür", async () => {
    const is = await kesilen(5000);
    await sil(is);
    await kayit(is.cari, "in", 5000, "05.10");
    bekle(await dagit(is.f, 5, "10.12"));
    assert.deepEqual([await kartYazisi(is.f), await borc(is.cari)], [["active", 30000, 5000, 25000, Array(5).fill("5000/5000").join(" ")], [25000, 0]]);
  });
  it("tamamı sonradan ödenince kart biter (cariden ya da karttan); kapora yazısı kalmaz", async () => {
    const [cariden, karttan] = [await kesilen(5000), await kesilen(5000)];
    for (const is of [cariden, karttan]) await sil(is);
    saat("15.11");
    await kayit(cariden.cari, "in", 30000, "15.11");
    bekle(await k.admin.post(`${W}/plans/${karttan.f.planId}/entries`, { kind: "in", amount: 30000, method: "cash", date: gun("15.11"), similarOk: true }));
    for (const is of [cariden, karttan]) assert.deepEqual([await kartYazisi(is.f), await borc(is.cari)], [["done", 30000, 0, 0, Array(5).fill("5000/0").join(" ")], [0, 0]]);
  });
  it("taksit indirimi kapora sayılmaz: 26.000 alınıp 1.000 indirilince kalan 3.000", async () => {
    const is = await kesilen(5000);
    await sil(is);
    saat("15.11");
    bekle(await k.admin.post(`${W}/plans/${is.f.planId}/entries`, { kind: "in", amount: 26000, method: "cash", date: gun("15.11"), similarOk: true }));
    bekle(await dagit(is.f, 5, "10.12"));
    bekle(await k.admin.post(`${W}/plans/${is.f.planId}/discount`, { amount: "1000", spread: "equal" }));
    assert.deepEqual([(await kartYazisi(is.f)).slice(1, 4), await borc(is.cari)], [[30000, 0, 3000], [3000, 0]]);
  });
  // Taksitler elle tamamlanmış kartta faturanın tutarı değişir: fark son taksite, toplam faturayı aşmaz.
  for (const [ad, hazirla, adimlar] of [
    ["silinir, elle 6. taksit 5.000", async is => (await sil(is), await taksitEkle(is, 5000, "2027-04-10")), [[36000, 0, [...bes(5000), 11000]], [24000, 0, [5000, 5000, 5000, 5000, 4000]], [36000, 0, [...bes(5000), 11000]]]],
    ["silinir, son taksit elle 10.000", async is => (await sil(is), await sonTaksit(is, { amount: 10000 })), [[36000, 0, [5000, 5000, 5000, 5000, 16000]]]],
    ["silinir, yalnız ilk vade elle 20.11", async is => (await sil(is), await sonTaksit(is, { sira: 0, dueDate: gun("20.11") })), [[36000, 0, [5000, 5000, 5000, 5000, 16000]]]],
    ["2.000'e iner, elle 6. taksit 3.000", async is => (await yaz(is, { amount: 2000 }), await taksitEkle(is, 3000, "2027-04-10")), [[36000, 2000, [...bes(5000), 9000]]]],
    ["durur, son taksit elle 10.000", async is => sonTaksit(is, { amount: 10000 }), [[36000, 5000, [5000, 5000, 5000, 5000, 16000]]]],
  ])
    it(`kapora ${ad}: tutar değişince`, async () => {
      const is = await kesilen(5000);
      await hazirla(is);
      const once = await kartYazisi(is.f);
      assert.deepEqual(await kartYazisi(await duzelt(is.f, {}, 0, { elle: true })), once, "dokunmadan kaydet değiştirmez");
      for (const [tutar, kapora, taksitler] of adimlar) {
        const c = await kart(await duzelt(is.f, {}, tutar, { elle: true }));
        assert.deepEqual([c.toplam, c.taksit, await borc(is.cari)], [tutar, taksitler, [tutar - kapora, (await borc(is.cari))[1]]], `${tutar}`);
      }
    });
});

describe("sipariş, taslak, iptal", () => {
  const siparisli = async (kapora = 5000) => {
    const cari = await musteri();
    const siparis = await k.siparis(cari, { issueDate: gun("01.10"), lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: 3000, vatRate: 0 }] });
    if (kapora) await kayit(cari, "in", kapora, "01.10");
    return { cari, siparis };
  };
  const taksitli = extra => ({ issueDate: gun("05.10"), payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 5, firstDue: gun("10.11"), everyMonths: 1 }, ...extra } });
  it("siparişten gelende seçim yazılmamışsa işaretli; işaretsiz seçilirse öyle saklanır; ikisi de dokunmadan kaydette durur", async () => {
    for (const [extra, tutar, secim] of [[{}, 5000, true], [{ deductAdvance: false }, 6000, false]]) {
      const { siparis } = await siparisli();
      const f = bekle(await k.admin.post(`${W}/invoices`, faturaGovdesi(siparis, [10], taksitli(extra))));
      const once = await kart(f);
      assert.deepEqual([once.taksit, f.payment.deductAdvance], [bes(tutar), secim]);
      const sonra = await duzelt(f, {});
      assert.deepEqual([await kart(sonra), sonra.payment.deductAdvance], [once, secim]);
    }
  });
  it("taslak seçimi taşır, düşen avans kaydedildiği gün bulunur; iptal edilip yeniden kesilince aynı kart", async () => {
    const { cari, siparis } = await siparisli(0);
    const taslak = bekle(await k.admin.post(`${W}/invoices`, faturaGovdesi(siparis, [10], { ...taksitli({ deductAdvance: true }), status: "draft" })));
    assert.equal(taslak.payment.deductAdvance, true);
    await kayit(cari, "in", 5000, "05.10");
    const f = bekle(await k.admin.post(`${W}/invoices/${taslak.id}/issue`, {}));
    assert.deepEqual((await kart(f)).taksit, bes(5000));
    bekle(await k.admin.post(`${W}/invoices/${f.id}/cancel`, { reason: "yanlış" }));
    const yeni = bekle(await k.admin.post(`${W}/invoices`, faturaGovdesi(siparis, [10], taksitli({}))));
    assert.deepEqual([(await kart(yeni)).taksit, await borc(cari)], [bes(5000), [25000, 0]]);
  });
  it("kutuya dokunulmadan yazılan taslakta işaret durur: satırı siparişten kopsa da kaydedilen kart işaretlidir; işaretsiz yazılan işaretsiz kalır", async () => {
    for (const [secim, beklenen] of [[{}, bes(5000)], [{ deductAdvance: false }, bes(6000)]]) {
      const { cari, siparis } = await siparisli(0);
      await kayit(cari, "in", 5000, "05.10");
      const taslak = bekle(await k.admin.post(`${W}/invoices`, faturaGovdesi(siparis, [10], { ...taksitli(secim), status: "draft" })));
      const { deductAdvance, ...odeme } = taslak.payment;
      assert.equal(deductAdvance !== false, secim.deductAdvance !== false);
      const govdesi = duzenleGovdesi(taslak);
      const kopuk = bekle(await k.admin.put(`${W}/invoices/${taslak.id}`, { ...govdesi, status: "draft", payment: secim.deductAdvance === false ? taslak.payment : odeme, lines: [{ name: "Vestiyer", qty: 1, unit: "Adet", unitPrice: 30000, vatRate: 0 }] }));
      assert.equal(kopuk.order, undefined);
      const f = bekle(await k.admin.post(`${W}/invoices/${taslak.id}/issue`, {}));
      assert.deepEqual((await kart(f)).taksit, beklenen);
    }
  });
  it("yazılar (S-258-56): 5.000'in 3.000'i eski borca sayıldı; hiç düşmüyorsa düşecek tutar 0; siparişsizde son gün alınan para", async () => {
    const { cari, siparis } = await siparisli(0);
    await kayit(cari, "debt", 3000, "15.09");
    await kayit(cari, "in", 5000, "02.10");
    const g = (extra = {}) => faturaGovdesi(siparis, [10], { ...taksitli({}), ...extra });
    assert.deepEqual(await hesapla(g()), { usable: 2000, checked: true, amount: 2000, split: 28000, note: { received: 5000, elsewhere: 3000, date: gun("02.10"), order: true } });
    await kayit(cari, "debt", 3000, "14.09");
    assert.deepEqual(await hesapla(g()), { usable: 0, checked: true, amount: 0, split: 30000, note: { received: 5000, elsewhere: 5000, date: gun("02.10"), order: true } });
    assert.deepEqual(await hesapla(govde(cari, 1000)), { usable: 0, checked: false, amount: 0, split: 1000, note: { received: 5000, elsewhere: 5000, date: gun("02.10"), order: false } });
    // Taksitsiz faturada, alışta ve iadede avans bilgisi yoktur.
    assert.equal(await hesapla(govde(cari, 1000, { adet: 0 })), undefined);
    assert.equal(await hesapla({ ...govde(cari, 1000), kind: "purchase" }), undefined);
  });
  it("açık hesap faturada cümledeki tutar faturanın vadesine göredir ve kaydedilince düşen tutardır", async () => {
    for (const [eskiVade, vade, duser] of [["20.10", "04.11", 2000], ["20.10", "05.10", 5000], ["20.11", "04.11", 5000], ["20.10", "", 5000]]) {
      const { cari, siparis } = await siparisli(0);
      await kayit(cari, "debt", 3000, "20.09", { dueDate: gun(eskiVade) });
      await kayit(cari, "in", 5000, "05.10");
      const body = faturaGovdesi(siparis, [10], { issueDate: gun("05.10"), payment: { cash: [], cheques: [], endorse: [], rest: "open", ...(vade ? { dueDate: gun(vade) } : {}) } });
      const baslik = `eski borcun vadesi ${eskiVade}, faturanın vadesi ${vade || "boş"}`;
      assert.deepEqual(await hesapla(body), { usable: duser, ...(duser < 5000 ? { note: { received: 5000, elsewhere: 5000 - duser, date: gun("05.10"), order: true } } : {}) }, baslik);
      const f = bekle(await k.admin.post(`${W}/invoices`, body));
      assert.deepEqual([bekle(await k.admin.get(`${W}/invoices/${f.id}`)).open, await borc(cari)], [30000 - duser, [28000, 0]], baslik);
    }
  });
  it("taksitsiz faturaya para sayılmışsa sonradan taksitlenmez (N17); sayılmamışsa taksitlenir", async () => {
    const [parali, parasiz] = [await musteri(), await musteri()];
    await kayit(parali, "in", 5000, "01.10");
    for (const cari of [parali, parasiz]) {
      const f = bekle(await k.admin.post(`${W}/invoices`, govde(cari, 30000, { adet: 0 })));
      const body = { ...duzenleGovdesi(f), payment: govde(cari, 30000, { kutu: true }).payment };
      const sonuc = await k.admin.post(`${W}/invoices/${f.id}/edit`, body);
      if (cari === parali) hata(sonuc, 409, "invoice-paid-elsewhere");
      else assert.deepEqual((await kart(bekle(sonuc))).taksit, bes(6000));
    }
  });
});
