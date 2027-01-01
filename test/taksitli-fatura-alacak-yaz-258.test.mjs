// 2.5.8 (ET-59; S-258-14 = A) — taksitli faturada Alacak Yaz (taksit indirimi dahil) kartın Kalan'ından düştüğü gibi faturanın gösterilen açığından da düşer: fatura açığı = kartın Kalan'ı, 0'da
// "Ödendi". Ödenen tutar ve Kapatanlar değişmez, pay ayrı alandır (noted). Kartı olmayan faturada Alacak Yaz ödeme sayılmaz (Mahsup Et). Devredilmiş = devredilmemiş. Beklenenler ELLE.
// DERS 59: kartın Kalan'ından düşen payı olduğu gibi çıkaran kod "eski borç" ve "vadeli fatura" hücrelerinde (fatura 1.000 açık kalır), alışı da düşen kod "alış" hücrelerinde, iki geçişin farkını
// sınırsız düşen kod "10 + 20 ve alış" hücresinde, vadeyi iki geçişin taksit taksit küçüğünden okuyan kod "alış 300" hücrelerinde (vadesi geçmiş 0), durumu faturanın kendi vadesinden okuyan kod "ilk taksit kadar" hücresinde düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, MAYIS, OCAK, alis, borcKarti, borcYaz, elle, fatura, g, iade, karttan, kos, odeme, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const alacak = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
/** Son Alacak Yaz satırı silinir (taksit indirimi hariç; devredilen satır silinmez). */
const alacakSil = gun => elle(gun, async (p, o) => {
  const { ledger } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const satir = ledger.filter(row => row.origin === "account" && row.kind === "credit" && String(row.note).startsWith("credit ")).at(-1);
  await p.ok("Alacak Yaz sil", p.api.del(p.w(`accounts/${o.C}/entries/${satir.id}`)));
});
const indirim = (gun, tutar, spread = "equal") => elle(gun, (p, o) => p.ok("indirim", p.api.post(p.w(`plans/${o.k[0]}/discount`), { amount: String(tutar), spread })));
const T = taksitliFatura("05.11", 12000, 6, "20.12");
const T3 = taksitliFatura("01.11", 900, 3, "10.12");
const [TAKSITTE, GECTI, ODENDI] = ["Taksitte", "Vadesi Geçti", "Ödendi"];
// gun: okuma günü (yoksa Mayıs) · bakiye · kart: kartların Kalan'ı · fatura: satış faturaları [açık, ödenen, Alacak Yaz ile kapanan, durum] · toplam: listenin [açık, vadesi geçmiş] tutarı · acik: "Açık" süzgecindeki belge
const H = {
  "indirim, kalan alınmadı": { adim: [T, karttan("08.12", 0, 2000), alacak("09.12", 1200)], bekle: { bakiye: 8800, kart: [8800], fatura: [[8800, 2000, 1200, GECTI]], toplam: [8800, 8800], acik: 1 } },
  "indirim, kalan alındı": { adim: [T, karttan("08.12", 0, 2000), alacak("09.12", 1200), karttan("10.04", 0, 8800)], bekle: { bakiye: 0, kart: [0], fatura: [[0, 10800, 1200, ODENDI]], toplam: [0, 0], acik: 0 } },
  "taksit indirimi, kalan alındı": { adim: [T, karttan("08.12", 0, 2000), indirim("09.12", 1200), karttan("10.04", 0, 8800)], bekle: { bakiye: 0, kart: [0], fatura: [[0, 10800, 1200, ODENDI]], toplam: [0, 0], acik: 0 } },
  "indirim yeni yılda": { adim: [T, karttan("08.12", 0, 2000), alacak("10.04", 1200), karttan("11.04", 0, 8800)], bekle: { bakiye: 0, kart: [0], fatura: [[0, 10800, 1200, ODENDI]], toplam: [0, 0], acik: 0 } },
  "yeni yılda yazılan indirim silindi": { adim: [T, karttan("08.12", 0, 2000), alacak("10.04", 1200), karttan("11.04", 0, 8800), alacakSil("12.04")], bekle: { bakiye: 1200, kart: [1200], fatura: [[1200, 10800, 0, TAKSITTE]], toplam: [1200, 0], acik: 1 } },
  "ilk taksit kadar indirim, Ocak": { gun: OCAK, adim: [T, alacak("09.12", 2000)], bekle: { bakiye: 10000, kart: [10000], fatura: [[10000, 0, 2000, TAKSITTE]], toplam: [10000, 0], acik: 1 } },
  "eski borç 1.000, önce Alacak Yaz sonra tahsilat": { adim: [borcYaz("01.11", 1000), T, alacak("09.12", 1200), tahsilat("10.12", 1000)], bekle: { bakiye: 10800, kart: [10800], fatura: [[10800, 0, 1200, GECTI]], toplam: [10800, 10800], acik: 1 } },
  "eski borç 1.000, hepsi alındı": { adim: [borcYaz("01.11", 1000), T, alacak("09.12", 1200), tahsilat("10.04", 11800)], bekle: { bakiye: 0, kart: [0], fatura: [[0, 10800, 1200, ODENDI]], toplam: [0, 0], acik: 0 } },
  "vadeli fatura ve Alacak Yaz": { adim: [fatura("01.11", 1000, "10.11"), T, alacak("09.12", 1200)], bekle: { bakiye: 11800, kart: [11800], fatura: [[1000, 0, 0, GECTI], [11800, 0, 200, GECTI]], toplam: [12800, 12800], acik: 2 } },
  "vadeli fatura, hepsi alındı": { adim: [fatura("01.11", 1000, "10.11"), T, alacak("09.12", 1200), tahsilat("10.04", 11800)], bekle: { bakiye: 0, kart: [0], fatura: [[0, 1000, 0, ODENDI], [0, 10800, 1200, ODENDI]], toplam: [0, 0], acik: 0 } },
  "alış 3.000 (Alacak Yaz yok)": { adim: [T, alis("08.12", 3000)], bekle: { bakiye: 9000, kart: [9000], fatura: [[12000, 0, 0, GECTI]], toplam: [15000, 15000], acik: 2 } },
  "alış 3.000 ve Alacak Yaz 1.200": { adim: [T, alis("08.12", 3000), alacak("09.12", 1200)], bekle: { bakiye: 7800, kart: [7800], fatura: [[10800, 0, 1200, GECTI]], toplam: [13800, 13800], acik: 2 } },
  "eski borç, alış, tahsilat, Alacak Yaz 10 + 20": { adim: [borcYaz("01.11", 1000), T, alis("08.12", 1000), tahsilat("09.12", 1000), alacak("10.12", 10), alacak("11.12", 20)], bekle: { bakiye: 10970, kart: [10970], fatura: [[11970, 0, 30, GECTI]], toplam: [12970, 12970], acik: 2 } },
  "iki taksitli fatura": { adim: [T, taksitliFatura("06.11", 6000, 3, "25.12"), alacak("09.12", 3000)], bekle: { bakiye: 15000, kart: [10000, 5000], fatura: [[10000, 0, 2000, GECTI], [5000, 0, 1000, GECTI]], toplam: [15000, 15000], acik: 2 } },
  "iade 1.000 ve Alacak Yaz, kalan alındı": { adim: [T, iade("08.12", 0, 1000), alacak("09.12", 1200), karttan("10.04", 0, 9800)], bekle: { bakiye: 0, kart: [0], fatura: [[0, 10800, 1200, ODENDI]], toplam: [0, 0], acik: 0 } },
  "Alacak Yaz parası müşteriye ödendi": { adim: [T, alacak("09.12", 1200), odeme("10.12", 1200)], bekle: { bakiye: 12000, kart: [12000], fatura: [[12000, 0, 0, GECTI]], toplam: [12000, 12000], acik: 1 } },
  "fazla tahsilat ve Alacak Yaz": { adim: [T, tahsilat("08.12", 11500), alacak("09.12", 1200)], bekle: { bakiye: -700, kart: [0], fatura: [[0, 11500, 500, ODENDI]], toplam: [0, 0], acik: 0 } },
  // Hem alıp hem satan müşteri: alış ilk taksiti kapatır, karttan alınan para sonrakilere geçer; faturanın açık 300'ü son taksittir, vadesi de geçmiştir.
  "alış 300, karttan 600": { adim: [T3, alis("05.11", 300), karttan("10.12", 0, 300), karttan("10.01", 0, 300)], bekle: { bakiye: 0, kart: [0], fatura: [[300, 600, 0, GECTI]], toplam: [600, 600], acik: 2 } },
  "alış 300, Alacak Yaz 100, karttan 500": { adim: [T3, alis("05.11", 300), alacak("06.11", 100), karttan("10.12", 0, 300), karttan("10.01", 0, 200)], bekle: { bakiye: 0, kart: [0], fatura: [[300, 500, 100, GECTI]], toplam: [600, 600], acik: 2 } },
  "ilk taksiti Alacak Yaz, ikincisini para kapattı, Ocak": { gun: OCAK, adim: [T3, alacak("06.11", 300), karttan("10.12", 0, 300)], bekle: { bakiye: 300, kart: [300], fatura: [[300, 300, 300, TAKSITTE]], toplam: [300, 0], acik: 1 } },
  "önce Alacak Yaz, sonra fatura": { adim: [alacak("01.11", 1200), T], bekle: { bakiye: 10800, kart: [10800], fatura: [[10800, 0, 1200, GECTI]], toplam: [10800, 10800], acik: 1 } },
};
// Faturayı içine alan Mevcut Borç kartı: açık kartın taksitlerindedir (faturada 0); yalnız devredilmemiş dosyada, devirde fatura arşivde kalır.
const M = [fatura("05.11", 1200, "10.12"), borcKarti("06.11", "06.11", 1200, 6, "20.12"), alacak("09.12", 200)];
const MB = {
  "Mevcut Borç kartındaki fatura ve Alacak Yaz 200": { adim: M, kartta: [1000], durum: TAKSITTE, noted: 200, acik: 1 },
  "Mevcut Borç kartındaki fatura, kalan 1.000 alındı": { adim: [...M, karttan("10.04", 0, 1000)], kartta: [], durum: ODENDI, noted: 200, acik: 0 },
};

