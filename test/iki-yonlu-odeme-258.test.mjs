// 2.5.8 S-258-122 = A (S-258-37 = A'nın ilk satırı) — hem mal satılan hem mal alınan caride ödenmiş fatura ya da taksit "gecikmiş" görünmez: müşterinin verdiği para ÖNCE kendi borcunu (bizim alacağımızı), bizim
// verdiğimiz para önce bizim borcumuzu kapatır; karşılıklı netleşme kalanlar arasındadır (S95 = A; netleşme en yenisinden geri alınır, S102 = A). S109 = C'nin kaporalı taksit örneği de bu kurala girer.
// Eski davranış: 01.09 satış 10.000 · 05.09 alış 12.000 · 10.09 satış 8.000; iki taraf da eski faturasını ödedi → ilk satış ödenmişken kartta "Gecikmiş 8.000", hatırlatmada 8.000.
// NASIL BOZULUR: iki satış + bir alış ve tersi · iadesiz / tek iade / iade iki yönde · kaporalı taksit · kısmi ödeme · ödeme borçtan önce (avans) · aynı gün satış + ödeme · Alacak Yaz · çek · Gider Ödemesi ·
//   ödeme silinir / tarihi değişir · kilitli dönem · yıl devri · ekranlardan biri (kart, liste, takvim, Vade Takip, hatırlatma) öbüründen ayrılır.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız satışı koruyan kod "iki alış, bir satış" hücresinde; en ESKİ netleşmeyi geri alan kod "üç belge" hücresinde; kuralı yalnız iadeli müşteriye uygulayan (B şıkkı)
//   "kaporalı taksit" hücresinde; fatura listesini düzeltip takvimi unutan kod takvim sütununda; netleşmeyi hiç kurmayan kod "kısmi ödeme" hücresinin Gecikmiş'inde düşer. Beklenen sayılar ELLE; rastgele
//   diziler bağımsız modelle: test/bagimsiz/cari/senaryolar/r*-iki-yonlu-*.json (npm run test:kahin-cari).
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { DEVIR_GUNU, OCAK, alis, cek, elle, fatura, faturaya, g, iade, kos, odeme, once, parcaliFatura, sorgu, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { hucreKurus } from "./fixtures/para-254-ortak.mjs";

const ortak = gun => elle(gun, (p, o) => p.ok("tür", p.api.put(p.w(`accounts/${o.C}`), { name: o.ad, type: "other" }))); // Gider Ödemesi müşteri türündeki caride işaretlenmez
const gider = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "out", tutar, g(gun), { expense: true, expenseCode: "rent" }));
const alacak = (gun, tutar, vade) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun), { dueDate: g(vade) }));
const parcaliAlis = (gun, tutar, vade) => elle(gun, async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { kind: "purchase", fiyat: 10, vade: g(vade) })); });
const isaretli = (gun, tur, tutar) => elle(gun, async (p, o) => { o.e = (await p.kayit(o.C, tur, tutar, g(gun))).entryId; });
const sil = gun => elle(gun, (p, o) => p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${o.e}?cashForce=1`))));
const tarihi = (gun, yeni) => elle(gun, (p, o) => p.ok("düzenle", p.api.put(p.w(`accounts/${o.C}/entries/${o.e}`), { date: g(yeni), cashForce: true, similarOk: true })));

// bekle (20.11.2026): acik: her faturanın Açık Faturalar'daki kalanı (sıra = kesiliş; taksitli satış orada değil, sondaki sayı kartının Kalan'ı) · bakiye · gecikmis = kartın Gecikmiş Borç'u = hatırlatma tutarı · acikKalem: "vade tutar" (bizim ödeyeceğimiz "−");
// Vade Takip'in Tüm Açık aralığı hepsini, takvim geçmiş olanları ve önümüzdeki yedi günü gösterir.
const ORNEK = [fatura("01.09", 10000, "01.10"), alis("05.09", 12000, "30.10"), fatura("10.09", 8000, "30.11")];
const H = {
  "iki satış, bir alış; iade yok": { adim: [...ORNEK, tahsilat("15.09", 10000), odeme("15.10", 12000)], acik: [0, 0, 8000], bakiye: 8000, gecikmis: 0, acikKalem: ["2026-11-30 8000"] },
  "iki alış, bir satış": { adim: [alis("01.09", 10000, "01.10"), fatura("05.09", 12000, "30.10"), alis("10.09", 8000, "30.11"), odeme("15.09", 10000), tahsilat("15.10", 12000)], acik: [0, 0, 8000], bakiye: -8000, gecikmis: 0, acikKalem: ["2026-11-30 -8000"] },
  // Üç belge, para yalnız bizden: 9.000 alışın 9.000'i ödendi; 5.000 + 4.000 satış açık, ikisinin de vadesi geçti.
  "üç belge: yalnız biz ödedik": { adim: [fatura("01.09", 5000, "01.10"), alis("05.09", 9000, "15.10"), fatura("10.09", 4000, "20.10"), odeme("25.10", 9000)], acik: [5000, 0, 4000], bakiye: 9000, gecikmis: 9000, acikKalem: ["2026-10-01 5000", "2026-10-20 4000"] },
  // Her iki taraf da eksik ödedi: satıştan 4.000, alıştan 7.000, ikinci satıştan 8.000 açık (fatura durumu). Kartta kalanlar netleşir: 7.000 alış, 4.000 + 3.000 satışı karşılar; 5.000 vadesi gelmemiş satış kalır.
  "kısmi ödeme: kalanlar netleşir": { adim: [...ORNEK, tahsilat("15.09", 6000), odeme("15.10", 5000)], acik: [4000, 7000, 8000], bakiye: 5000, gecikmis: 0, acikKalem: ["2026-11-30 5000"] },
  // S-258-133 = A: para, aynı gün gelse de önce kendi tarafının borcunu kapatır. İlk ödememiz ilk alışı kapatınca satış o gün ikinci alışla netleşir; ikinci ödeme o alışı da kapatır, vadesi gelmemiş satış açık kalır.
  "aynı gün iki ödememiz": { adim: [alis("10.09", 5000, "15.10"), alis("20.09", 5000, "20.10"), fatura("25.09", 5000, "20.01"), odeme("24.10", 5000), odeme("24.10", 5000)], acik: [0, 0, 5000], bakiye: 5000, gecikmis: 0, acikKalem: ["2027-01-20 5000"] },
  "aynı gün tahsilat ve çek": { adim: [fatura("10.09", 5000, "15.10"), fatura("20.09", 5000, "20.10"), alis("25.09", 5000, "20.01"), tahsilat("24.10", 5000), cek("24.10", 5000, "24.11")], acik: [0, 0, 5000], bakiye: -5000, gecikmis: 0, acikKalem: ["2027-01-20 -5000"] },
  // Peşin satış: 15.10 satışı ödenmemiş alışla (6.000) netleşir; aynı gün alınan 3.000 o satışın parasıdır, alış 6.000 açık kalır ve sonra kendi ödememizle kapanır.
  "peşin satış, eski alış borcu": { adim: [alis("13.09", 6000, "06.10"), fatura("15.10", 3000, "16.11"), tahsilat("15.10", 3000), fatura("30.10", 8000, "20.01"), odeme("04.11", 6000)], acik: [0, 0, 8000], bakiye: 8000, gecikmis: 0, acikKalem: ["2027-01-20 8000"] },
  "aynı gün satış, alış ve alışın ödemesi": { adim: [fatura("20.09", 5000, "04.12"), alis("20.09", 8000, "28.01"), odeme("20.09", 8000)], acik: [5000, 0], bakiye: 5000, gecikmis: 0, acikKalem: ["2026-12-04 5000"] },
  // Ödeme alıştan önce (avans): alış gelince avansımız onu kapatır, satış açık kalır ve gecikmiştir.
  "ödememiz alıştan önce": { adim: [fatura("01.09", 6000, "01.10"), odeme("05.09", 6000), alis("10.09", 6000, "10.10")], acik: [6000, 0], bakiye: 6000, gecikmis: 6000, acikKalem: ["2026-10-01 6000"] },
  "müşteri iade etti": { adim: [parcaliFatura("16.09", 10000, "30.09"), alis("28.09", 12000, "28.10"), tahsilat("03.10", 10000), odeme("04.10", 12000), iade("11.11", 0, 6000)], acik: [0, 0], bakiye: -6000, gecikmis: 0, acikKalem: [] },
  // Malı iade edince ödediğimiz 10.000'in 6.000'i geri alınacak paradır: vadesi ödediğimiz gün (S98 = A).
  "biz iade ettik": { adim: [parcaliAlis("16.09", 10000, "30.09"), fatura("28.09", 12000, "28.10"), odeme("03.10", 10000), tahsilat("04.10", 12000), iade("11.11", 0, 6000)], acik: [0, 0], bakiye: 6000, gecikmis: 6000, acikKalem: ["2026-10-03 6000"] },
  // 10.000 satış, 10.000 alışla netleşmişti; 4.000'lik mal geri gelince satışın 6.000'i kalır, alışın 4.000'i bizim borcumuzdur (kendi vadesiyle; iadenin artanı boşta durmaz).
  "netleşmiş satıştan mal geri geldi": { adim: [parcaliFatura("01.09", 10000, "30.09"), alis("05.09", 10000, "10.10"), iade("20.10", 0, 4000)], acik: [6000, 10000], bakiye: -4000, gecikmis: 0, acikKalem: ["2026-10-10 -4000"] },
  // Parası faturasına bağlanmış satıştan mal geri gelince iadenin 4.000'i boştadır: önce müşterinin öbür satışını (o da alışla netleşmişti) kapatır, açılan alış bizim borcumuzdur.
  "ödenmiş satıştan mal geri geldi": { adim: [parcaliFatura("01.09", 10000, "30.09"), faturaya("10.09", 0, 10000), alis("15.09", 8000, "15.10"), fatura("20.09", 8000, "20.10"), iade("25.10", 0, 4000)], acik: [0, 8000, 4000], bakiye: -4000, gecikmis: 0, acikKalem: ["2026-10-15 -4000"] },
  "iki yönde iade": { adim: [parcaliFatura("16.09", 10000, "30.09"), parcaliAlis("28.09", 12000, "28.10"), tahsilat("03.10", 10000), odeme("04.10", 12000), iade("11.11", 0, 6000), iade("12.11", 1, 3000)], acik: [0, 0], bakiye: -3000, gecikmis: 0, acikKalem: [] },
  // 10.10'da müşterinin 3.000'i kendi satışını kapatır, kalan 2.000 ilk alışla netleşir. Ödememiz ilk alışı kapatınca o 2.000 yeniden açılır, ikinci alışla netleşir.
  "aynı gün netleşme ve aynı gün para": { adim: [alis("01.10", 5000, "05.10"), alis("07.10", 3000, "08.10"), fatura("10.10", 5000, "10.10"), tahsilat("10.10", 3000), odeme("20.10", 5000)], acik: [0, 3000, 2000], bakiye: -1000, gecikmis: 0, acikKalem: ["2026-10-08 -1000"] },
  // S109'un örneği: 3.000 kapora ilk taksiti kapatır; 6.000 ödememiz alışı. Açık: 10.12 ve 10.01 taksitleri.
  "kaporalı taksit": { adim: [alis("01.09", 6000, "01.09"), tahsilat("05.09", 3000), taksitliFatura("10.09", 9000, 3, "10.11"), odeme("20.10", 6000)], acik: [0, 0, 6000], bakiye: 6000, gecikmis: 0, acikKalem: ["2026-12-10 3000", "2027-01-10 3000"] },
  "çekle ödenmiş": { adim: [...ORNEK, cek("15.09", 10000, "20.12"), cek("15.10", 12000, "20.12", { direction: "out" })], acik: [0, 0, 8000], bakiye: 8000, gecikmis: 0, acikKalem: ["2026-11-30 8000"] },
  // Alacak Yaz ödeme değildir, karşı borçtur: 12.000 alacak fişi, ödememizle kapanır; satışın parası satışındır.
  "alış yerine Alacak Yaz": { adim: [fatura("01.09", 10000, "01.10"), alacak("05.09", 12000, "30.10"), fatura("10.09", 8000, "30.11"), tahsilat("15.09", 10000), odeme("15.10", 12000)], acik: [0, 8000], bakiye: 8000, gecikmis: 0, acikKalem: ["2026-11-30 8000"] },
  // Gider Ödemesi önce açık borcu kapatır (S-PG-3 = A): satışları müşterinin kendi 16.000'i kapatır, 11.000'in 10.000'i alışa, 1.000'i gidere. Kalan 3.000 onun parasıdır.
  "Gider Ödemesi, aynı gün satış": { adim: [ortak("02.09"), alis("03.09", 10000, "03.09"), tahsilat("05.09", 16000), fatura("11.09", 7000, "11.09"), gider("26.09", 11000), fatura("26.09", 6000, "26.09")], acik: [0, 0, 0], bakiye: -3000, gecikmis: 0, acikKalem: [], gider: 1000 },
  // Ödememiz silinince alış açılır ve kalan satışla netleşir: 12.000 alışın 8.000'i ikinci satışı karşılar, 4.000 borcumuz kalır (vadesi 30.10).
  "ödememiz silindi": { adim: [...ORNEK, tahsilat("15.09", 10000), isaretli("15.10", "out", 12000), sil("16.10")], acik: [0, 12000, 8000], bakiye: -4000, gecikmis: 0, acikKalem: ["2026-10-30 -4000"] },
  "ödememizin tarihi öne alındı": { adim: [...ORNEK, tahsilat("15.09", 10000), isaretli("15.10", "out", 12000), tarihi("16.10", "12.09")], acik: [0, 0, 8000], bakiye: 8000, gecikmis: 0, acikKalem: ["2026-11-30 8000"] },
};

// Yeni yılda gelen mal iadesi (27.02.2027'de okunur): biz alış iadesiyle 3.000 fazla ödemiş durumdayız, müşteriye iadeden 6.000 borcumuz doğar. İkisi birbirini 3.000 kapatır, kalan 3.000 yeni satıştan
// düşer: 6.000'in vadesi 17 Nisan'dır, gecikmiş borç yoktur. İade eşleşmeyi kaçırınca fazla ödememiz "gecikmiş 3.000" görünüyordu. fatura: kilitli dönemde iade artanı yeni satışa iner (liste 3.000), net aynı.
const stokIade = (gun, tutar) => elle(gun, async (p, o) => {
  o.urun ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: g(gun) }))).id;
  await p.ok("stoktan iade", p.api.post(p.w(`stock/${o.urun}/moves`), { kind: "in", reason: "return", qty: String(tutar / 10), unitPrice: "10", pay: "account", accountId: o.C, date: g(gun) }));
});
const FAZLA = [parcaliFatura("04.09", 12000, "01.10"), tahsilat("09.09", 12000), parcaliAlis("31.10", 8000, "15.11"), odeme("10.11", 8000), iade("20.11", 1, 3000)];
const kart = (gun, toplam, taksitler) => elle(gun, async (p, o) => {
  const { id } = await p.ok("kart", p.api.post(p.w("plans"), { name: "Elle", registeredOn: g(gun), total: String(toplam), accountId: o.C, mode: "manual", coversBalance: true }));
  for (const [vade, tutar] of taksitler) await p.ok("taksit", p.api.post(p.w(`plans/${id}/items`), { dueDate: g(vade), amount: String(tutar) }));
});
const NISAN = { bakiye: 6000, gecikmis: 0, takvim: [], vadeTakip: ["2027-04-17 6000"] };
const YENI_YIL = {
  "iade yeni satıştan önce": { adim: [...FAZLA, iade("20.01", 0, 6000), fatura("03.02", 9000, "17.04")], ...NISAN },
  "iade yeni satıştan sonra": { adim: [...FAZLA, fatura("03.02", 9000, "17.04"), iade("11.02", 0, 6000)], ...NISAN },
  "stoktan iade": { adim: [...FAZLA, stokIade("20.01", 6000), fatura("03.02", 9000, "17.04")], ...NISAN },
  // Alış 2.500, kartın 1.500'ü ve ikinci satışın 1.000'iyle netleşmişti. Ocakta ikinci satışa 2.000 alınır (1.000'i alışla kapanmış kısmın yerine geçer), iki taraf da mal iade eder:
  // ilk iş 1.500 − 500, ikinci satış 3.000 − 2.000, alış 2.500 − 1.000. Alışın 1.500'ü önce kartın 1.000'ini karşılar; ikinci satıştan 500 açıktır. Bağlı paranın açtığı netleşme sayılmayınca bu 500 görünmüyordu.
  "satış iadesi, faturaya tahsilat, alış iadesi": {
    adim: [parcaliFatura("02.09", 1500, "05.12"), kart("02.09", 1500, [["10.12", 1000], ["15.02", 500]]), parcaliFatura("03.09", 3000, "25.01"), parcaliAlis("20.09", 2500, "20.10"), iade("10.01", 0, 500), faturaya("11.01", 1, 2000), iade("12.01", 2, 1000)],
    bakiye: 500, gecikmis: 500, takvim: ["2027-01-25 500"], vadeTakip: ["2027-01-25 500"],
  },
};

/** Aynı carinin bütün ekranları: Açık Faturalar, kart (bakiye, Gecikmiş, hatırlatma), takvim ve Vade Takip. */
async function oku(p, o) {
  const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
  const kalan = new Map(rows.map(row => [row[headers.indexOf("Fatura No")], hucreKurus(row[headers.indexOf("Kalan")]) / 100]));
  const { totals } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)));
  const kisi = satirlar => satirlar.filter(x => [x.person, x.party].includes(o.ad) && !/^cheque/.test(x.source)).map(x => `${x.dueDate || x.date} ${(x.kind === "payable" || x.direction === "out" ? -1 : 1) * Number(x.amount)}`).sort();
  const kartlar = [];
  for (const id of o.k) kartlar.push((await p.taksitler(id)).kalan / 100);
  return {
    acik: [...o.f.map(f => kalan.get(f.no) || 0), ...kartlar], bakiye: totals.balance, gecikmis: totals.overdueDebt, hatirlatma: totals.reminderDebt,
    takvim: kisi((await p.ok("takvim", p.api.get(p.w("dues")))).items), vadeTakip: kisi((await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip?preset=open")))).rows),
  };
}

describe("2.5.8 S-258-122 = A — ödeme önce kendi tarafının borcunu kapatır", { timeout: 600_000 }, () => {
  for (const [kip, secenek] of [["açık dönem", { kilit: false }], ["31.12 kilitli", { kilit: true }], [`${DEVIR_GUNU} günü devredilmiş`, { devirli: true }]]) describe(kip, () => {
    const r = {};
    before(async () => {
      const hucreler = Object.fromEntries(Object.entries(H).map(([ad, h]) => [ad, { adim: [...h.adim.map(once), once(elle("20.11", async (p, o) => { r[ad] = { kasim: await oku(p, o) }; }))] }]));
      await kos({ devirli: false, ...secenek, hucreler, okumalar: [OCAK], raporlu: false, sonra: async ({ p, O, dosya }) => {
        for (const [ad, o] of Object.entries(O)) {
          r[ad].ocak = await oku(p, o);
          if (H[ad].gider) r[ad].gider = sorgu(dosya, "SELECT COALESCE(SUM(amount), 0) AS t FROM account_entries WHERE account_id = ? AND source = 'expense'", o.C)[0]?.t;
        }
      } });
    });
    for (const [ad, h] of Object.entries(H)) it(ad, () => {
      const { acik, bakiye, gecikmis, acikKalem } = h;
      const yediGun = son => acikKalem.filter(kalem => kalem.slice(0, 10) <= son);
      assert.deepEqual(r[ad].kasim, { acik, bakiye, gecikmis, hatirlatma: gecikmis, takvim: yediGun("2026-11-27"), vadeTakip: acikKalem }, "20.11.2026");
      const gecen = Math.max(0, yediGun("2027-01-19").reduce((t, kalem) => t + Number(kalem.slice(11)), 0)); // ocakta vadesi geçmiş alacak
      assert.deepEqual(r[ad].ocak, { acik, bakiye, gecikmis: gecen, hatirlatma: gecen, takvim: yediGun("2027-01-27"), vadeTakip: acikKalem }, "20.01.2027: yıl dönünce aynı");
      if (h.gider && !secenek.devirli) assert.equal(r[ad].gider, h.gider, "gidere giden kısım");
    });
  });
  for (const [kip, secenek] of [["açık dönem", { kilit: false }], ["31.12 kilitli", { kilit: true }], [`${DEVIR_GUNU} günü devredilmiş`, { devirli: true }]]) it(`yeni yılda gelen iade, fazla ödememizle eşleşir — ${kip}`, async () => {
    const r = {};
    const hucreler = Object.fromEntries(Object.entries(YENI_YIL).map(([ad, { adim }]) => [ad, { adim: [...adim, elle("27.02", async (p, o) => { r[ad] = await oku(p, o); })] }]));
    await kos({ devirli: false, ...secenek, hucreler, okumalar: [], raporlu: false });
    for (const [ad, h] of Object.entries(YENI_YIL)) assert.deepEqual([ad, r[ad].bakiye, r[ad].gecikmis, r[ad].hatirlatma, r[ad].takvim, r[ad].vadeTakip], [ad, h.bakiye, h.gecikmis, h.gecikmis, h.takvim, h.vadeTakip]);
  });
});
