// 2.5.7 P1 §2.2 — S-256-1 = A (KULLANICI 26.12.2026): aynı kişiye satış ve alış açıkken yıl devredilince Açık Faturalar ikisini AYRI gösterir; Mahsup Et ve bağsız tahsilat devredilmemiş dosyadaki gibi
// çalışır. Bakiye ve Gecikmiş net kalır (S-K4B2-4 = A). Beklenen sayılar elle yazıldı; ikiz (devredilmemiş dosya) ayrıca karşılaştırılır.
// ESKİ KODDA KIRMIZI: A "2.500 satış, alış yok"; B "liste boş"; D "Mahsup tutarı karşı belgenin kalanını (2.500,00 TL) aşamaz"; E "liste boş"; F "alış 300" (eski avans 100'lük ödemeyi alış faturasına bırakıyordu).
// G–L (P1 düzeltmesi): devirde artan parası olan cariye yeni yılda fatura, Borç Yaz ve çek de geçmişi okutur. İLK HÂLİNDE KIRMIZI: G "satış 250, alış 200"; H "satış 200, alış 250"; J, K, L yalnız 08.10'un 50'si ödenecek görünür.
// M, N (ikinci düzeltme): Yeni Borç kartı da okutur. ÖNCEKİ HÂLİNDE KIRMIZI: M "alış 200"; N yalnız 08.10'un 50'si.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız tutarı büyüten (alış satırı yok) → A; Gecikmiş'i brüt yapan → A (4.000); yalnız devrin "+" işaretine bakan → son sınama (2.5.5 / 2.5.6 kaydı).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { OCAK, alis, borcYaz, elle, fatura, g, kart, kos, odeme, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const satis = fatura("05.12", 4000, "20.12");
const alisi = alis("10.12", 1500, "31.03");
/** 50'lik kalemlerle 200'lük belgenin iki kalemi (100) iade edilir. */
const parcali = (gun, kind, vade) => elle(gun, async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), 4, { rest: "open" }, { kind, fiyat: 50, vade: g(vade) })); });
const iade = gun => elle(gun, (p, o) => p.iade(o.C, o.f[0], g(gun), 2));
const alacakYaz = (gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, "credit", tutar, g(gun)));
const verilenCek = (gun, tutar) => elle(gun, (p, o) => p.ok("verilen çek", p.api.post(p.w("cheques"), { direction: "out", instrument: "cheque", accountId: o.C, amount: String(tutar), issueDate: g(gun), dueDate: "2027-06-15", serialNo: "V1", bank: "Örnek Banka", similarOk: true })));
const artan = [fatura("02.10", 450, "20.12"), tahsilat("02.10", 600), alacakYaz("03.10", 50), alacakYaz("05.10", 50), alacakYaz("08.10", 50)];
const UC_ELLI = ["2026-10-03 50", "2026-10-05 50", "2026-10-08 50"];
const HUCRELER = {
  A: { ad: "4.000 satış ve 1.500 alış açık", adim: [satis, alisi], acik: ["Alacak (Satış) 4.000,00 TL", "Borç (Alış) 1.500,00 TL"], bakiye: 2500, gecikmis: 2500 },
  B: { ad: "Ocak'ta 2.500 bağsız tahsilat", adim: [satis, alisi, tahsilat("10.01", 2500)], acik: ["Alacak (Satış) 1.500,00 TL", "Borç (Alış) 1.500,00 TL"], bakiye: 0, gecikmis: 0 },
  C: { ad: "Ocak'ta 4.000 bağsız tahsilat", adim: [satis, alisi, tahsilat("10.01", 4000)], acik: ["Borç (Alış) 1.500,00 TL"], bakiye: -1500, gecikmis: 0 },
  D: {
    ad: "Ocak'ta 3.000'lik alış satışa Mahsup Et",
    adim: [satis, alisi, alis("08.01", 3000, "30.04"), elle("10.01", async (p, o) => {
      const [hedef] = await p.secici(o.C);
      o.red = await p.mahsup(o.f[2].id, String(hedef.id).startsWith("devir-") ? "entry" : "invoice", hedef.id, 3000, "2027-01-10").then(() => "", error => error.message);
    })],
    acik: ["Alacak (Satış) 1.000,00 TL", "Borç (Alış) 1.500,00 TL"], bakiye: -500, gecikmis: 0,
  },
  E: { ad: "satış ve alış eşit: ikisi de listede", adim: [fatura("05.12", 400, "20.12"), alis("10.12", 400, "31.03")], acik: ["Alacak (Satış) 400,00 TL", "Borç (Alış) 400,00 TL"], bakiye: 0, gecikmis: 0 },
  F: { ad: "300 avans, 400 alış; Ocak'ta 100 ödeme önce avansı kapatır", adim: [tahsilat("10.11", 300), alis("01.12", 400, "20.12"), odeme("10.01", 100)], acik: ["Borç (Alış) 400,00 TL"], bakiye: -600, gecikmis: 0 },
  // 250'lik tahsilat yeni satışı kapatır; 200'lük alışın yarısı iade edildi.
  G: { ad: "200 alış, 250 tahsilat, 100 iade; Ocak'ta 400 satış", adim: [parcali("05.11", "purchase", "10.12"), tahsilat("20.11", 250), iade("10.12"), fatura("10.01", 400, "20.02")], acik: ["Alacak (Satış) 150,00 TL", "Borç (Alış) 100,00 TL"], bakiye: 50, gecikmis: 0 },
  H: { ad: "200 satış, 250 ödeme, 100 iade; Ocak'ta 400 alış", adim: [parcali("05.11", "sale", "10.12"), odeme("20.11", 250), iade("10.12"), alis("10.01", 400, "20.02")], acik: ["Alacak (Satış) 100,00 TL", "Borç (Alış) 150,00 TL"], bakiye: -50, gecikmis: 0 },
  // 600 tahsilatın artan 150'si yeni satışı (Borç Yaz'ı, verilen çeki) karşılar, Alacak Yaz'ların üçü de ödenecek kalır (Nakit Akışı).
  J: { ad: "450 satış, 600 tahsilat, 3 × 50 Alacak Yaz; Ocak'ta 100 satış", nakit: true, adim: [...artan, fatura("06.01", 100, "06.01")], acik: UC_ELLI, bakiye: -200, gecikmis: 0 },
  K: { ad: "aynı cari; Ocak'ta 100 Borç Yaz", nakit: true, adim: [...artan, borcYaz("06.01", 100, "06.01")], acik: UC_ELLI, bakiye: -200, gecikmis: 0 },
  L: { ad: "aynı cari; Ocak'ta 100'lük çek verilir", nakit: true, adim: [...artan, verilenCek("06.01", 100)], acik: UC_ELLI, bakiye: -200, gecikmis: 0 },
  M: { ad: "200 alış, 250 tahsilat, 100 iade; Ocak'ta 4 × 100'lük Yeni Borç kartı", adim: [parcali("05.11", "purchase", "10.12"), tahsilat("20.11", 250), iade("10.12"), kart("10.01", 4, 100, "20.02")], acik: ["Borç (Alış) 100,00 TL"], bakiye: 50, gecikmis: 0 },
  N: { ad: "J'deki cari; Ocak'ta 100'lük Yeni Borç kartı", nakit: true, adim: [...artan, kart("06.01", 1, 100, "06.01")], acik: UC_ELLI, bakiye: -200, gecikmis: 0 },
};
const sonra = async ({ p, O }) => {
  const acik = {};
  for (const [no, o] of Object.entries(O)) {
    if (HUCRELER[no].nakit) {
      acik[no] = (await p.ok("nakit akışı", p.api.get(p.w("overview/nakit-akisi")))).overdue.filter(row => row.ref?.id === o.C && row.direction === "out").map(row => `${row.date} ${row.amount}`).sort();
      continue;
    }
    const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
    const [taraf, kalan] = ["Taraf", "Kalan"].map(ad => headers.indexOf(ad));
    acik[no] = o.red ? [o.red] : rows.map(row => `${row[taraf]} ${row[kalan]}`).sort();
  }
  return acik;
};
/** 2.5.5 ve 2.5.6 netleşmiş cariyi "gerekirse okunur" ("-") diye yazardı: dosya o hâle getirilir (sayılar ve geçmiş aynı). */
const eskiIsaret = async ({ dosya }) => {
  const db = new DatabaseSync(dosya);
  const { changes } = db.prepare("UPDATE devir_history SET data = '-' || substr(data, 2) WHERE data LIKE '%\"n\":1%'").run();
  db.close();
  assert.ok(changes > 0, "netleşmesi yazılı cari");
};

describe("2.5.7 §2.2 — devirden sonra satış ve alış ayrı (S-256-1 = A)", () => {
  const r = {};
  before(async () => {
    const ortak = { hucreler: HUCRELER, okumalar: [OCAK], raporlu: false, sonra };
    r.ikiz = await kos({ devirli: false, ...ortak });
    r.devirli = await kos({ devirli: true, ...ortak });
    r["2.5.6 kaydı"] = await kos({ devirli: true, devirdenSonra: eskiIsaret, ...ortak });
  }, { timeout: 160_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}`, () => {
      for (const [ad, x] of Object.entries(r)) assert.deepEqual({ acik: x.ek[no], bakiye: x[OCAK][no].bakiye / 100, gecikmis: x[OCAK][no].gecikmis / 100 }, { acik: h.acik, bakiye: h.bakiye, gecikmis: h.gecikmis }, ad);
    });
  }
});
