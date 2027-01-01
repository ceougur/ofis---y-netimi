// 2.5.8 (15/1; S-258-31 = A) — devredilmiş dosya: yeni yılın silinen faturası, araya Devri Yenile girse de hiç silinmemiş gibi döner; oturumda Silinenler'den geri yükleme yoktur.
// İKİZ: aynı iki müşteri; birinde yeni yılın faturası silinip geri yüklenir, öbüründe hiç silinmez. Cari, gecikmiş borç, kart, açık faturalar ve stok aynı olmalı.
// ESKİ KODDA (4f43716fd) KIRMIZI: fatura "İptal Edildi" döner (borç ve stok eksik). HANGİ YANLIŞ KOD GEÇERDİ (ders 59)? Yalnız bakiyeye bakan: kart ve açık faturalar da okunur; Aralık faturası da açık, kartı da duruyor.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { elle, kos, parcaliFatura, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler } from "./fixtures/para-254-ortak.mjs";

const mal = elle("01.12", async (p, o) => {
  o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: `Masa ${o.C}`, unit: "Adet", minQty: "", unitPrice: "60", openingQty: "20", openingCash: false, openingDate: "2026-11-01" }))).id;
});
const KURULUS = { adim: [mal, taksitliFatura("01.12", 900, 3, "10.01"), parcaliFatura("02.12", 1000, "20.03")] };
const HUCRELER = { "ACIK-A": KURULUS, "ACIK-B": KURULUS, "TAKSIT-A": KURULUS, "TAKSIT-B": KURULUS, "ALIS-A": KURULUS, "ALIS-B": KURULUS };
const ODEME = { ACIK: { cash: [], cheques: [], endorse: [], rest: "open" }, TAKSIT: { cash: [{ amount: 100, method: "cash" }], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-01-15", everyMonths: 1 } } };
const bak = async (p, o) => {
  const { bakiye, gecikmis, kart } = await p.oku(o.C);
  const kartlar = (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).plans.map(k => [k.totals.total, k.totals.paid, k.totals.remaining, k.status].join("/")).sort();
  return { bakiye, gecikmis, kart, kartlar, acik: (await p.acikFaturalar(o.C)).satirlar.map(row => row.kalan), stok: (await p.ok("stok", p.api.get(p.w(`stock/${o.u}`)))).qty };
};

describe("15/1 — yeni yılda silinen fatura, devredilmiş dosya ve Devri Yenile", () => {
  const sonuc = {};
  before(async () => {
    await kos({ devirli: true, hucreler: HUCRELER, okumalar: ["2027-01-20"], raporlu: false, sonra: async ({ p, O, side, company }) => {
      const cop = at("/api/admin/trash", company);
      const belge = {};
      for (const [no, o] of Object.entries(O)) {
        const tur = no.split("-")[0];
        const alis = tur === "ALIS";
        const { id } = await p.ok("yeni yılın faturası", p.api.post(p.w("invoices"), {
          kind: alis ? "purchase" : "sale", accountId: o.C, issueDate: "2027-01-12", ...(alis ? { number: `YA-${no}` } : {}), payment: ODEME[tur] || ODEME.ACIK, force: true, cashForce: true, similarOk: true,
          lines: [{ itemId: o.u, name: "", qty: 4, unitPrice: 150, discountRate: 0, vatRate: 20 }],
        }));
        belge[no] = id;
      }
      const silVe = async no => {
        await p.ok("sil", p.api.del(p.w(`invoices/${belge[no]}?force=1&cashForce=1`)));
        return (await p.ok("Silinenler", p.api.get(cop))).find(item => item.ref === belge[no]).id;
      };
      const geri = id => p.ok("geri yükle", p.api.post(at("/api/admin/trash/restore", company), { id, stockForce: true, cashForce: true }));
      const A = Object.keys(O).filter(no => no.endsWith("-A"));
      const oku = async ad => { for (const [no, o] of Object.entries(O)) (sonuc[ad] ||= {})[no] = await bak(p, o); };
      await oku("önce");
      // 1) Yeni yılda sil → geri yükle.
      for (const no of A) await geri(await silVe(no));
      await oku("geri");
      // 2) Sil → Devri Yenile (2026'ya iki müşteride de aynı tahsilat) → geri yükle.
      const silinen = [];
      for (const no of A) silinen.push(await silVe(no));
      const job = await yenileBaslat(side.api, company);
      const adres = url => `${at(url, company)}&hofArchive=2026&yenile=${job.id}`;
      const q = islemler(side.api, company, adres);
      const kilit = gun => q.ok(`kilit ${gun}`, side.api.put(adres("/api/admin/period-lock"), { lockedUntil: gun, force: true }));
      await kilit("2026-11-30");
      sonuc.oturum = [];
      for (const [yol, govde] of [["restore", { id: silinen[0] }], ["restore-batch", { id: "batch:yok" }]]) {
        const res = await side.api.post(adres(`/api/admin/trash/${yol}`), govde);
        sonuc.oturum.push([res.status, /oturumunda Silinenler'den geri yükleme yapılmaz/.test(res.error)]);
      }
      for (const o of Object.values(O)) await q.ok("Aralık tahsilatı", side.api.post(q.w(`accounts/${o.C}/entries`), { kind: "in", amount: "130", date: "2026-12-20", method: "cash", similarOk: true }));
      await kilit("2026-12-31");
      const son = await bitir(side.api, job);
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 700));
      for (const id of silinen) await geri(id);
      await oku("yenileme");
      sonuc.durum = [];
      for (const no of A) sonuc.durum.push((await p.ok("fatura", p.api.get(p.w(`invoices/${belge[no]}`)))).status);
      await p.mutabakat("yeni yıl");
      return {};
    } });
  }, { timeout: 600_000 });

  it("geri yüklenen fatura ikiziyle aynı: yenilemeden önce ve sonra", () => {
    for (const ad of ["önce", "geri", "yenileme"]) for (const tur of ["ACIK", "TAKSIT", "ALIS"]) assert.deepEqual(sonuc[ad][`${tur}-A`], sonuc[ad][`${tur}-B`], `${ad} ${tur}`);
    assert.deepEqual(sonuc.geri, sonuc["önce"], "silip geri yüklemek hiçbir sayıyı değiştirmedi");
    assert.notDeepEqual(sonuc.yenileme["ACIK-B"].bakiye, sonuc.geri["ACIK-B"].bakiye, "ön koşul: yenileme tahsilatı getirdi");
    assert.deepEqual(sonuc.durum, ["issued", "issued", "issued"]);
  });
  it("Devri Yenile oturumunda Silinenler'den geri yükleme nedeniyle reddedilir; toplu geri yükleme de", () => {
    assert.deepEqual(sonuc.oturum, [[403, true], [403, true]]);
  });
});
