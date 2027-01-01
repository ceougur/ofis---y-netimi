// 2.5.8 S-258-111 = A (kullanıcı: "25.000 yazsın, yanında '5.000,00 TL alacağı düşüldü; faturayı kapatmak için Mahsup Et' desin"). "Kalanın Tamamını …" müşterinin açılış alacağını / Alacak Yaz'ını (tedarikçide açılış borcunu /
// Borç Yaz'ını) yeniden istemez; fatura kendiliğinden kapanmaz (2.0.17), kalanı Mahsup Et kapatır. Beklenen sayılar elle: yazılan = belge − (alacak + avans − eski borç), bakiye 0.
// "NASIL BOZULUR?": 1) alacağın bütünü düşer, eski borç unutulur; 2) kapora ile alacak iki kez ya da eksik düşer; 3) mahsup edilmiş ya da parayla geri verilmiş kısım yeniden düşer; 4) bugün yazılan alacak süren karta sayılmışken
// yeni faturadan da düşer (ertesi gün gecikmiş görünür); 5) karşı yönün kaydı alacak sanılır; 6) taksit indirimi alacak sanılır; 7) Düzenle'de faturanın kendi mahsubu unutulur; 8) düğmeye basılmadan yanıt değişir.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Cari bakiyesini okuyan: "alışımız da varken" 31.000, "karşı yön" 300. Mahsup Et listesindeki tutarı düşen: "geri verilmiş" 25.000, "eski borç" 25.000. Yalnız kapatan alacağı sayan: "eski borcu alacak kapattı" 30.000.
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { OCAK, elle, kos } from "./fixtures/ikiz-255-ortak.mjs";
import { W, bekle, kur } from "./fixtures/teklif-258.mjs";

const GUN = "2026-11-05";
let k;
let sira = 0;
const cari = async (type = "customer", ek = {}) => (await k.cari(`Alacak ${(sira += 1)} Ltd`, { type, ...ek })).id;
const acilis = (tutar, yon = "credit", type = "customer") => cari(type, { openingBalance: String(tutar), openingSide: yon, openingDate: "2026-01-02" });
const kayit = async (id, kind, amount, date, ek = {}) => bekle(await k.admin.post(`${W}/accounts/${id}/entries`, { kind, amount, date, ...(["in", "out"].includes(kind) ? { method: "cash" } : { dueDate: date }), cashForce: true, similarOk: true, ...ek }));
const hesap = async id => bekle(await k.admin.get(`${W}/accounts/${id}`)).totals;
const govde = (id, toplam, { kind = "sale", issueDate = GUN, pesin = 0, payment = {} } = {}) => ({
  kind, ...(kind === "smm" ? { scenario: "smm" } : { profile: "KAGIT" }), accountId: id, issueDate, status: "issued", ...(kind === "purchase" ? { number: `A-${(sira += 1)}` } : {}),
  lines: [{ name: "Mutfak", qty: 1, unit: "Adet", unitPrice: toplam, vatRate: 0 }], payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: "open", ...payment },
});
const taksitli = (count, firstDue) => ({ payment: { rest: "installments", installments: { count, firstDue, everyMonths: 1 } } });
const fatura = async body => bekle(await k.admin.post(`${W}/invoices`, { ...body, cashForce: true })).id;
const iade = async (id, asil, kind, oran, issueDate) => {
  const { lines } = bekle(await k.admin.get(`${W}/invoices/${asil}`));
  await fatura({ kind, profile: "KAGIT", accountId: id, originalId: asil, issueDate, status: "issued", lines: [{ originLineId: lines[0].id, qty: oran }], payment: {} });
};
const indirimliKart = async indirim => {
  const id = await cari();
  const { planId } = bekle(await k.admin.get(`${W}/invoices/${await fatura(govde(id, 1200, { issueDate: "2026-10-20", ...taksitli(4, "2026-12-01") }))}`));
  bekle(await k.admin.post(`${W}/plans/${planId}/discount`, { amount: indirim, spread: "equal" }));
  return id;
};
/** Düğmenin düştüğü: [avans, alacak, mahsup edilecek]. */
const dusulen = async (body, existingId = "") => { const { credit = 0, owed } = bekle(await k.admin.post(`${W}/invoices/calc`, { ...body, askCredit: true, existingId })); return [credit, owed?.amount || 0, owed?.toOffset || 0]; };
/** Ekranın yaptığı: kalan − avans − alacak peşin yazılır. Dönüş: [avans, alacak, yazılan peşin, bakiye, faturanın açığı, yarınki gecikmiş]. */
const tamaminiAl = async (id, toplam, ek = {}) => {
  const [avans, alacak] = await dusulen(govde(id, toplam, ek));
  const pesin = Math.max(0, toplam - avans - alacak);
  const f = await fatura(govde(id, toplam, { ...ek, pesin }));
  const { balance } = await hesap(id);
  const { open } = bekle(await k.admin.get(`${W}/invoices/${f}`));
  k.server.clock.set("2026-11-06T09:00:00");
  const { overdueDebt } = await hesap(id);
  return [avans, alacak, pesin, balance, open, overdueDebt];
};

