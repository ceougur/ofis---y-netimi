// 2.5.8 ET-35 ve ET-26 (S-258-15 = A): eskiyen KDV mahsubunu Bilanço ve sonraki ayın mahsup ön izlemesi de söyler; hiçbiri durdurmaz, hiçbir sayı değişmez.
//   ET-35: Devri Yenile Aralık'ın KDV'sini değiştirir → Ocak fişinin devredeni eskir. Bilanço'nun "KDV Mahsubu Güncel Değil" nedeninde ay, eski ve yeni devreden.
//   ET-26: önceki ayın mahsubu güncel değilken sonraki ayın KDV Mahsup Fişi penceresi uyarır; cümle KDV Özeti'nin notuyla aynı (S-M1-3 = C).
// NASIL BOZULUR? devreden arttı / azaldı · mahsup yenilendi · fiş geri alındı · azalan İndirilecek KDV (S4: sonraki mahsupta düşer, eskimez) · arada mahsuplu ay · aynı gün iptal · zincirin sonraki ayı.
// HANGİ YANLIŞ KOD GEÇERDİ? Yalnız artışı arayan → "azaldı" · devrin 01.01 günlü açılışını Ocak'ın devredeni saymayan → Yenile'den ÖNCE de neden çıkar · geri alınmış fişi sayan → "yenilendi" ·
//   her farkı eskimiş sayan → S4 hücresi · yalnız bir önceki aya bakan → Ekim · ön izlemeyi durduran → "durdurmaz".
// Sayılar elle: Aralık satış KDV 200, alış 1.000 + 320 → devreden 1.120; Ocak satış KDV 3.000 → ödenecek 1.880.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

const NOT = "mahsup fişi güncel değil — mahsubu geri alıp yeniden mahsup edin";
const acik = [];
after(async () => {
  for (const side of acik) await side.server.close();
});

