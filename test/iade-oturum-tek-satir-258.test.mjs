// 2.5.8 ET-58 ve ET-27 — Devri Yenile oturumunda iade (kullanıcı kararı S-258-13 = A).
//   ET-58  Düzeltilen yıl oturumda dosyanın kendisidir: faturası iade aramasında bir kez çıkar; arşiv kimliğiyle gelen istek de o faturaya bağlanır.
//   ET-27  Yeni yılda silinmiş iade, iptal edilmiş iade gibi çalışma kopyasında iptal sayılır: asıl Aralık faturası iptal edilebilir, Bitir biter.
// "Nasıl bozulur?": iki açık fatura · taksitli fatura · iadeden sonra asıl faturanın iptali · oturumda tutarı düşürülen / iptal edilen fatura · ikinci devrin oturumu (2026 arşivi hâlâ seçilir)
//   · iade silinir / silinip geri yüklenir (oturumdan önce ve sonra) · arka arkaya iki Devri Yenile.
// ESKİ KODDA KIRMIZI: arama aynı faturayı iki satır verir; arşiv kimliğiyle iade 200 / 1.000 (gecikmiş 200), kart toplamı 900, asıl faturanın iptali 200 (borç −300, stok 23); silinen iadede iptal 409.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız satırı gizleyen → `arsiv:` kimliğiyle doğrudan istek; bütün arşivleri gizleyen → ikinci devrin oturumu; silineni yalnız ilk yenilemede tanıyan → ikinci
//   Devri Yenile.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { devirYenileIletisi } from "../server/lib/devir/iletiler.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { devret, elle, iade, kos, once, parcaliFatura, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler } from "./fixtures/para-254-ortak.mjs";