describe("2.5.8 S-258-111 — Kalanın Tamamını … carinin alacağını yeniden istemez", () => {
  beforeEach(async () => {
    k = await kur({ time: `${GUN}T09:00:00` });
  });
  afterEach(async () => {
    const { ok, checks } = bekle(await k.admin.get(`${W}/ledger/integrity`));
    await k.server.close();
    assert.equal(ok, true, JSON.stringify((checks || []).filter(row => !row.ok)).slice(0, 800));
  });
  it("5.000 açılış alacağı, 30.000 fatura: 25.000 tahsil edilir, borç 0; fatura 5.000 açık kalır, Mahsup Et kapatır", async () => {
    const id = await acilis(5000);
    const f = await fatura(govde(id, 30000, { pesin: 30000 - (await dusulen(govde(id, 30000)))[1] }));
    const url = `${W}/invoices/${f}/offsets`;
    const { open, entries } = bekle(await k.admin.get(url));
    assert.deepEqual([(await hesap(id)).balance, open, entries.map(row => row.left)], [0, 5000, [5000]]);
    bekle(await k.admin.post(url, { counterType: "entry", counterId: entries[0].id, amount: 5000, date: GUN }));
    const { payState, open: kalan } = bekle(await k.admin.get(`${W}/invoices/${f}`));
    assert.deepEqual([payState, kalan, (await hesap(id)).balance], ["paid", 0, 0]);
  });
  // ad: [kurulum → cari, belge, beklenen [avans, alacak, yazılan, bakiye, açık, yarın gecikmiş], belge seçenekleri]
  const hucreler = {
    "Alacak Yaz 1.000, 5.000 satış": [async () => { const id = await cari(); await kayit(id, "credit", 1000, "2026-10-20"); return id; }, 5000, [0, 1000, 4000, 0, 1000, 0]],
    "tedarikçide açılış borcu 5.000, 30.000 alış": [() => acilis(5000, "debt", "supplier"), 30000, [0, 5000, 25000, 0, 5000, 0], { kind: "purchase" }],
    "2.000 eski borç, 5.000 alacak": [async () => { const id = await cari(); await kayit(id, "debt", 2000, "2026-10-01"); await kayit(id, "credit", 5000, "2026-10-20"); return id; }, 30000, [0, 3000, 27000, 0, 3000, 0]],
    "5.000 kapora, 3.000 alacak": [async () => { const id = await acilis(3000); await kayit(id, "in", 5000, "2026-11-03"); return id; }, 30000, [5000, 3000, 22000, 0, 3000, 0]],
    "eski borcu alacak kapattı, kapora boşta": [async () => { const id = await cari(); await kayit(id, "debt", 5000, "2026-10-01"); await kayit(id, "credit", 5000, "2026-10-10"); await kayit(id, "in", 5000, "2026-10-20"); return id; }, 30000, [0, 5000, 25000, 0, 5000, 0]],
    "2.000 eski borç, aynı gün 3.000 alacak ve 5.000 kapora": [async () => { const id = await cari(); await kayit(id, "debt", 2000, "2026-10-01"); await kayit(id, "credit", 3000, "2026-10-20"); await kayit(id, "in", 5000, "2026-10-20"); return id; }, 30000, [3000, 3000, 24000, 0, 3000, 0]],
    "alacağın 1.000'i parayla geri verilmiş": [async () => { const id = await acilis(5000); await kayit(id, "out", 1000, "2026-10-20"); return id; }, 30000, [0, 4000, 26000, 0, 4000, 0]],
    "fatura 2 Kasım tarihli, 1.600 kaporanın 800'ü 4 Kasım'da geri verilmiş": [async () => { const id = await cari(); await kayit(id, "in", 1600, "2026-11-01"); await kayit(id, "out", 800, "2026-11-04"); return id; }, 6400, [800, 0, 5600, 0, 0, 0], { issueDate: "2026-11-02" }],
    "fatura 2 Kasım tarihli, 1.600 alacağın 800'ü 4 Kasım'da geri verilmiş": [async () => { const id = await cari(); await kayit(id, "credit", 1600, "2026-11-01"); await kayit(id, "out", 800, "2026-11-04"); return id; }, 6400, [0, 800, 5600, 0, 800, 0], { issueDate: "2026-11-02" }],
    "fatura günü 1.600 kapora alınıp 800'ü geri verilmiş": [async () => { const id = await cari(); await kayit(id, "in", 1600, GUN); await kayit(id, "out", 800, GUN); return id; }, 6400, [800, 0, 5600, 0, 0, 0]],
    "alacak belgeden büyük": [() => acilis(40000), 30000, [0, 40000, 0, -10000, 30000, 0]],
    "bugün yazılan alacak süren karta sayılmış": [async () => { const id = await cari(); await fatura(govde(id, 12000, { issueDate: "2026-10-20", ...taksitli(12, "2026-12-01") })); await kayit(id, "credit", 5000, GUN); return id; }, 30000, [0, 0, 30000, 7000, 0, 0]],
    "dün yazılan alacak süren karta sayılmış": [async () => { const id = await cari(); await fatura(govde(id, 12000, { issueDate: "2026-10-20", ...taksitli(12, "2026-12-01") })); await kayit(id, "credit", 5000, "2026-11-04"); return id; }, 30000, [0, 0, 30000, 7000, 0, 0]],
    "bugün yazılan alacak vadesi gelmemiş faturaya sayılmış": [async () => { const id = await cari(); await fatura(govde(id, 10000, { issueDate: "2026-10-20", payment: { dueDate: "2026-12-30" } })); await kayit(id, "credit", 5000, GUN); return id; }, 30000, [0, 0, 30000, 5000, 0, 0]],
    "karşı yön: tedarikçiye 700 borcumuz varken ona satış": [async () => { const id = await cari("supplier"); await kayit(id, "credit", 700, "2026-10-01"); return id; }, 1000, [0, 0, 1000, -700, 0, 0]],
    "karşı yön: müşterinin 5.000 borcu varken ondan alış": [async () => { const id = await cari(); await kayit(id, "debt", 5000, "2026-10-20", { dueDate: "2027-01-20" }); return id; }, 1000, [0, 0, 1000, 5000, 0, 0], { kind: "purchase" }],
    "ondan 1.000 alışımız da varken 5.000 alacak": [async () => { const id = await acilis(5000); await fatura(govde(id, 1000, { kind: "purchase", issueDate: "2026-10-20" })); return id; }, 30000, [0, 5000, 25000, -1000, 5000, 0]],
    "ödenmiş faturadan 300 iade ve 500 alacak": [async () => { const id = await cari(); const f = await fatura(govde(id, 1000, { issueDate: "2026-10-10" })); await kayit(id, "in", 1000, "2026-10-12"); await iade(id, f, "sale_return", 0.3, "2026-10-20"); await kayit(id, "credit", 500, "2026-10-21"); return id; }, 5000, [300, 500, 4200, 0, 500, 0]],
    "tedarikçide ödenmiş alıştan 300 iade ve 500 borç": [async () => { const id = await cari("supplier"); const f = await fatura(govde(id, 1000, { kind: "purchase", issueDate: "2026-10-10" })); await kayit(id, "out", 1000, "2026-10-12"); await iade(id, f, "purchase_return", 0.3, "2026-10-20"); await kayit(id, "debt", 500, "2026-10-21"); return id; }, 5000, [300, 500, 4200, 0, 500, 0], { kind: "purchase" }],
    "indirimli kartı aşan alacak: 1.200 kart, 200 indirim, 1.500 alacak": [async () => { const id = await indirimliKart(200); await kayit(id, "credit", 1500, "2026-10-25"); return id; }, 5000, [0, 500, 4500, 0, 500, 0]],
    "alışımızı cari kartından ödedik, 5.000 alacak duruyor": [async () => { const id = await acilis(5000); await fatura(govde(id, 1000, { kind: "purchase", issueDate: "2026-10-10" })); await kayit(id, "out", 1000, "2026-10-20"); return id; }, 30000, [0, 5000, 25000, 0, 5000, 0]],
  };
  for (const [ad, [kurulum, toplam, beklenen, ek = {}]] of Object.entries(hucreler)) it(`${ad}: [avans, alacak, yazılan, bakiye, açık, yarın gecikmiş] = ${beklenen.join(" · ")}`, async () => {
    assert.deepEqual(await tamaminiAl(await kurulum(), toplam, ek), beklenen);
  });
  it("başka faturaya mahsup edilmiş alacak düşmez", async () => {
    const id = await acilis(5000);
    const eski = await fatura(govde(id, 2000, { issueDate: "2026-10-20" }));
    const [{ id: counterId }] = bekle(await k.admin.get(`${W}/invoices/${eski}/offsets`)).entries;
    bekle(await k.admin.post(`${W}/invoices/${eski}/offsets`, { counterType: "entry", counterId, amount: 2000, date: GUN }));
    assert.deepEqual(await tamaminiAl(id, 30000), [0, 3000, 27000, 0, 3000, 0]);
  });
  it("taksit indirimi alacak değildir", async () => {
    assert.deepEqual(await tamaminiAl(await indirimliKart(120), 5000), [0, 0, 5000, 1080, 0, 0]);
  });
  it("Düzenle: faturanın kendi mahsubu alacak sayılır, yeniden Mahsup Et istenmez", async () => {
    const id = await acilis(5000);
    const f = await fatura(govde(id, 30000, { pesin: 25000 }));
    const url = `${W}/invoices/${f}/offsets`;
    assert.deepEqual(await dusulen(govde(id, 32000, { pesin: 25000 }), f), [0, 5000, 5000]);
    bekle(await k.admin.post(url, { counterType: "entry", counterId: bekle(await k.admin.get(url)).entries[0].id, amount: 5000, date: GUN }));
    assert.deepEqual(await dusulen(govde(id, 32000, { pesin: 25000 }), f), [0, 5000, 0]);
  });
  // 9.000'lik fatura, 3.000'lik Alacak / Borç Yaz satırıyla mahsuplu: faturadan ne kaldıysa (6.000) düğme onu yazar; carinin eski borcu ya da türü bunu değiştirmez.
  for (const [ad, type, kind, eski] of [
    ["eski borcu olan müşteri", "customer", "sale", 4000],
    ["müşteriden alış", "customer", "purchase", 0],
    ["eski borcumuz olan tedarikçi", "supplier", "purchase", 4000],
  ]) it(`Düzenle: mahsup edilmiş 3.000 yeniden istenmez — ${ad}`, async () => {
    const id = await cari(type);
    const [borc, karsi] = kind === "sale" ? ["debt", "credit"] : ["credit", "debt"];
    if (eski) await kayit(id, borc, eski, "2026-10-01");
    await kayit(id, karsi, 3000, "2026-10-20");
    const f = await fatura(govde(id, 9000, { kind }));
    const url = `${W}/invoices/${f}/offsets`;
    bekle(await k.admin.post(url, { counterType: "entry", counterId: bekle(await k.admin.get(url)).entries[0].id, amount: 3000, date: GUN }));
    assert.equal(bekle(await k.admin.get(`${W}/invoices/${f}`)).open, 6000, "ön koşul: faturanın Kalan'ı");
    const { credit = 0, owed, offset = 0 } = bekle(await k.admin.post(`${W}/invoices/calc`, { ...govde(id, 9000, { kind }), askCredit: true, existingId: f }));
    assert.deepEqual([credit + (owed?.amount || 0) + offset, owed?.toOffset || 0], [3000, 0], "düğmede düşen; yeniden Mahsup Et istenen");
  });
  it("serbest meslek makbuzunda da düşer; düğmeye basılmadan ön hesabın yanıtı aynıdır", async () => {
    const id = await acilis(300);
    assert.deepEqual(await dusulen(govde(id, 1000, { kind: "smm" })), [0, 300, 300]);
    const yanit = bekle(await k.admin.post(`${W}/invoices/calc`, govde(id, 30000)));
    assert.deepEqual([Object.hasOwn(yanit, "credit"), Object.hasOwn(yanit, "owed")], [false, false]);
  });
});

