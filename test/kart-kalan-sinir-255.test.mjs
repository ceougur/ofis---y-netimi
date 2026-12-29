// 2.5.5 para-3 (docs/devir/2.5.5-DEVAM/para-3-girdi.md §5) — taksit kartının Kalan'ı, mevcut borca açılan yeni kartın sınırı, kartı küçülten kural.
// S-254-KART-KALAN = B, S-255-9 = A: Alacak Yaz ve alışla kapanan tutar Kalan'dan düşer, kendi adıyla. S-C5C-4 = A (SK-57 / 58 / 59): sınır tek borç sırasından. S118 = B: tahsilat sınırı kartın kendi
// tahsilatına göre. Beklenen sayılar iş emrinde ELLE yazılıdır.
// DERS 59 — "hangi yanlış kod geçerdi?": Kalan'ı bakiyeye eşitleyen L1'i geçer, L8 ve L11'de düşer · sınırı "bakiye − ilk kartın Kalan'ı" yapan L7'yi geçer, L11 ve L12'de düşer ·
//   trimCovers'ı hiç kesmeyen L9'u geçer, L10'da düşer · iki yeni tutarı tek kutuda toplayan L1 ve L3'ü ayrı ayrı geçer, L4'te düşer · kesmeyen (kartı aşan) L1'i geçer, L2 ve L6'da düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { PdfDocument, loadFont } from "../server/lib/pdf-write.mjs";
import { boot, pdfText, pdfYazilar } from "./banka-210-ortak.mjs";
import { acik, islemler, kurus, saat } from "./fixtures/para-254-ortak.mjs";
import * as ikizAdimlari from "./fixtures/ikiz-255-ortak.mjs";

const BAS = "2026-02-02";
const ILK = "2027-02-01";
const SONRAKI = "2027-05-01"; // ikinci kartın ilk vadesi: birinci kartın son taksitinden sonra
const { DEVIR_GUNU, OCAK, SUBAT, borcKarti, borcYaz, elle, faturaya, fatura, g, iade, karttan, kos, tahsilat } = ikizAdimlari;
const tl = value => (Number(value) || 0) * 100;