const oku = async (p, o) => {
  const cari = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const liste = async (ek = "") => p.ok("Faturalar", p.api.get(p.w(`invoices?tab=all&limit=200&account=${o.C}${ek}`)));
  const [hepsi, acik] = [await liste(), await liste("&pay=open")];
  const kart = [];
  for (const id of o.k) kart.push((await p.ok("kart", p.api.get(p.w(`plans/${id}`)))).totals.remaining);
  const satis = hepsi.invoices.filter(row => row.kind === "sale").sort((a, b) => o.f.findIndex(f => f.id === a.id) - o.f.findIndex(f => f.id === b.id));
  const pencere = [];
  for (const row of satis) pencere.push(await p.ok("fatura", p.api.get(p.w(`invoices/${row.id}`))));
  const sayi = row => [row.open, row.paid, row.noted || 0, row.payStateLabel];
  return {
    bakiye: cari.totals.balance, kart, fatura: satis.map(sayi), pencere, pencereSayi: pencere.map(sayi),
    toplam: ["open", "overdue"].map(ad => hepsi.totals[ad] + (hepsi.carried?.[ad] || 0)), acik: acik.invoices.length + (acik.carried?.count || 0),
  };
};
const okuHepsi = async (p, O, secili = () => true) => {
  const out = {};
  for (const [ad, o] of Object.entries(O)) if (secili(ad)) out[ad] = await oku(p, o);
  return out;
};