const BOS = { cash: [], cheques: [], endorse: [], rest: "open" };
/** Devri Yenile oturumu: düzeltilen yılın işlemleri; Dönem Kilidi yılın son ayından önceye alınır. */
async function oturumAc(side, company, yil = "2026") {
  const job = await yenileBaslat(side.api, company);
  const adres = url => `${at(url, company)}&hofArchive=${yil}&yenile=${job.id}`;
  const q = islemler(side.api, company, adres);
  const kilit = gun => q.ok(`kilit ${gun}`, side.api.put(adres("/api/admin/period-lock"), { lockedUntil: gun, force: true }));
  await kilit(`${yil}-11-30`);
  return { q, bitir: async () => {
    await kilit(`${yil}-12-31`);
    const son = await bitir(side.api, job);
    assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 700));
  } };
}
const iadeListesi = async (q, C) => (await q.ok("iade araması", q.api.get(q.w(`invoices/returnable?side=sale&account=${C}&q=`)))).invoices.map(row => [row.id, row.group || "", row.lines.map(line => line.left).join(",")]);
const iadeEt = (q, o, originalId, qty, unitPrice) => q.api.post(q.w("invoices"), { kind: "sale_return", accountId: o.C, originalId, issueDate: "2026-12-20", lines: [{ originLineId: o.f.at(-1).line, ...(o.u ? { itemId: o.u } : {}), name: "Hizmet", unit: "Adet", qty, unitPrice, discountRate: 0, vatRate: 0 }], payment: BOS, force: true, cashForce: true });
const iptalEt = (q, id) => q.api.post(q.w(`invoices/${id}/cancel`), { reason: "vazgeçildi", force: true, cashForce: true, stockForce: true });
const masa = elle("01.12", async (p, o) => {
  o.u = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Masa", unit: "Adet", minQty: "", unitPrice: "60", openingQty: "20", openingCash: false, openingDate: "2026-11-01" }))).id;
  const { id } = await p.ok("fatura", p.api.post(p.w("invoices"), { kind: "sale", accountId: o.C, issueDate: "2026-12-01", lines: [{ itemId: o.u, name: "Masa", qty: 10, unit: "Adet", unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { ...BOS, dueDate: "2027-03-20" }, force: true, cashForce: true }));
  const okunan = await p.ok("fatura oku", p.api.get(p.w(`invoices/${id}`)));
  o.f.push({ id, line: okunan.lines[0].id, no: okunan.number });
});
/** Caride görünen: borç, gecikmiş, kart (toplam/ödenen/iade/kalan), açık faturaların kalanı, ürünün stoku. */
const bak = async (p, o) => {
  const { bakiye, gecikmis, kart } = await p.oku(o.C);
  const { satirlar } = await p.acikFaturalar(o.C);
  const stok = o.u ? (await p.ok("stok", p.api.get(p.w(`stock/${o.u}`)))).qty : null;
  return { borc: bakiye / 100, gecikmis: Number(gecikmis.split("/")[0]) / 100, kart: kart.split("/").map(n => (n === "yok" ? n : n / 100)).join("/"), acik: satirlar.map(row => row.kalan / 100), stok };
};

describe("ET-58 — düzeltilen yılın faturası iade aramasında bir kez, iade hep ona", () => {
  const HUCRELER = {
    IKI: { adim: [parcaliFatura("01.12", 500, "10.01"), parcaliFatura("02.12", 1000, "20.03")] },
    TAKSIT: { adim: [taksitliFatura("01.12", 900, 3, "10.01")] },
    STOK: { adim: [masa] },
    DUZELEN: { adim: [parcaliFatura("01.12", 1000, "20.03")] },
    IPTAL: { adim: [parcaliFatura("02.12", 1000, "20.03")] },
  };
  const sonuc = {};
  before(async () => {
    for (const yol of ["fatura", "arşiv kimliği"]) {
      sonuc[yol] = (await kos({ devirli: true, hucreler: HUCRELER, okumalar: ["2027-01-20"], raporlu: false, sonra: async ({ p, O, side, company }) => {
        const kimlik = o => (yol === "fatura" ? o.f.at(-1).id : `arsiv:2026:${o.f.at(-1).id}`);
        const r = { liste: {}, iade: {}, oturum: {}, yeniYil: {} };
        const { q, bitir: kapat } = await oturumAc(side, company);
        for (const [no, o] of Object.entries(O)) r.liste[no] = (await iadeListesi(q, o.C)).map(([id, grup, kalan]) => [o.f.findIndex(f => f.id === id), grup, kalan]);
        const f = O.DUZELEN.f[0];
        const { updatedAt } = await q.ok("fatura oku", side.api.get(q.w(`invoices/${f.id}`)));
        await q.ok("fatura düzenle", side.api.post(q.w(`invoices/${f.id}/edit`), { kind: "sale", accountId: O.DUZELEN.C, issueDate: "2026-12-01", updatedAt, lines: [{ name: "Hizmet", qty: 50, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { ...BOS, dueDate: "2027-03-20" }, force: true, cashForce: true }));
        await q.iptal(O.IPTAL.f[0].id);
        r.liste.sonra = [await iadeListesi(q, O.DUZELEN.C), await iadeListesi(q, O.IPTAL.C)].map(rows => rows.map(([, grup, kalan]) => [grup, kalan]));
        for (const [no, adet, fiyat] of [["IKI", 30, 10], ["TAKSIT", 30, 10], ["STOK", 3, 100], ["DUZELEN", 80, 10], ["IPTAL", 80, 10]]) r.iade[no] = (await iadeEt(q, O[no], kimlik(O[no]), adet, fiyat)).status;
        r.iptal = await iptalEt(q, O.STOK.f[0].id);
        for (const [no, o] of Object.entries(O)) r.oturum[no] = await bak(q, o);
        await q.mutabakat("oturum");
        await kapat();
        for (const [no, o] of Object.entries(O)) r.yeniYil[no] = await bak(p, o);
        await p.mutabakat("yeni yıl");
        return r;
      } })).ek;
    }
  }, { timeout: 600_000 });

  it("aramada her fatura bir kez, arşiv grubu yok; düzeltilen faturanın yeni miktarı, iptal edilen hiç", () => {
    for (const r of Object.values(sonuc)) {
      assert.deepEqual(r.liste.IKI, [[1, "", "100"], [0, "", "50"]]);
      for (const [no, adet] of [["TAKSIT", "90"], ["STOK", "10"], ["DUZELEN", "100"], ["IPTAL", "100"]]) assert.deepEqual(r.liste[no], [[0, "", adet]], no);
      assert.deepEqual(r.liste.sonra, [[["", "50"]], []]);
    }
  });
  for (const yol of ["fatura", "arşiv kimliği"]) {
    it(`iade kendi faturasını azaltır (${yol}); oturumda ve yeni yılda aynı`, () => {
      const r = sonuc[yol];
      assert.deepEqual(r.iade, { IKI: 200, TAKSIT: 200, STOK: 200, DUZELEN: 400, IPTAL: 400 }, "düşürülen tutarı aşan iade ve iptal edilmiş faturaya iade reddedilir");
      const beklenen = {
        IKI: { borc: 1200, gecikmis: 500, kart: "yok", acik: [500, 700], stok: null },
        TAKSIT: { borc: 600, gecikmis: 0, kart: "600/0/0/600", acik: [], stok: null },
        STOK: { borc: 700, gecikmis: 0, kart: "yok", acik: [700], stok: 13 },
        DUZELEN: { borc: 500, gecikmis: 0, kart: "yok", acik: [500], stok: null },
        IPTAL: { borc: 0, gecikmis: 0, kart: "yok", acik: [], stok: null },
      };
      assert.deepEqual(r.oturum, beklenen, "oturum");
      assert.deepEqual(r.yeniYil, beklenen, "Bitir'den sonra");
    });
    it(`iadesi olan asıl fatura iptal edilemez (${yol})`, () => {
      assert.equal(sonuc[yol].iptal.status, 409, JSON.stringify(sonuc[yol].iptal.data));
      assert.match(String(sonuc[yol].iptal.error || sonuc[yol].iptal.data?.error), /1 iade faturası var/);
    });
  }
});

describe("ET-58 — ikinci devrin oturumunda önceki yılın arşivi yerinde", () => {
  it("2027 düzeltilirken 2027 faturası bir kez, 2026 faturası kendi arşiv grubunda bir kez; iki iade de kendi faturasına", { timeout: 300_000 }, async () => {
    await kos({ devirli: true, hucreler: { Y: { adim: [parcaliFatura("01.12", 500, "10.01"), parcaliFatura("10.03", 1000, "20.03")] } }, okumalar: ["2027-05-12"], raporlu: false, sonra: async ({ O: { Y }, side, company, s }) => {
      s.gun("2028-01-05");
      await devret(side.api, company, "2027-12-31");
      const { q } = await oturumAc(side, company, "2027");
      const [eski, yeni] = Y.f;
      assert.deepEqual((await iadeListesi(q, Y.C)).map(([id, grup]) => [id, grup]), [[yeni.id, ""], [`arsiv:2026:${eski.id}`, "2026 (Devredilmiş Yıl)"]]);
      for (const [id, f] of [[`arsiv:2027:${yeni.id}`, yeni], [`arsiv:2026:${eski.id}`, eski]]) {
        await q.ok("iade", side.api.post(q.w("invoices"), { kind: "sale_return", accountId: Y.C, originalId: id, issueDate: "2027-12-20", lines: [{ originLineId: f.line, name: "Hizmet", qty: 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: BOS, force: true, cashForce: true }));
      }
      assert.deepEqual((await q.acikFaturalar(Y.C)).satirlar.map(row => [row.no, row.kalan / 100]), [[eski.no, 400], [yeni.no, 900]]);
    } });
  });
});

describe("ET-27 — yeni yılda silinen iade Devri Yenile'de iptal sayılır", () => {
  const iadesiz = [parcaliFatura("01.12", 500, "20.01"), once(iade("03.01", 0, 100))];
  const sil = elle("10.01", (p, o) => p.ok("iade silinir", p.api.del(p.w(`invoices/${o.i[0]}?force=1&cashForce=1&stockForce=1`))));
  // 2.5.8 (15/1, S-258-31 = A): silinen iade etkisiz "İptal Edildi" değil, hiç silinmemiş gibi döner → borç ve iptal reddi DURAN'daki gibi.
  const geriIste = async (p, o) => {
    const items = await p.ok("Silinenler", p.api.get(at("/api/admin/trash", p.company)));
    const kayit = items.find(item => item.ref === o.i[0]);
    assert.ok(kayit, JSON.stringify(items).slice(0, 400));
    return p.api.post(at("/api/admin/trash/restore", p.company), { id: kayit.id });
  };
  const geriYukle = (p, o) => p.ok("geri yükle", geriIste(p, o));
  const HUCRELER = {
    IPTAL: { adim: [...iadesiz, elle("10.01", (p, o) => p.iptal(o.i[0]))] },
    SIL: { adim: [...iadesiz, sil] },
    SILGERI: { adim: [...iadesiz, sil, elle("11.01", geriYukle)] },
    SONRAGERI: { adim: [...iadesiz, sil] },
    DURAN: { adim: iadesiz },
  };
  it("asıl fatura iptal edilir, Bitir biter, borç 0; geri yüklenen iade hiç silinmemiş gibidir; silinmişken devir yenilendiyse geri yüklenmez", { timeout: 300_000 }, async () => {
    await kos({ devirli: true, hucreler: HUCRELER, okumalar: ["2027-01-20"], raporlu: false, sonra: async ({ p, O, side, company }) => {
      const borclar = async q => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([no, o]) => [no, (await q.oku(o.C)).bakiye / 100])));
      const once5 = { IPTAL: 500, SIL: 500, SILGERI: 400, SONRAGERI: 500, DURAN: 400 };
      assert.deepEqual(await borclar(p), once5);
      // 1. oturum: yalnız iptal edilen iadenin faturası iptal edilir (öbürleri ikinci oturuma kalır).
      const ilk = await oturumAc(side, company);
      assert.deepEqual(await borclar(ilk.q), once5, "oturumdaki borç yeni yıldakiyle aynı");
      for (const no of ["IPTAL", "SIL"]) assert.equal((await iptalEt(ilk.q, O[no].f[0].id)).status, 200, no);
      assert.equal((await iptalEt(ilk.q, O.DURAN.f[0].id)).status, 409, "duran iadenin faturası iptal edilemez");
      await ilk.bitir();
      assert.deepEqual(await borclar(p), { ...once5, IPTAL: 0, SIL: 0 });
      // İade silinmişken devir yenilendi: iade 2026 dosyasında iptal sayıldı, geri gelirse iki yıl ayrışırdı → nedeniyle reddedilir.
      const red = async o => {
        const res = await geriIste(p, o);
        assert.equal(res.status, 409, JSON.stringify(res.data ?? res.error));
        assert.match(res.error, /iade silinmişken 2026 yılının devri yenilendi ve iade o yılın dosyasında iptal edildi\. .*iadeyi asıl faturadan yeniden girin/i);
      };
      await red(O.SONRAGERI);
      assert.deepEqual(await borclar(p), { ...once5, IPTAL: 0, SIL: 0 });
      const ikinci = await oturumAc(side, company);
      assert.equal((await iptalEt(ikinci.q, O.SILGERI.f[0].id)).status, 409, "geri yüklenen iadenin faturası iptal edilemez");
      assert.equal((await iptalEt(ikinci.q, O.SONRAGERI.f[0].id)).status, 200);
      await ikinci.bitir();
      await red(O.SIL);
      assert.deepEqual(await borclar(p), { IPTAL: 0, SIL: 0, SILGERI: 400, SONRAGERI: 0, DURAN: 400 });
      await p.mutabakat("son");
    } });
  });
  // Kopyada iptal reddedilirse oturum açılmaz; neden, kullanıcının yaptığı işi söyler: silinen iade için "iptal ettiğiniz" yazmaz.
  it("oturum açılmazsa neden, iadenin silindiğini ya da iptal edildiğini doğru söyler", () => {
    const ayrinti = { no: "IAD2027000000001", tarih: "2027-01-04", cari: "Ayşe Yılmaz", neden: "Dönem kilitli." };
    const metin = silinmis => { const { baslik, neOldu, neden } = devirYenileIletisi("iade-iptali", { ...ayrinti, silinmis }); return [baslik, neOldu, neden]; };
    assert.deepEqual(metin(1), ["Yeni Yılda Silinen İade", "Yeni yılda sildiğiniz IAD2027000000001 numaralı 04.01.2027 tarihli iade faturası (cari “Ayşe Yılmaz”) geçen yılın kopyasında iptal edilemedi, düzeltme oturumu açılmadı.", "Kopyada iptal edilmeden açılan oturum yeni yıldaki silme işlemiyle çelişirdi. Programın yanıtı: Dönem kilitli."]);
    assert.deepEqual(metin(0), ["Yeni Yılda İptal Edilen İade", "Yeni yılda iptal ettiğiniz IAD2027000000001 numaralı 04.01.2027 tarihli iade faturası (cari “Ayşe Yılmaz”) geçen yılın kopyasında iptal edilemedi, düzeltme oturumu açılmadı.", "Kopyada iptal edilmeden açılan oturum yeni yıldaki iptalle çelişirdi. Programın yanıtı: Dönem kilitli."]);
  });
});