describe("2.5.5 para-3 — kartın Kalan'ı ve yeni kart sınırı", { timeout: 600_000 }, () => {
  let side, p, s, urun;
  let sira = 0;
  let gun = BAS;
  // Her adım bir sonraki günde: aynı günün borcu ödemeden önce sayılır, adım sırası sonucu değiştirir.
  const ileri = () => {
    gun = new Date(Date.parse(`${gun}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    s.gun(gun);
    return gun;
  };
  before(async () => {
    s = saat(gun);
    side = await boot({ now: s.now });
    const company = (await side.api.post("/api/companies", { name: "Kart Kalan" })).data.company.id;
    p = islemler(side.api, company);
    urun = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "100", openingQty: "1000", openingCash: false, openingDate: BAS }))).id;
  });
  after(async () => {
    try {
      await p.mutabakat("bütün hücrelerden sonra");
    } finally {
      await side.server.close();
    }
  });

  const cari = ad => p.cari(`${ad} ${++sira}`);
  const yeniBorc = (C, toplam = 900, adet = 3) => p.kart(C, ileri(), toplam, adet, ILK);
  const satis = (C, tutar) => p.fatura(C, ileri(), 1, acik, { fiyat: tutar });
  const alis = (C, tutar) => p.fatura(C, ileri(), 1, acik, { fiyat: tutar, kind: "purchase" });
  const alacakYaz = (C, tutar) => p.kayit(C, "credit", tutar, ileri());
  const bagsiz = (C, tutar) => p.kayit(C, "in", tutar, ileri());
  const stoktanIade = (C, tutar) => p.ok("stoktan iade", p.api.post(p.w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 100), unitPrice: "100", pay: "account", accountId: C, date: ileri() }));
  /** Mevcut Borç kartı isteği: { status, ileti, id }. */
  const dene = async (C, toplam, ilk = SONRAKI) => {
    const res = await p.api.post(p.w("plans"), { name: "Yeni Kart", registeredOn: gun, total: String(toplam), accountId: C, mode: "auto", count: "3", firstDue: ilk, coversBalance: true });
    return { status: res.status, ileti: res.error || res.data?.error || "", code: res.code || res.data?.code || "", id: res.data?.id ?? res.data?.plan?.id ?? "" };
  };
  const ac = async (C, toplam, ilk) => {
    ileri();
    const sonuc = await dene(C, toplam, ilk);
    assert.equal(sonuc.status, 200, `${toplam} KABUL: ${sonuc.ileti}`);
    return sonuc.id;
  };
  const ret = async (C, toplam, desen) => {
    const sonuc = await dene(C, toplam);
    assert.equal(sonuc.status, 400, `${toplam} RET beklenir, ${sonuc.status}`);
    assert.match(sonuc.ileti, desen);
    return sonuc.ileti;
  };
  const YOK = /^Bu carinin taksitlendirilecek borcu yok/;
  const sinir = tutar => new RegExp(`^Carinin taksitlendirilebilecek borcu ${tutar.replace(/[.]/g, "\\.")} TL; toplam bundan büyük olamaz\\.`);
  const kartOku = id => p.ok("kart", p.api.get(p.w(`plans/${id}`)));
  const bakiye = async C => kurus((await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).totals.balance);
  /** Kartın göstergeleri (kuruş): [toplam, tahsil, iade, Alacak Yaz, alış, Kalan] ve taksitlerin kalanları. */
  const kart = async id => {
    const { totals: t, items } = await kartOku(id);
    return { sayi: [t.total, t.paid, t.returned, t.nettedNote, t.nettedBuy, t.remaining].map(kurus), taksit: items.map(item => kurus(item.remaining)), tahsil: items.map(item => kurus(item.paid)) };
  };
  const bekle = async (id, sayi, ad) => assert.deepEqual((await kart(id)).sayi, sayi.map(tl), `${ad}: [toplam, tahsil, iade, Alacak Yaz, alış, Kalan]`);
  /** Kalan dört yerde: kart penceresi, Taksitler listesi, cari kartı, Cari Listesi (Taksitten Kalan). */
  const dortYer = async (C, id) => {
    const [pencere, liste, kartta, satir] = [
      await kartOku(id),
      (await p.ok("Taksitler", p.api.get(p.w("plans?status=all&limit=1000")))).plans.find(row => row.id === id),
      (await p.ok("cari", p.api.get(p.w(`accounts/${C}`)))).plans.find(row => row.id === id),
      (await p.ok("Cari Listesi", p.api.get(p.w("accounts?limit=500")))).accounts.find(row => row.id === C),
    ];
    return [pencere.totals.remaining, liste.totals.remaining, kartta.totals.remaining, satir.planRemaining].map(kurus);
  };
  /** L7: fatura 900 · Mevcut Borç kartı 600 · bağsız 600 · fatura 600 → sınır 600. */
  const l7 = async ({ ikinci = true } = {}) => {
    const C = await cari("L7");
    await satis(C, 900);
    const ilk = await ac(C, 600, ILK);
    await bagsiz(C, 600);
    await satis(C, 600);
    return { C, ilk, son: ikinci ? await ac(C, 600) : "" };
  };

  it("L1 Yeni Borç kartı 900, Alacak Yaz 100: Kalan dört yerde 800, kendi göstergesiyle", async () => {
    const C = await cari("L1");
    const id = await yeniBorc(C);
    await alacakYaz(C, 100);
    assert.deepEqual(await dortYer(C, id), [800, 800, 800, 800].map(tl));
    await bekle(id, [900, 0, 0, 100, 0, 800], "L1");
    assert.deepEqual((await kart(id)).taksit, [200, 300, 300].map(tl));
    assert.equal(await bakiye(C), tl(800));
    const { items } = await kartOku(id);
    assert.deepEqual(items.map(item => [kurus(item.nettedNote), kurus(item.nettedBuy), kurus(item.returned)]), [[tl(100), 0, 0], [0, 0, 0], [0, 0, 0]], "taksit satırı");
  });
  it("L2 karttan 850 KABUL (S118 = B), gösterge toplamı kartı aşmaz", async () => {
    const C = await cari("L2");
    const id = await yeniBorc(C);
    await alacakYaz(C, 100);
    await p.karttan(C, 850, ileri(), id);
    await bekle(id, [900, 850, 0, 50, 0, 0], "L2");
    assert.equal(await bakiye(C), tl(-50));
  });
  it("L3 alışla kapanan taksit Kalan'dan düşer, adı Alış ile Kapanan", async () => {
    const C = await cari("L3");
    const id = await yeniBorc(C);
    await alis(C, 100);
    await bekle(id, [900, 0, 0, 0, 100, 800], "L3");
    assert.deepEqual(await dortYer(C, id), [800, 800, 800, 800].map(tl));
  });
  it("L3b faturasız alış (Stok › Giriş, cariye) da Alış ile Kapanan'dır", async () => {
    const C = await cari("L3b");
    const id = await yeniBorc(C);
    await p.ok("stok girişi", p.api.post(p.w(`stock/${urun}/moves`), { kind: "in", reason: "purchase", qty: "1", unitPrice: "100", pay: "account", accountId: C, date: ileri() }));
    await bekle(id, [900, 0, 0, 0, 100, 800], "L3b");
  });
  // Bağımsız gözler (dk-para3-hesap, dk-para3-ekran): müşteriye verilen kâğıtta toplam 900, tahsil edilen 200, kalan 550 yazıyor, 150'nin nedeni hiçbir yerde yazmıyordu.
  it("Taksit Ekstresi ve makbuz Alacak Yaz / alışla kapananı kendi adıyla yazar; yoksa satır da yoktur", async () => {
    const pdf = async url => {
      const { status, buffer } = await p.api.raw("GET", p.w(url));
      assert.equal(status, 200, url);
      return pdfText(buffer).replace(/\s+/g, " ");
    };
    const oku = async id => {
      const { entries } = await kartOku(id);
      return [await pdf(`plans/${id}/ekstre.pdf`), await pdf(`plans/${id}/entries/${entries.find(row => row.kind === "in").id}/makbuz.pdf`)];
    };
    const C = await cari("Kâğıt");
    const id = await yeniBorc(C);
    await alacakYaz(C, 100);
    await alis(C, 50);
    await p.karttan(C, 200, ileri(), id);
    await bekle(id, [900, 200, 0, 100, 50, 550], "kâğıt");
    const [ekstre, makbuz] = await oku(id);
    for (const metin of ["Alacak Yaz ile Kapanan: 100,00 TL (tahsilat sayılmaz)", "Alış ile Kapanan: 50,00 TL (tahsilat sayılmaz)"]) assert.ok(ekstre.includes(metin), `ekstre: ${metin}`);
    for (const metin of ["Alacak Yaz ile Kapanan", "Alış ile Kapanan", "550,00 TL"]) assert.ok(makbuz.includes(metin), `makbuz: ${metin} — ${makbuz.slice(0, 600)}`);
    const D = await cari("Kâğıt düz");
    const duz = await yeniBorc(D);
    await p.karttan(D, 200, ileri(), duz);
    for (const metin of await oku(duz)) assert.doesNotMatch(metin, /ile kapanan/i);
  });
  // Ekran yürüyüşü (24.12.2026): makbuzda "İade / Değersiz ile Kapanan" tutarın üstüne biniyor, "Alacak Yaz ile Kapanan" tutara bitişik duruyordu (ilki 2.5.4'te de).
  it("makbuz ve Taksit Ekstresi: aynı satırdaki yazılar birbirine binmez (üç kapanış birden, büyük tutar)", async () => {
    const font = ad => loadFont(fileURLToPath(new URL(`../server/assets/fonts/LiberationSans-${ad}.ttf`, import.meta.url)));
    const olcu = new PdfDocument({ fonts: { regular: font("Regular"), bold: font("Bold") } });
    const C = await cari("Yazı yeri");
    const id = await yeniBorc(C, 1234567, 12);
    await alacakYaz(C, 123456);
    await alis(C, 98765);
    await stoktanIade(C, 1000);
    await p.karttan(C, 345678, ileri(), id);
    await bekle(id, [1234567, 345678, 1000, 123456, 98765, 665668], "yazı yeri");
    const makbuzNo = (await kartOku(id)).entries.find(row => row.kind === "in").id;
    for (const url of [`plans/${id}/entries/${makbuzNo}/makbuz.pdf`, `plans/${id}/ekstre.pdf`]) {
      const { status, buffer } = await p.api.raw("GET", p.w(url));
      assert.equal(status, 200, url);
      const satirlar = Map.groupBy(pdfYazilar(buffer).filter(({ text }) => text.trim()), ({ y }) => y);
      assert.ok([...satirlar.values()].flat().some(({ text }) => /^İade \/ Değersiz ile Kapanan/.test(text)), `${url}: iade satırı`);
      for (const yazilar of satirlar.values()) {
        yazilar.sort((a, b) => a.x - b.x);
        for (const [sirasi, { text, font: ad, size, x }] of yazilar.slice(0, -1).entries()) {
          const anahtar = Object.keys(olcu.fonts).find(key => olcu.fonts[key].resource === ad);
          const bosluk = yazilar[sirasi + 1].x - (x + olcu.measure(text, anahtar, size));
          assert.ok(bosluk >= 4, `${url}: "${text}" ile "${yazilar[sirasi + 1].text}" arası ${bosluk.toFixed(1)}`);
        }
      }
    }
  });
  it("makbuz: kapanan tutarı olan kartta uzun müşteri adı eksiksiz yazılır (değer kolonu dardır)", async () => {
    const ad = "Abdurrahman Gazi Karaosmanoğlu Uluslararası Taşımacılık ve Lojistik Hizmetleri Sanayi Ticaret Limited Şirketi";
    const C = await cari("Uzun ad");
    const id = await yeniBorc(C);
    await p.ok("kartın adı", p.api.put(p.w(`plans/${id}`), { name: ad }));
    await alacakYaz(C, 100);
    await p.karttan(C, 200, ileri(), id);
    const { entries } = await kartOku(id);
    const { buffer } = await p.api.raw("GET", p.w(`plans/${id}/entries/${entries.find(row => row.kind === "in").id}/makbuz.pdf`));
    const buyuk = pdfYazilar(buffer).filter(({ size }) => size === 11.5).map(({ text }) => text.trim()).join(" ");
    assert.ok(buyuk.includes(ad), buyuk);
  });
  it("L4 Alacak Yaz, bağsız tahsilat ve alış ayrı göstergelerde", async () => {
    const C = await cari("L4");
    const id = await yeniBorc(C);
    await alacakYaz(C, 100);
    await bagsiz(C, 200);
    await alis(C, 50);
    await bekle(id, [900, 200, 0, 100, 50, 550], "L4");
    assert.equal(await bakiye(C), tl(550));
  });
  it("L5 stoktan faturasız iade bugünkü gibi: İade ile Kapanan", async () => {
    const C = await cari("L5");
    const id = await yeniBorc(C);
    await stoktanIade(C, 100);
    const { totals: t } = await kartOku(id);
    assert.deepEqual([t.total, t.paid, t.returned, t.remaining].map(kurus), [900, 0, 100, 800].map(tl));
    assert.deepEqual([kurus(t.nettedNote), kurus(t.nettedBuy)], [0, 0]);
  });
  it("L6 Alacak Yaz carinin borcunu aşınca gösterge kartın toplamında kesilir", async () => {
    const C = await cari("L6");
    const id = await yeniBorc(C);
    await bagsiz(C, 500);
    await alacakYaz(C, 700);
    await bekle(id, [900, 500, 0, 400, 0, 0], "L6");
    assert.equal(await bakiye(C), tl(-300));
  });
  it("L7 yeni kartın sınırı tek borç sırasından: 900 ve 600,01 RET, 600 KABUL", async () => {
    const { C, ilk } = await l7({ ikinci: false });
    await ret(C, 900, sinir("600,00"));
    await ret(C, 600.01, sinir("600,00"));
    const son = await ac(C, 600);
    assert.deepEqual([(await kart(ilk)).sayi.at(-1), (await kart(son)).sayi.at(-1), await bakiye(C)], [300, 600, 900].map(tl));
    await ret(C, 1, YOK);
  });
  it("L8 iki kartta Alacak Yaz 100: Kalan 200 ve 600, kart tutarları değişmez", async () => {
    const { C, ilk, son } = await l7();
    await alacakYaz(C, 100);
    const [a, b] = [await kart(ilk), await kart(son)];
    assert.deepEqual([await bakiye(C), a.sayi.at(-1), b.sayi.at(-1), a.sayi[0], b.sayi[0]], [800, 200, 600, 600, 600].map(tl));
  });
  it("L9 kart dışı faturanın iadesi iki kartı da küçültmez", async () => {
    const { C, ilk, son } = await l7();
    await p.iade(C, await satis(C, 100), ileri(), 1);
    const [a, b] = [await kart(ilk), await kart(son)];
    assert.deepEqual([a.sayi[0], b.sayi[0], a.sayi.at(-1), b.sayi.at(-1), await bakiye(C)], [600, 600, 300, 600, 900].map(tl));
  });
  it("L10 stoktan faturasız iade 100 iki karttan toplam tam 100 keser", async () => {
    const { C, ilk, son } = await l7();
    await stoktanIade(C, 100);
    const [a, b] = [await kart(ilk), await kart(son)];
    assert.deepEqual([await bakiye(C), a.sayi[0] + b.sayi[0], a.sayi.at(-1) + b.sayi.at(-1)], [800, 1100, 800].map(tl));
  });
  it("L11 taksitli faturanın taksitleri karta girmiş sayılır (SK-59 = A)", async () => {
    const C = await cari("L11");
    await satis(C, 600);
    await satis(C, 300);
    const taksitli = await p.fatura(C, ileri(), 1, { rest: "installments", installments: { count: 1, firstDue: ILK, everyMonths: 1 } }, { fiyat: 300 });
    await ret(C, 1200, sinir("900,00"));
    await ret(C, 900.01, sinir("900,00"));
    const id = await ac(C, 900);
    await p.karttan(C, 300, ileri(), id);
    const faturaKarti = (await p.ok("fatura", p.api.get(p.w(`invoices/${taksitli.id}`)))).planId;
    assert.deepEqual([await bakiye(C), (await kart(id)).sayi.at(-1), (await kart(faturaKarti)).sayi.at(-1)], [900, 600, 300].map(tl));
  });
  it("L12, L13 Yeni Borç kartının borcu ikinci kez taksitlendirilmez; ayrı Borç Yaz taksitlendirilir", async () => {
    const C = await cari("L12");
    await yeniBorc(C);
    await ret(C, 900, YOK);
    await p.kayit(C, "debt", 200, ileri());
    await ret(C, 200.01, sinir("200,00"));
    await ac(C, 200);
  });
  it("L14 tek Mevcut Borç kartında Alacak Yaz Kalan'dan düşer, kart tutarı değişmez", async () => {
    const C = await cari("L14");
    await satis(C, 900);
    const id = await ac(C, 900);
    await bagsiz(C, 500);
    await alacakYaz(C, 100);
    await bekle(id, [900, 500, 0, 100, 0, 300], "L14");
    assert.equal(await bakiye(C), tl(300));
  });
  it("L15 tek kartta bağsız tahsilattan sonra faturasız iade: kart iade kadar küçülür, alınan para kartta kalır (S-256-10 = A; S151 = B)", async () => {
    const C = await cari("L15");
    await satis(C, 900);
    const id = await ac(C, 900);
    await bagsiz(C, 500);
    await stoktanIade(C, 100);
    const { totals: t } = await kartOku(id);
    assert.deepEqual([kurus(t.total), kurus(t.paid), kurus(t.remaining), await bakiye(C)], [800, 500, 300, 300].map(tl));
  });
  it("L16 silinen ikinci kart geri yüklenir; arada 400 alınmışsa yüklenmez", async () => {
    const geri = async id => {
      const oge = (await p.ok("Silinenler", p.api.get(p.w("").replace("/api/workspace/", "/api/admin/trash")))).find(row => row.id === `plan:${id}`);
      assert.ok(oge, "kart Silinenler'de");
      return p.api.post(p.w("").replace("/api/workspace/", "/api/admin/trash/restore"), { id: oge.id });
    };
    const bir = await l7();
    await p.ok("kartı sil", p.api.del(p.w(`plans/${bir.son}`)));
    const donus = await geri(bir.son);
    assert.equal(donus.status, 200, JSON.stringify(donus.data).slice(0, 400));
    assert.deepEqual([(await kart(bir.ilk)).sayi.at(-1), (await kart(bir.son)).sayi.at(-1)], [300, 600].map(tl));
    const iki = await l7();
    await p.ok("kartı sil", p.api.del(p.w(`plans/${iki.son}`)));
    await bagsiz(iki.C, 400);
    const red = await geri(iki.son);
    assert.equal(red.status, 409);
    assert.match(red.error || red.data.error, /taksitlendirilebilecek borç 200,00 TL, kartın kalanı 600,00 TL/);
  });
  it("L17 Borçta Kalsın ile kapatılan ikinci kartın borcu yeniden kart açtırmaz", async () => {
    const { C, son } = await l7();
    assert.equal((await kart(son)).sayi.at(-1), tl(600));
    await p.ok("Kartı Kapat", p.api.put(p.w(`plans/${son}`), { status: "closed", closeRemaining: 600 }));
    const ileti = await ret(C, 1, YOK);
    assert.match(ileti, /“Yeni Kart” kartında 600,00 TL duruyor/);
  });
  it("L18 toplu kart (bakiye) aynı sınırı açar", async () => {
    const { C } = await l7({ ikinci: false });
    const govde = { ids: [C], amountMode: "balance", count: "3", firstDue: ILK, everyMonths: "1", skipExisting: true };
    const on = await p.ok("toplu ön izleme", p.api.post(p.w("accounts/bulk-plan"), { ...govde, dryRun: true }));
    assert.deepEqual([on.created, kurus(on.total)], [1, tl(600)]);
    const yapilan = await p.ok("toplu", p.api.post(p.w("accounts/bulk-plan"), govde));
    assert.deepEqual([yapilan.created, kurus(yapilan.total)], [1, tl(600)]);
    await ret(C, 1, YOK);
  });

  it("L20 rastgele 200 cari: Kalan = kuyruktaki kalan, göstergeler toplamı = kart, sınır = bakiye − kartların Kalan'ı", async () => {
    let a = 20260255;
    const r = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const sec = dizi => dizi[Math.floor(r() * dizi.length)];
    const gorulen = { alacak: 0, alis: 0, iade: 0, sinirli: 0, ikiKart: 0 };
    const kisiler = [];
    for (let n = 0; n < 200; n += 1) kisiler.push({ C: await cari("Rastgele"), adimlar: [], faturalar: [], kartlar: [], sayi: 4 + Math.floor(r() * 5) });
    // Adımlar tur tur: her turda herkes bir adım, tur başına bir gün.
    for (let tur = 0; tur < 9; tur += 1) {
      const bugun = ileri();
      for (const { C, adimlar, faturalar, kartlar } of kisiler.filter(kisi => tur < kisi.sayi)) {
        const yap = {
          fatura: async () => { faturalar.push(await p.fatura(C, bugun, sec([2, 3, 5, 9]), acik, { fiyat: 100 })); },
          kart: async () => { kartlar.push(await p.kart(C, bugun, sec([300, 600, 900]), sec([2, 3]), ILK)); },
          mevcut: async () => { const sonuc = await dene(C, sec([200, 300, 600])); if (sonuc.status === 200) kartlar.push(sonuc.id); },
          taksitli: async () => { const f = await p.fatura(C, bugun, 3, { rest: "installments", installments: { count: 3, firstDue: ILK, everyMonths: 1 } }, { fiyat: 100 }); kartlar.push((await p.ok("fatura", p.api.get(p.w(`invoices/${f.id}`)))).planId); },
          bagsiz: () => p.kayit(C, "in", sec([50, 150, 250, 400]), bugun),
          karttan: async () => { if (kartlar.length) await p.api.post(p.w(`plans/${sec(kartlar)}/entries`), { kind: "in", amount: String(sec([50, 100, 250])), method: "cash", date: bugun, similarOk: true, cashForce: true }); },
          alacak: () => p.kayit(C, "credit", sec([50, 120, 300]), bugun),
          alis: () => p.fatura(C, bugun, 1, acik, { fiyat: sec([70, 130, 350]), kind: "purchase" }),
          stokIade: () => p.ok("stoktan iade", p.api.post(p.w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: sec(["1", "2"]), unitPrice: "100", pay: "account", accountId: C, date: bugun })),
          iade: async () => { if (faturalar.length) await p.api.post(p.w("invoices"), { kind: "sale_return", accountId: C, originalId: faturalar[0].id, issueDate: bugun, lines: [{ originLineId: faturalar[0].line, name: "Hizmet", qty: 1, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }); },
        };
        const ad = sec(tur ? Object.keys(yap) : ["fatura", "kart", "taksitli"]);
        adimlar.push(ad);
        await yap[ad]();
      }
    }
    for (const [n, { C, adimlar, kartlar }] of kisiler.entries()) {
      const ne = `${n}: ${adimlar.join(" · ")}`;
      let kalan = 0;
      for (const id of kartlar) {
        const { totals: t, items } = await kartOku(id);
        const taksitler = items.reduce((sum, item) => sum + kurus(item.remaining), 0);
        const bolunmemis = Math.max(0, kurus(t.total) - items.reduce((sum, item) => sum + kurus(item.amount), 0));
        assert.ok(kurus(t.remaining) >= taksitler && kurus(t.remaining) <= taksitler + bolunmemis, `${ne} — Kalan ${t.remaining}, taksitler ${taksitler / 100}, bölünmemiş ${bolunmemis / 100}`);
        const fazla = Math.max(0, kurus(t.ownPaid ?? t.paid) - kurus(t.total));
        assert.equal(kurus(t.paid) - fazla + kurus(t.returned) + kurus(t.nettedNote) + kurus(t.nettedBuy) + kurus(t.remaining), kurus(t.total), `${ne} — göstergelerin toplamı ${JSON.stringify(t)}`);
        for (const item of items) assert.equal(kurus(item.paid) + kurus(item.returned) + kurus(item.nettedNote) + kurus(item.nettedBuy) + kurus(item.remaining), kurus(item.amount), `${ne} — taksit satırı ${JSON.stringify(item)}`);
        kalan += kurus(t.remaining);
        if (t.nettedNote > 0) gorulen.alacak += 1;
        if (t.nettedBuy > 0) gorulen.alis += 1;
        if (t.returned > 0) gorulen.iade += 1;
      }
      if (kartlar.length > 1) gorulen.ikiKart += 1;
      const serbest = Math.max(0, (await bakiye(C)) - kalan);
      const sonuc = await dene(C, 1_000_000);
      if (serbest > 0) {
        gorulen.sinirli += 1;
        assert.ok(sinir(new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 }).format(serbest / 100)).test(sonuc.ileti), `${ne} — sınır ${serbest / 100}: ${sonuc.ileti}`);
      } else assert.match(sonuc.ileti, YOK, ne);
    }
    for (const [ad, adet] of Object.entries(gorulen)) assert.ok(adet >= 10, `rastgele veri ${ad} sınıfını görmüyor: ${adet}`);
  });
  const YOL = /Kapattığınız “Kart” kartında 700,00 TL duruyor; yeniden taksitlendirmek için o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölün\.$/;
  it("L26 tahsilat formunun önerisi ve sınırı kartın kendi hesabından (S118 = B); Kalan ile taksitlerin toplamı aynı", async () => {
    const C = await cari("L26");
    const id = await yeniBorc(C);
    await alis(C, 100);
    const { items, totals, ownNext } = await kartOku(id);
    assert.deepEqual([kurus(ownNext.remaining), kurus(items[0].ownRemaining), kurus(items[0].remaining), kurus(totals.remaining), items.reduce((sum, item) => sum + kurus(item.remaining), 0)], [300, 300, 200, 800, 800].map(tl));
    await p.ok("birinci taksite 300", p.api.post(p.w(`plans/${id}/entries`), { kind: "in", amount: "300", method: "cash", date: gun, itemId: items[0].id, similarOk: true, cashForce: true }));
  });

  // Aynı günün kalemleri önce netleşir (S97 = A): kart o gün 800 borç taşır, son taksitten kırpılır → satırlar 300 + 300 + 200. Yanlış kod: üstteki Kalan 900 kalır (hücreler ayrı günlerde yazıldığı
  // için L1 bunu görmez); payı ilk taksite yazan kod satırları 200 + 300 + 300 gösterir.
  it("L27 kartın gününe sonradan yazılan Alacak Yaz ve alış da Kalan'dan düşer; sınır da buna göre", async () => {
    const ayni = async (ad, yaz) => {
      const C = await cari(ad);
      await satis(C, 900);
      const id = await ac(C, 900, ILK);
      await yaz(C);
      return { C, id };
    };
    const notla = (C, tutar, tarih = gun) => p.kayit(C, "credit", tutar, tarih);
    const alacakli = await ayni("L27 aynı gün", C => notla(C, 100));
    const { sayi, taksit, tahsil } = await kart(alacakli.id);
    assert.deepEqual([sayi, taksit, tahsil], [[900, 0, 0, 100, 0, 800].map(tl), [300, 300, 200].map(tl), [0, 0, 0]]);
    assert.equal((await kartOku(alacakli.id)).items[2].nettedNote, 100, "pay kırpılan taksitte yazar");
    // Yeni 500'lük borç: sınır 1.300 − 800 = 500 (yanlış kod 1.300 − 900 = 400 deyip durdurur).
    await satis(alacakli.C, 500);
    await ret(alacakli.C, 500.01, sinir("500,00"));
    await ac(alacakli.C, 500);

    const alisli = await ayni("L27 alış", C => p.fatura(C, gun, 1, acik, { fiyat: 130, kind: "purchase" }));
    assert.deepEqual((await kart(alisli.id)).sayi, [900, 0, 0, 0, 130, 770].map(tl));

    const dun = new Date(Date.parse(`${gun}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const geriye = await ayni("L27 geriye tarihli", C => notla(C, 120, dun));
    assert.deepEqual((await kart(geriye.id)).sayi, [900, 0, 0, 120, 0, 780].map(tl));

    const ikisi = await ayni("L27 ikisi", async C => { await notla(C, 100); await p.fatura(C, gun, 1, acik, { fiyat: 50, kind: "purchase" }); await bagsiz(C, 300); });
    const son = await kart(ikisi.id);
    assert.deepEqual([son.sayi, son.taksit, await bakiye(ikisi.C)], [[900, 300, 0, 100, 50, 450].map(tl), [0, 300, 150].map(tl), tl(450)]);

    // Karttan önceki alış kartın tutarına zaten girmiştir (900 − 300 = 600'lük kart); kırpılan payın adı sonradan yazılan Alacak Yaz'ınkidir. Yanlış kod "Alış ile Kapanan 100" yazar.
    const C = await cari("L27 önceki alış");
    await satis(C, 900);
    await alis(C, 300);
    const id = await ac(C, 600, ILK);
    await notla(C, 100);
    const onceki = await kart(id);
    assert.deepEqual([onceki.sayi, onceki.taksit], [[600, 0, 0, 100, 0, 500].map(tl), [200, 200, 100].map(tl)]);
  });

  // Aynı gün iki kart (500 ve 400, her biri kendi faturasını taşır), Alacak Yaz 300 ve alış 300: 500'lük faturayı 300 + 200, 400'lüğü 100 kapatır. Bir kalem iki karta birden tam sayılmaz:
  // yanlış kod ikinci karta "Alacak Yaz ile Kapanan 100" yazar (toplam 400, gerçekte 300).
  it("L31 aynı gün iki kart: Alacak Yaz ve alış kartlara gerçek tutarları kadar sayılır", async () => {
    const C = await cari("L31");
    await satis(C, 500);
    await satis(C, 400);
    const ilk = await ac(C, 500, ILK);
    const ikinci = await dene(C, 400, ILK);
    assert.equal(ikinci.status, 200, ikinci.ileti);
    await p.kayit(C, "credit", 300, gun);
    await p.fatura(C, gun, 1, acik, { fiyat: 300, kind: "purchase" });
    assert.deepEqual([(await kart(ilk)).sayi, (await kart(ikinci.id)).sayi, await bakiye(C)], [[500, 0, 0, 300, 200, 0].map(tl), [400, 0, 0, 0, 100, 300].map(tl), tl(300)]);
  });

  // Karar (2): Mahsup Et kartın taşıdığı faturayı kapatır, kart o kadar az borç taşır ve son taksitten kırpılır (300 + 300 + 0). Mahsuptan önce de sonra da Kalan 600: yanlış kod mahsuptan sonra 900'e döner.
  it("L28 Mahsup Et kartın Kalan'ını değiştirmez: alışla kapanan tutar kendi adıyla durur", async () => {
    const C = await cari("L28");
    const satisId = (await satis(C, 900)).id;
    const id = await ac(C, 900, ILK);
    const alisId = (await alis(C, 300)).id;
    const beklenen = [900, 0, 0, 0, 300, 600].map(tl);
    const once = await kart(id);
    assert.deepEqual([once.sayi, once.taksit], [beklenen, [0, 300, 300].map(tl)], "mahsuptan önce");
    await p.mahsup(satisId, "invoice", alisId, 100, ileri());
    const yarim = await kart(id);
    assert.deepEqual([yarim.sayi, yarim.taksit], [beklenen, [100, 300, 200].map(tl)], "yarım mahsup");
    await p.mahsup(satisId, "invoice", alisId, 200, ileri());
    const tam = await kart(id);
    assert.deepEqual([tam.sayi, tam.taksit, await bakiye(C)], [beklenen, [300, 300, 0].map(tl), tl(600)], "tam mahsup");
    // Sınır: 600 + 400 − 600 = 400 (yanlış kod 1.000 − 900 = 100 der).
    await satis(C, 400);
    await ret(C, 400.01, sinir("400,00"));
    await ac(C, 400);
  });

  // Bir faturayı bölüşen iki kart: faturaya bağlı tahsilat faturayı küçültünce önceki netleşme ikinci kartın payına kayar; hiçbir kartta Kalan satırların toplamından ayrılmaz.
  it("L29 bir faturayı bölüşen iki kartta faturaya bağlı tahsilat: Kalan = taksitlerin toplamı", async () => {
    const C = await cari("L29");
    await yeniBorc(C, 400);
    const satisId = (await satis(C, 800)).id;
    const kartlar = [await ac(C, 530, ILK)];
    await alis(C, 180);
    kartlar.push(await ac(C, 90, "2027-01-05"));
    await p.kayit(C, "in", 190, ileri(), { invoiceId: satisId });
    let alisla = 0;
    for (const id of kartlar) {
      const { sayi, taksit } = await kart(id);
      assert.equal(sayi.at(-1), taksit.reduce((sum, value) => sum + value, 0), `kart ${id}: ${JSON.stringify({ sayi, taksit })}`);
      alisla += sayi[4];
    }
    assert.ok(alisla <= tl(180), `Alış ile Kapanan ${alisla} gerçek alışı aşmaz`);
  });

  it("L24, L25 kapatılmış kartı olan caride ret yolu söyler ve yol sonuç verir (Yeni Borç ve Mevcut Borç kartı)", async () => {
    const iki = [];
    s.gun(gun = "2026-12-07");
    for (const mevcutBorc of [false, true]) {
      const C = await cari(mevcutBorc ? "L25" : "L24");
      if (mevcutBorc) await p.fatura(C, gun, 1, acik, { fiyat: 900 });
      const id = await p.kart(C, gun, 900, 3, "2027-01-07", mevcutBorc);
      await p.karttan(C, 200, gun, id);
      await p.ok("Kartı Kapat", p.api.put(p.w(`plans/${id}`), { status: "closed", closeRemaining: 700 }));
      iki.push({ C, id });
    }
    s.gun(gun = "2026-12-09");
    for (const { C, id } of iki) {
      const oku = async () => {
        const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${C}`)));
        return [kurus(totals.balance), kurus(totals.overdueDebt)];
      };
      assert.match(await ret(C, 700, YOK), YOL);
      assert.deepEqual(await oku(), [700, 700].map(tl), "kapatılmış kartın kalanı gecikmiş");
      await p.ok("Yeniden Aç", p.api.put(p.w(`plans/${id}`), { status: "active" }));
      await p.ok("Otomatik Dağıt", p.api.post(p.w(`plans/${id}/distribute`), { count: 5, firstDue: "2027-02-01", everyMonths: 1 }));
      const sonuc = await kart(id);
      assert.deepEqual([sonuc.tahsil, sonuc.taksit, sonuc.sayi.at(-1), await oku()], [[180, 20, 0, 0, 0].map(tl), [0, 160, 180, 180, 180].map(tl), tl(700), [700, 0].map(tl)]);
    }
  });
});

describe("2.5.5 para-3 — devredilmiş dosyada aynı sayılar", { timeout: 600_000 }, () => {
  const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
  const taksitSil = (gun, no) => elle(gun, async (p, o) => {
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    await p.ok("taksiti sil", p.api.del(p.w(`plans/${o.k[0]}/items/${items[no - 1].id}`)));
  });
  const HUCRELER = {
    L1: { adim: [ikizAdimlari.kart("10.12", 3, 300, "01.02"), alacakYaz("11.12", 100)] },
    L3: { adim: [ikizAdimlari.kart("10.12", 3, 300, "01.02"), ikizAdimlari.alis("11.12", 100)] },
    L4: { adim: [ikizAdimlari.kart("10.12", 3, 300, "01.02"), alacakYaz("11.12", 100), tahsilat("12.12", 200), ikizAdimlari.alis("13.12", 50)] },
    L7: { adim: [fatura("10.12", 900), borcKarti("11.12", "11.12", 600, 3, "01.02"), tahsilat("12.12", 600), fatura("13.12", 600), borcKarti("14.12", "14.12", 600, 3, "01.02")] },
    // Faturasız (Borç Yaz) borçta aynı ailenin sayıları: devir kalemi fatura değil.
    L7B: { adim: [borcYaz("10.12", 900), borcKarti("11.12", "11.12", 600, 3, "01.02"), tahsilat("12.12", 600), borcYaz("13.12", 600), borcKarti("14.12", "14.12", 600, 3, "01.02")] },
    // Yeni yılda yazılan Alacak Yaz ve alış, geçen yılın kartını kapatır.
    // Kartın gününe sonradan yazılan Alacak Yaz (L27) ve Mahsup Et (L28) devirden sonra da kendi adıyla.
    L28: { adim: [fatura("10.12", 900), borcKarti("11.12", "11.12", 900, 3, "01.02"), ikizAdimlari.alis("12.12", 300), elle("13.12", (p, o) => p.mahsup(o.f[0].id, "invoice", o.f[1].id, 300, g("13.12")))] },
    L27: { adim: [fatura("10.12", 900), borcKarti("11.12", "11.12", 900, 3, "01.02"), alacakYaz("11.12", 100)] },
    // Bir taksiti silinmiş Mevcut Borç kartı: bölünmemiş 300 kartın dışında, carinin borcunda durur; devirden sonra "Tahsil Edilen" görünmez (önceden hiç para alınmamış kartta 300, Kalan 600).
    BOS: { adim: [fatura("01.12", 900), borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3)] },
    KARTTAN: { adim: [fatura("01.12", 900), borcKarti("02.12", "02.12", 900, 3, "01.02"), taksitSil("03.12", 3), karttan("05.12", 0, 350), tahsilat("07.01", 100)] },
    KENDI: { adim: [ikizAdimlari.kart("02.12", 3, 300, "01.02"), taksitSil("03.12", 3), karttan("05.12", 0, 350)] },
    // KARTTAN (S129 = A): karttan 350, ocakta kart seçmeden 100; üçüncü taksiti silinmiş kartta 300 bölünmemiş. Bütün borç kartındır: Tahsil Edilen 450, Kalan carinin bakiyesi 450.
    // Aralıkta Borçta Kalsın ile kapatılmış kart: ocakta yeniden anlaşma (ret cümlesi yolu söyler).
    KAPALI: { adim: [ikizAdimlari.kart("01.12", 3, 300, "01.02"), karttan("05.12", 0, 200), ikizAdimlari.kartiKapat("09.12", 0)] },
    YENI: { adim: [ikizAdimlari.kart("10.12", 3, 300, "01.02"), alacakYaz("08.01", 100), ikizAdimlari.alis("09.01", 50)] },
    // Geçen yılın kapanmamış Alacak Yaz'ı yeni yıla devreder ve yeni yılın kartını kapatır.
    DEVREDEN: { adim: [alacakYaz("10.12", 100), ikizAdimlari.alis("11.12", 50), ikizAdimlari.kart("08.01", 3, 300, "01.03")] },
  };
  const BEKLENEN = {
    L1: [[900, 0, 0, 100, 0, 800]], L3: [[900, 0, 0, 0, 100, 800]], L4: [[900, 200, 0, 100, 50, 550]], L7: [[600, 300, 0, 0, 0, 300], [600, 0, 0, 0, 0, 600]], L7B: [[600, 300, 0, 0, 0, 300], [600, 0, 0, 0, 0, 600]],
    BOS: [[900, 0, 0, 0, 0, 900]], KARTTAN: [[900, 450, 0, 0, 0, 450]], KENDI: [[900, 350, 0, 0, 0, 550]], KAPALI: [[900, 200, 0, 0, 0, 700]], L27: [[900, 0, 0, 100, 0, 800]], L28: [[900, 0, 0, 0, 300, 600]], YENI: [[900, 0, 0, 100, 50, 750]], DEVREDEN: [[900, 0, 0, 100, 50, 750]],
  };
  const r = {};
  before(async () => {
    const sonra = async ({ p, O }) => {
      const sayilar = {};
      for (const [no, o] of Object.entries(O)) {
        sayilar[no] = [];
        for (const id of o.k) {
          const { totals: t } = await p.ok("kart", p.api.get(p.w(`plans/${id}`)));
          sayilar[no].push([t.total, t.paid, t.returned, t.nettedNote, t.nettedBuy, t.remaining].map(Number));
        }
      }
      const yeni = await p.api.post(p.w("plans"), { name: "Fazla", registeredOn: SUBAT, total: "1", accountId: O.L7.C, mode: "auto", count: "1", firstDue: "2027-03-01", coversBalance: true });
      const anlasma = await p.api.post(p.w("plans"), { name: "Yeniden", registeredOn: SUBAT, total: "700", accountId: O.KAPALI.C, mode: "auto", count: "5", firstDue: "2027-03-01", coversBalance: true });
      return { sayilar, yeni: [yeni.status, yeni.error || yeni.data?.error || ""], anlasma: [anlasma.status, anlasma.error || anlasma.data?.error || ""] };
    };
    for (const devirli of [false, true]) r[devirli ? "devirli" : "ikiz"] = await kos({ devirli, hucreler: HUCRELER, raporlu: false, sonra });
  });
  for (const taraf of ["ikiz", "devirli"]) {
    it(`L19 ${taraf} dosyada göstergeler (${DEVIR_GUNU} devri)`, () => {
      for (const [no, beklenen] of Object.entries(BEKLENEN)) assert.deepEqual(r[taraf].ek.sayilar[no], beklenen, no);
      assert.equal(r[taraf].ek.yeni[0], 400);
      assert.match(r[taraf].ek.yeni[1], /^Bu carinin taksitlendirilecek borcu yok/);
    });
    it(`L30 ${taraf} dosyada geçen yıl kapatılmış kart: ret cümlesi çalışan yolu söyler`, () => {
      const [status, ileti] = r[taraf].ek.anlasma;
      assert.equal(status, 400);
      if (taraf === "ikiz") assert.match(ileti, / Kapattığınız “[^”]+” kartında 700,00 TL duruyor; yeniden taksitlendirmek için o kartı Yeniden Aç ile açıp Otomatik Dağıt ile bölün\.$/);
      else assert.match(ileti, / 2026 yılında kapattığınız “[^”]+” kartında 700,00 TL duruyor; o kart yeni yılda açılmaz\. Yeniden taksitlendirmek için yönetici Yıl Sonu Devri'nden Devri Yenile ile 2026 yılını açmalı, kartta Yeniden Aç ve Otomatik Dağıt yapıp Bitir'e basmalı\.$/);
    });
  }
});

describe("2.5.5 para-3 — ocak iadesinin küçülttüğü kart (S-KD3-3 = a)", { timeout: 600_000 }, () => {
  // L21: 2.5.4'te devirli dosyada 0, 50, 100; Gecikmiş 0 ve 50.
  const L21 = { adim: [ikizAdimlari.parcaliFatura("11.11", 250, "10.02"), fatura("20.11", 250, "20.12"), borcKarti("03.12", "03.12", 300, 3, "20.12"), faturaya("13.12", 0, 100), karttan("19.12", 0, 50), iade("11.01", 0, 200)] };
  const r = {};
  before(async () => {
    for (const devirli of [false, true]) r[devirli ? "devirli" : "ikiz"] = await kos({ devirli, hucreler: { L21 }, raporlu: false });
  });
  for (const taraf of ["ikiz", "devirli"]) {
    it(`L21 ${taraf} dosyada ocak iadesinin küçülttüğü kart`, () => {
      const oku = gun => {
        const { bakiye, gecikmis, kartlar } = r[taraf][gun].L21;
        return [bakiye, gecikmis, ...kartlar[0].satirlar.map(satir => Number(satir.split("→")[1]))];
      };
      assert.deepEqual([oku(OCAK), oku(SUBAT)], [[150, 50, 50, 50, 50].map(tl), [150, 100, 50, 50, 50].map(tl)]);
    });
  }
});