describe("2.5.8 — taksitli faturada Alacak Yaz faturanın açığından da düşer (devirli = devirsiz)", { timeout: 400_000 }, () => {
  const r = {};
  before(async () => {
    for (const devirli of [false, true]) {
      const gun = {};
      // Ocak hücresi kendi gününde okunur; öbürleri son günde.
      const ocak = elle("20.01", async (p, o) => { gun[o.ad] = await oku(p, o); });
      const hucreler = Object.fromEntries(Object.entries(devirli ? H : { ...H, ...MB }).map(([ad, h]) => [ad, h.gun === OCAK ? { ...h, adim: [...h.adim, ocak] } : h]));
      const son = await kos({ devirli, hucreler, okumalar: [MAYIS], raporlu: false, sonra: ({ p, O }) => okuHepsi(p, O) });
      r[devirli] = Object.fromEntries(Object.keys(hucreler).map(ad => [ad, gun[`Cari ${ad}`] || son.ek[ad]]));
    }
  });
  for (const devirli of [false, true]) for (const [ad, { bekle }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const { bakiye, kart, toplam, acik, fatura: satirlar, pencereSayi, pencere } = r[devirli][ad];
    assert.deepEqual({ bakiye, kart, toplam, acik }, { bakiye: bekle.bakiye, kart: bekle.kart, toplam: bekle.toplam, acik: bekle.acik }, "bakiye, kartların Kalan'ı, Faturalar toplamı [açık, vadesi geçmiş], Açık süzgeci");
    if (devirli) return; // belge arşivdedir; açığı listenin devreden toplamında
    assert.deepEqual(satirlar, bekle.fatura, "Faturalar satırı [açık, ödenen, Alacak Yaz ile kapanan, durum]");
    assert.deepEqual(pencereSayi, bekle.fatura, "fatura penceresi");
    for (const doc of pencere) {
      const kapatan = doc.closers.reduce((sum, row) => sum + Math.round(row.amount * 100), 0) / 100;
      assert.equal(Math.round((kapatan + (doc.noted || 0) + doc.open) * 100) / 100, doc.tryPayable, "Kapatanlar + Alacak Yaz ile kapanan + açık = fatura tutarı");
    }
  });
  for (const [ad, { kartta, durum, noted, acik }] of Object.entries(MB)) it(`${ad} — devredilmemiş`, () => {
    const { pencere: [doc], fatura: [[open, , alacakYaz, etiket]], acik: sayi } = r.false[ad];
    assert.deepEqual([open, alacakYaz, etiket, sayi, (doc.inPlans || []).map(row => row.amount)], [0, noted, durum, acik, kartta]);
  });
});

