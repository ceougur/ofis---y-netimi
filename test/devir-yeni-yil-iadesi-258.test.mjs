// 2.5.8 (S-258-42 = A, 4-p1.7) — yeni yılın iadesi yeni yılın belgesini azaltır: geçen yıl müşteriye fazla para ödenmiş (bağsız) carinin Ocak faturasından iade, devirli dosyada geçen yılın faturasına
// sayılıyordu. İkiz: aynı işler devredilmemiş dosyada (31.12 Dönem Kilidi). Bakiye iki kodda da aynıdır; her belgenin Kalan'ı ayrı okunur.
// "Nasıl bozulur?": iade faturadan · stoktan · alıştan · iade iptal edilir · eski fatura taksitli · iadeden sonra ödeme / çek · düzeltmesiz Devri Yenile.
// ESKİ KODDA KIRMIZI: 400 / 550 (doğrusu 350 / 600), alışta 300 / 600 yerine 350 / 600; stoktan iadede 400 / 600.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Bakiyeye bakan → belgeler ayrı; yalnız faturalı iadeyi ekleyen → STOK (müşteri) ve STOKALIS (tedarikçi); yalnız 'return' nedenini ekleyen → STOKALIS.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { alis, elle, g, iade, kos, odeme, parcaliFatura, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const parcaliAlis = (gun, tutar) => [g(gun), async (p, o) => { o.f.push(await p.fatura(o.C, g(gun), tutar / 10, { rest: "open" }, { kind: "purchase", fiyat: 10 })); }];
const stok = (gun, body) => elle(gun, async (p, o) => {
  o.u ||= (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Mal ${o.ad}`, unit: "Adet", minQty: "", unitPrice: "5", openingQty: "100", openingCash: false, openingDate: "2027-01-06" }))).id;
  await p.ok("stok hareketi", p.api.post(p.w(`stock/${o.u}/moves`), { unitPrice: "10", pay: "account", accountId: o.C, date: g(gun), note: "", force: true, ...body }));
});
const gecmis = [odeme("01.10", 100), parcaliFatura("01.11", 900, "01.12"), tahsilat("01.12", 600)];
const HUCRELER = {
  FATURA: { adim: [...gecmis, parcaliFatura("10.01", 600, "15.01"), iade("12.01", 1, 50)], bakiye: 950, acik: ["satış 350", "satış 600"] },
  TAKSIT: { adim: [odeme("01.10", 100), taksitliFatura("01.11", 900, 3, "01.12"), tahsilat("01.12", 600), parcaliFatura("10.01", 600, "15.01"), iade("12.01", 1, 50)], bakiye: 950, acik: ["satış 600"], kart: 350 },
  STOK: { adim: [...gecmis, stok("12.01", { kind: "in", qty: "5", reason: "return" }), odeme("13.01", 50), parcaliFatura("14.01", 600, "15.01")], bakiye: 1000, acik: ["satış 350", "satış 600"] },
  STOKALIS: { adim: [tahsilat("01.10", 100), parcaliAlis("01.11", 900), odeme("01.12", 600), parcaliAlis("10.01", 600), stok("12.01", { kind: "out", qty: "5", reason: "preturn" }), tahsilat("13.01", 50)], bakiye: -1000, acik: ["alış 350", "alış 600"] },
  ALIS: { adim: [tahsilat("01.11", 300), odeme("05.11", 300), parcaliAlis("10.01", 400), iade("12.01", 0, 100), elle("14.01", (p, o) => p.ok("çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, amount: "50", issueDate: "2027-01-14", dueDate: "2027-03-01", serialNo: "Y1", bank: "Ziraat" }))), alis("16.01", 600)], bakiye: -950 },
  IPTAL: { adim: [...gecmis, parcaliFatura("10.01", 600, "15.01"), iade("12.01", 1, 50), elle("13.01", (p, o) => p.iptal(o.i[0]))], bakiye: 1000, acik: ["satış 400", "satış 600"] },
};

describe("2.5.8 — yeni yılın iadesi geçen yılın belgesine sayılmaz (devirli = devredilmemiş)", () => {
  const sonuc = {};
  const oku = async (p, O) => {
    const out = {};
    for (const [no, o] of Object.entries(O)) {
      const { headers, rows } = await p.rapor("acik-faturalar", `account=${o.C}`);
      const [taraf, kalan, gun] = ["Taraf", "Kalan", "Fatura Tarihi"].map(ad => headers.indexOf(ad));
      out[no] = rows.map(row => [row[gun], `${/Satış\)/.test(row[taraf]) ? "satış" : "alış"} ${row[kalan].replace(/,00 TL$/, "")}`]);
    }
    return out;
  };
  before(async () => {
    for (const devirli of [false, true]) {
      sonuc[devirli ? "devirli" : "ikiz"] = await kos({ devirli, hucreler: HUCRELER, okumalar: ["2027-01-20", "2027-02-20"], sonra: async ({ p, O, side, company }) => {
        const r = { acik: await oku(p, O) };
        if (!devirli) return r;
        const son = await bitir(side.api, await yenileBaslat(side.api, company));
        assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 600));
        r.yenile = await oku(p, O);
        return r;
      } });
    }
  }, { timeout: 300_000 });
  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) bakiye ${h.bakiye}, belgelerin Kalan'ı${h.acik ? ` ${h.acik.join(" · ")}` : ""}`, () => {
      const [ikiz, devirli] = [sonuc.ikiz, sonuc.devirli];
      if (h.acik) for (const r of [ikiz, devirli]) assert.deepEqual(r.ek.acik[no].map(row => row[1]).sort(), h.acik);
      assert.deepEqual(devirli.ek.acik[no], ikiz.ek.acik[no], "Açık Faturalar");
      assert.deepEqual(devirli.ek.yenile[no], ikiz.ek.acik[no], "düzeltmesiz Devri Yenile'den sonra");
      for (const gun of ["2027-01-20", "2027-02-20"]) {
        assert.equal(devirli[gun][no].bakiye, h.bakiye * 100);
        if (h.kart) assert.deepEqual([devirli[gun][no].kartlar[0].kalan, ikiz[gun][no].kartlar[0].kalan], [h.kart * 100, h.kart * 100], "taksit kartı");
        for (const alan of ["bakiye", "gecikmis", "liste", "kartlar", "alacak-yaslandirma"]) assert.deepEqual(devirli[gun][no][alan], ikiz[gun][no][alan], `${gun} ${alan}`);
      }
    });
  }
});