describe("2.5.8 S-258-111 — yıl devrinden sonra", () => {
  const yaz = (gun, tur, tutar) => elle(gun, (p, o) => p.kayit(o.C, tur, tutar, `2026-${gun.slice(3)}-${gun.slice(0, 2)}`));
  const tedarikci = gun => elle(gun, (p, o) => p.ok("tür", p.api.put(p.w(`accounts/${o.C}`), { name: o.ad, type: "supplier" })));
  const alis = (gun, tutar) => elle(gun, (p, o) => p.fatura(o.C, `2026-${gun.slice(3)}-${gun.slice(0, 2)}`, 1, { rest: "open" }, { kind: "purchase", fiyat: tutar }));
  const satis = (gun, tutar) => elle(gun, (p, o) => p.fatura(o.C, `2026-${gun.slice(3)}-${gun.slice(0, 2)}`, 1, { rest: "open" }, { fiyat: tutar }));
  // ad: [belgenin türü, beklenen [avans, alacak], adımlar]
  const hucreler = {
    "5.000 alacak": ["sale", [0, 5000], [yaz("20.10", "credit", 5000)]],
    "2.000 eski borç, 5.000 alacak": ["sale", [0, 3000], [yaz("01.10", "debt", 2000), yaz("20.10", "credit", 5000)]],
    "5.000 kapora, 3.000 alacak": ["sale", [5000, 3000], [yaz("20.10", "credit", 3000), yaz("03.11", "in", 5000)]],
    "1.000 alışımız, 5.000 alacak": ["sale", [0, 5000], [alis("10.10", 1000), yaz("20.10", "credit", 5000)]],
    "tedarikçide 5.000 borç": ["purchase", [0, 5000], [tedarikci("01.10"), yaz("20.10", "debt", 5000)]],
    "tedarikçiye 1.000 satışımız, 5.000 borç": ["purchase", [0, 5000], [tedarikci("01.10"), satis("10.10", 1000), yaz("20.10", "debt", 5000)]],
  };
  for (const devirli of [false, true]) it(devirli ? "devredilen şirkette" : "devredilmeyen (kilitli) şirkette", async () => {
    const { ek } = await kos({
      devirli, raporlu: false, okumalar: [OCAK], hucreler: Object.fromEntries(Object.entries(hucreler).map(([ad, [, , adim]], n) => [`${n + 1}`, { ad, adim }])),
      sonra: async ({ p, O }) => Object.fromEntries(await Promise.all(Object.entries(hucreler).map(async ([ad, [kind]], n) => {
        const { credit = 0, owed } = await p.ok("ön hesap", p.api.post(p.w("invoices/calc"), { ...govde(O[n + 1].C, 30000, { kind, issueDate: OCAK }), askCredit: true }));
        return [ad, [credit, owed?.amount || 0]];
      }))),
    });
    assert.deepEqual(ek, Object.fromEntries(Object.entries(hucreler).map(([ad, [, beklenen]]) => [ad, beklenen])));
  });
});
