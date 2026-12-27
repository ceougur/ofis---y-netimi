// 2.5.7 P1 §2.2 — S-256-1 = A (KULLANICI 26.12.2026): aynı kişiye satış ve alış açıkken yıl devredilince Açık Faturalar ikisini AYRI gösterir; Mahsup Et ve bağsız tahsilat devredilmemiş dosyadaki gibi
// çalışır. Bakiye ve Gecikmiş net kalır (S-K4B2-4 = A). Beklenen sayılar elle yazıldı; ikiz (devredilmemiş dosya) ayrıca karşılaştırılır.
// ESKİ KODDA KIRMIZI: A "2.500 satış, alış yok"; B "liste boş"; D "Mahsup tutarı karşı belgenin kalanını (2.500,00 TL) aşamaz"; E "liste boş"; F "alış 300" (eski avans 100'lük ödemeyi alış faturasına bırakıyordu).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız tutarı büyüten (alış satırı yok) → A; Gecikmiş'i brüt yapan → A (4.000); yalnız devrin "+" işaretine bakan → son sınama (2.5.5 / 2.5.6 kaydı).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { OCAK, alis, elle, fatura, kos, odeme, tahsilat } from "./fixtures/ikiz-255-ortak.mjs";

const satis = fatura("05.12", 4000, "20.12");
const alisi = alis("10.12", 1500, "31.03");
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
};
const sonra = async ({ p, O }) => {
  const acik = {};
  for (const [no, o] of Object.entries(O)) {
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