async function ofis(gun) {
  const s = saat(gun);
  const side = await boot({ now: s.now });
  acik.push(side);
  const company = (await side.api.post("/api/companies", { name: "KDV Ofisi" })).data.company.id;
  const p = islemler(side.api, company);
  const [musteri, satici] = [await p.cari("Müşteri"), await p.cari("Satıcı", "supplier")];
  let no = 0;
  const govde = (kind, issueDate, kdv, number) => ({ kind, accountId: kind === "sale" ? musteri : satici, issueDate, ...(number ? { number } : {}), lines: [{ name: "Hizmet", qty: 1, unitPrice: kdv * 5, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
  const o = {
    s, side, company, p,
    /** kdv: belgenin KDV'si (TL). */
    satis: async (gun, kdv, q = p) => (await q.ok(`satış ${gun}`, side.api.post(q.w("invoices"), govde("sale", gun, kdv)))).id,
    alis: async (gun, kdv, q = p) => (await q.ok(`alış ${gun}`, side.api.post(q.w("invoices"), govde("purchase", gun, kdv, `ALS-${no += 1}`)))).id,
    alisDegistir: (id, gun, kdv) => p.ok("düzenle", side.api.post(p.w(`invoices/${id}/edit`), govde("purchase", gun, kdv, `ALS-D${no += 1}`))),
    iptal: (id, q = p) => q.ok("iptal", side.api.post(q.w(`invoices/${id}/cancel`), { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true })),
    mahsup: async (ay, q = p) => (await q.ok(`mahsup ${ay}`, side.api.post(q.w("tax/vat-offset"), { month: ay }))).offset,
    geriAl: async (ay, q = p) => {
      const fis = (await q.ok("liste", side.api.get(q.w("tax/vat-offset")))).offsets.find(item => item.month === ay && item.status === "active");
      return q.ok(`geri al ${ay}`, side.api.post(q.w(`tax/vat-offset/${fis.id}/reverse`), {}));
    },
    onizle: async ay => (await p.ok("ön izleme", side.api.get(p.w(`tax/vat-offset?month=${ay}`)))).preview,
    uyari: async ay => (await o.onizle(ay)).warnings.filter(text => text.includes("güncel değil")),
    bilanco: async gun => (await p.ok("bilanço", side.api.get(at(`/api/workspace/financial-statements/balance-sheet?date=${gun}`, company)))).kesinDegil.find(item => item.kod === "kdv-mahsubu-guncel-degil"),
    kdvOzeti: async (from, to) => (await p.rapor("kdv-ozeti", `from=${from}&to=${to}`)).summary,
    hesaplar: async () => [await p.hesap("190"), await p.hesap("360")],
  };
  return o;
}

describe("ET-35 — Devri Yenile'den sonra eskiyen Ocak mahsubu Bilanço'da", () => {
  /** degistir: oturumda Aralık'a yapılan düzeltme. eski / yeni: [190, 360] kuruş (mahsup yenilenmeden / yenilenince). */
  const YONLER = [
    { ad: "arttı: Aralık'a 320 KDV'li alış eklendi", degistir: (o, q) => o.alis("2026-12-20", 320, q), eski: [32000, -188000], yeni: [0, -156000], neden: "Ocak 2027: Devreden KDV 1.120,00 TL iken 1.440,00 TL" },
    { ad: "azaldı: Aralık'ın 320 KDV'li alışı iptal edildi", degistir: (o, q, id) => o.iptal(id, q), eski: [-32000, -188000], yeni: [0, -220000], neden: "Ocak 2027: Devreden KDV 1.120,00 TL iken 800,00 TL" },
  ];
  for (const yon of YONLER) {
    it(yon.ad, async () => {
      const o = await ofis("2026-12-10");
      const { p, side, company } = o;
      await o.satis("2026-12-05", 200);
      await o.alis("2026-12-06", 1000);
      const b = await o.alis("2026-12-07", 320);
      o.s.gun("2027-01-05");
      const aralik = await o.mahsup("2026-12");
      assert.equal(aralik.carryOutMinor, 112000);
      await devret(side.api, company);
      o.s.gun("2027-01-15");
      await o.satis("2027-01-15", 3000);
      o.s.gun("2027-02-03");
      assert.deepEqual([(await o.mahsup("2027-01")).payableMinor, await o.bilanco("2027-01-31"), await o.uyari("2027-02")], [188000, undefined, []], "ön koşul: Devri Yenile'den önce neden yok");
      o.s.gun("2027-02-05");
      const job = await yenileBaslat(side.api, company);
      const oturum = url => `${at(url, company)}&hofArchive=2026&yenile=${job.id}`;
      const q = islemler(side.api, company, oturum);
      await q.ok("Aralık mahsubunu geri al", side.api.post(q.w(`tax/vat-offset/${aralik.id}/reverse`), {}));
      await q.ok("kilit", side.api.put(oturum("/api/admin/period-lock"), { lockedUntil: "2026-11-30", force: true }));
      await yon.degistir(o, q, b);
      await o.mahsup("2026-12", q);
      assert.equal((await bitir(side.api, job)).state, "done");

      const neden = await o.bilanco("2027-01-31");
      assert.deepEqual([neden?.baslik, neden?.ayrinti], ["KDV Mahsubu Güncel Değil", [yon.neden]]);
      assert.equal(await o.bilanco("2027-01-15"), undefined, "Ocak bitmeden bakılan Bilanço'da yok");
      assert.deepEqual(await o.hesaplar(), yon.eski, "sayı değişmez, yalnız neden yazılır");
      const rapor = await p.rapor("bilanco", "to=2027-01-31");
      assert.ok(JSON.stringify(rapor).includes(yon.neden), "Rapor Merkezi'nin Bilanço'sunda da");
      assert.deepEqual(await o.uyari("2027-02"), [`Ocak 2027 (${NOT}).`], "Şubat'ın mahsup penceresi");

      await o.geriAl("2027-01");
      assert.equal(await o.bilanco("2027-01-31"), undefined, "geri alınan fiş sayılmaz");
      await o.mahsup("2027-01");
      assert.deepEqual([await o.bilanco("2027-01-31"), await o.uyari("2027-02"), await o.hesaplar()], [undefined, [], yon.yeni], "mahsup yenilendi");
    });
  }
});

describe("ET-26 — önceki ayın mahsubu güncel değilken sonraki ayın ön izlemesi", () => {
  /** Kasım: satış KDV 1.600, alış 400; mahsup (ödenecek 1.200). Aralık: satış KDV 700. */
  const kur = async () => {
    const o = await ofis("2026-11-30");
    o.satisId = await o.satis("2026-11-10", 1600);
    o.alisId = await o.alis("2026-11-12", 400);
    o.s.gun("2026-12-02");
    assert.equal((await o.mahsup("2026-11")).payableMinor, 120000);
    await o.satis("2026-12-02", 700);
    return o;
  };
  const sayilar = view => [view.outMinor, view.inMinor, view.carryInMinor, view.payableMinor, view.carryOutMinor, view.blocks.length];

  it("arttı: Kasım'a geç gelen alış → uyarır, durdurmaz, sayı aynı; mahsup yenilenince susar", async () => {
    const o = await kur();
    const once = await o.onizle("2026-12");
    assert.deepEqual(once.warnings, []);
    await o.alis("2026-11-20", 60);
    const sonra = await o.onizle("2026-12");
    assert.deepEqual(sonra.warnings, [`Kasım 2026 (${NOT}).`]);
    assert.deepEqual(sayilar(sonra), sayilar(once));
    assert.ok((await o.kdvOzeti("2026-11-01", "2026-11-30")).some(([, value]) => String(value).includes(NOT)), "KDV Özeti'nin notu aynı cümle");
    assert.deepEqual(await o.uyari("2026-10"), [], "önceki ayın penceresinde sonraki ayın uyarısı yok");
    o.s.gun("2027-01-02");
    const fis = await o.mahsup("2026-12");
    assert.equal(fis.payableMinor, 70000, "durdurmaz");
    await o.geriAl("2026-12");
    await o.geriAl("2026-11");
    await o.mahsup("2026-11");
    assert.deepEqual(await o.uyari("2026-12"), []);
  });

  it("azaldı: Kasım'ın alışı küçüldü → eskimez, azalış Aralık'ta düşülür (S4); yalnız bugünkü uyarı", async () => {
    const o = await kur();
    await o.alisDegistir(o.alisId, "2026-11-12", 250);
    const view = await o.onizle("2026-12");
    assert.deepEqual([view.inMinor, view.payableMinor], [-15000, 85000]);
    assert.equal(view.warnings.length, 1);
    assert.match(view.warnings[0], /azaltan kayıtlar \(150,00 TL\)/);
  });

  it("aynı gün iptal (S-M1-3): 30 Kasım'da mahsup, sonra satış iptal → Aralık uyarır", async () => {
    const o = await ofis("2026-11-30");
    await o.satis("2026-11-10", 600);
    const satis = await o.satis("2026-11-11", 1000);
    await o.alis("2026-11-12", 400);
    await o.mahsup("2026-11");
    assert.deepEqual(await o.uyari("2026-12"), []);
    await o.iptal(satis);
    assert.deepEqual(await o.uyari("2026-12"), [`Kasım 2026 (${NOT}).`]);
  });

  it("arada mahsuplu ay: Ekim ve Kasım'dan yalnız Ekim eskidi → Aralık Ekim'i söyler; ikisi eskiyince ikisini", async () => {
    const o = await ofis("2026-10-31");
    await o.satis("2026-10-10", 500);
    o.s.gun("2026-11-30");
    await o.satis("2026-11-10", 900);
    o.s.gun("2026-12-02");
    await o.mahsup("2026-10");
    await o.mahsup("2026-11");
    await o.alis("2026-10-20", 80);
    assert.deepEqual(await o.uyari("2026-12"), [`Ekim 2026 (${NOT}).`]);
    await o.alis("2026-11-20", 70);
    assert.deepEqual(await o.uyari("2026-12"), [`Ekim 2026, Kasım 2026 (${NOT}).`]);
  });
});