// Rastgele: alışsız caride her adımdan sonra faturanın açığı kartının Kalan'ıdır; devredilmiş dosyada toplam aynı.
const zar = tohum => () => { tohum = (tohum * 1103515245 + 12345) % 2147483648; return tohum / 2147483648; };
const dizi = tohum => {
  const z = zar(tohum), sec = list => list[Math.floor(z() * list.length)], tutar = (a, b) => 10 * Math.round((a + z() * (b - a)) / 10);
  const adim = [...(z() < 0.5 ? [borcYaz("01.11", tutar(100, 1500))] : []), T, ...(z() < 0.4 ? [taksitliFatura("06.11", 6000, 3, "25.12")] : [])];
  let alacakli = 0;
  for (const gun of ["08.12", "09.12", "10.12", "11.12", "08.01", "09.01", "10.02", "11.03", "10.04"]) {
    const ne = sec(["tahsilat", "karttan", "alacak", "alacak", "indirim", "iade", "sil", "bos"]);
    if (ne === "tahsilat") adim.push(tahsilat(gun, tutar(100, 1500)));
    if (ne === "karttan") adim.push(karttan(gun, 0, tutar(100, 1200)));
    if (ne === "alacak") { adim.push(alacak(gun, tutar(100, 900))); if (!gun.endsWith(".12")) alacakli += 1; }
    if (ne === "indirim") adim.push(indirim(gun, tutar(60, 600), sec(["equal", "last"])));
    if (ne === "iade" && gun.endsWith(".12")) adim.push(iade(gun, 0, 100 * Math.ceil(z() * 8)));
    if (ne === "sil" && alacakli) { adim.push(alacakSil(gun)); alacakli -= 1; }
  }
  return adim;
};
describe("2.5.8 — taksitli faturada Alacak Yaz, rastgele diziler", { timeout: 400_000 }, () => {
  const TOHUM = Array.from({ length: 16 }, (_, i) => 2580 + i);
  const r = {};
  before(async () => {
    const hucreler = Object.fromEntries(TOHUM.map(tohum => [`tohum ${tohum}`, { adim: dizi(tohum) }]));
    for (const devirli of [false, true]) r[devirli] = (await kos({ devirli, hucreler, okumalar: [MAYIS], raporlu: false, sonra: ({ p, O }) => okuHepsi(p, O) })).ek;
  });
  for (const tohum of TOHUM) it(`tohum ${tohum}`, () => {
    const [once, sonra] = [r.false[`tohum ${tohum}`], r.true[`tohum ${tohum}`]];
    assert.deepEqual(once.fatura.map(([open]) => open), once.kart, "fatura açığı = kartın Kalan'ı");
    for (const doc of once.pencere) assert.equal(Math.round((doc.paid + (doc.noted || 0) + doc.open) * 100) / 100, doc.tryPayable, "ödenen + Alacak Yaz ile kapanan + açık = fatura tutarı");
    assert.deepEqual([sonra.bakiye, sonra.kart, sonra.toplam, sonra.acik], [once.bakiye, once.kart, once.toplam, once.acik], "devredilmiş = devredilmemiş");
  });
});
