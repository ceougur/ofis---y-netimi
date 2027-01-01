// 2.5.8 (15/1; S-258-31 = A) — devredilmiş dosya: yeni yılın silinen faturası, araya Devri Yenile girse de hiç silinmemiş gibi döner; oturumda Silinenler'den geri yükleme yoktur.
// İKİZ: aynı iki müşteri; birinde yeni yılın faturası silinip geri yüklenir, öbüründe hiç silinmez. Cari, gecikmiş borç, kart, açık faturalar ve stok aynı olmalı.
// ESKİ KODDA (4f43716fd) KIRMIZI: fatura "İptal Edildi" döner (borç ve stok eksik). HANGİ YANLIŞ KOD GEÇERDİ (ders 59)? Yalnız bakiyeye bakan: kart ve açık faturalar da okunur; Aralık faturası da açık, kartı da duruyor.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { alis, elle, fatura, g, kos, parcaliFatura, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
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

// Yeni yılın faturası, geçen yılın belgesiyle (ya da Alacak / Borç Yaz satırıyla) mahsuplu. Silinip dönünce mahsup da döner: karşı belgenin yeri, yeni yıla devreden kalanıyla değil tam tutarıyla okunur
// (S-258-13, S-258-57 = A; mahsup kurulurken de böyle). İKİZDE fatura hiç silinmez. Karşı belge yıl sonunda başka borçla kapanmış (KAPALI), kısmen kapanmış (KISMEN) ve açık (ACIK).
describe("15/1 — yeni yılda silinen faturanın geçen yılın belgesiyle mahsubu", () => {
  const yaz = (tur, gun, tutar) => elle(gun, (p, o) => p.kayit(o.C, tur, tutar, g(gun)));
  const MAHSUP = {
    "ALACAK-KAPALI": [fatura("01.12", 300), yaz("credit", "10.12", 300)],
    "ALIS-KISMEN": [fatura("01.12", 200), alis("10.12", 300)],
    "ALIS-ACIK": [alis("10.12", 300)],
    "TERS-KAPALI": [yaz("debt", "01.12", 300), alis("10.12", 300)],
  };
  const sonuc = {};
  let eskiMahsup;
  before(async () => {
    const hucreler = Object.fromEntries(Object.entries(MAHSUP).flatMap(([ad, adim]) => ["A", "B"].map(x => [`${ad}-${x}`, { adim }])));
    hucreler.ESKI = { adim: [fatura("01.12", 900), alis("02.12", 300), elle("05.12", async (p, o) => {
      const { offsetId } = await p.ok("mahsup", p.api.post(p.w(`invoices/${o.f[0].id}/offsets`), { counterType: "invoice", counterId: o.f[1].id, amount: "300", date: "2026-12-05" }));
      await p.ok("kaldır", p.api.del(p.w(`invoices/${o.f[0].id}/offsets/${offsetId}`)));
      o.mahsup = offsetId;
    })] };
    await kos({ devirli: true, hucreler, okumalar: [], raporlu: false, kilit: false, sonra: async ({ p, O, company, s }) => {
      s.gun("2027-01-20");
      const cop = at("/api/admin/trash", company);
      const geri = async ref => p.api.post(at("/api/admin/trash/restore", company), { id: (await p.ok("Silinenler", p.api.get(cop))).find(item => item.ref === ref).id, stockForce: true, cashForce: true });
      for (const [no, o] of Object.entries(O)) {
        if (no === "ESKI") continue;
        const ters = no.startsWith("TERS");
        const yeni = (tutar, ek) => p.ok("yeni yılın faturası", p.api.post(p.w("invoices"), {
          kind: ters ? "purchase" : "sale", accountId: o.C, issueDate: "2027-01-12", ...(ters ? { number: `${ek}-${no}` } : {}), payment: ODEME.ACIK, force: true, similarOk: true,
          lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }],
        }));
        // Önce yazılan ikinci belge: bağsız alacak ona giderse mahsubun kurulmadığı görünür.
        const ilk = await yeni(700, "I");
        const f = await yeni(400, "F");
        const aday = await p.ok("adaylar", p.api.get(p.w(`invoices/${f.id}/offsets`)));
        const satir = (aday.entries || []).find(item => item.left > 0);
        const belge = (aday.invoices || []).find(item => item.issueDate < "2027");
        assert.ok(satir || belge, `${no}: geçen yılın karşı belgesi aday`);
        await p.ok("mahsup", p.api.post(p.w(`invoices/${f.id}/offsets`), { counterType: satir ? "entry" : "invoice", counterId: (satir || belge).id, amount: "300", date: "2027-01-13" }));
        const oku = async () => {
          const { bakiye, gecikmis } = await p.oku(o.C);
          const faturalar = [];
          for (const { id } of [ilk, f]) { const { paid, open } = await p.ok("fatura", p.api.get(p.w(`invoices/${id}`))); faturalar.push(`${paid}/${open}`); }
          return { bakiye, gecikmis, faturalar };
        };
        sonuc[`${no} önce`] = await oku();
        if (no.endsWith("-A")) {
          await p.ok("sil", p.api.del(p.w(`invoices/${f.id}?force=1`)));
          sonuc[`${no} ileti`] = (await p.ok("geri yükle", geri(f.id))).message;
        }
        sonuc[no] = await oku();
      }
      const res = await geri(O.ESKI.mahsup);
      eskiMahsup = [res.status, res.data?.code ?? res.code, res.data?.error ?? res.error];
      await p.mutabakat("geçen yılın belgesiyle mahsup");
      return {};
    } });
  }, { timeout: 600_000 });

  for (const ad of Object.keys(MAHSUP)) it(`${ad}: dönen fatura ikiziyle ve silinmeden önceki hâliyle aynı`, () => {
    assert.match(sonuc[`${ad}-A ileti`], /hiç silinmemiş gibi\.$/);
    assert.deepEqual(sonuc[`${ad}-A`], sonuc[`${ad}-B`]);
    assert.deepEqual(sonuc[`${ad}-A`], sonuc[`${ad}-A önce`]);
    assert.equal(sonuc[`${ad}-B`].faturalar[1], "300/100", "ön koşul: mahsup faturada görünür");
  });
  it("devirden önce kaldırılmış mahsup dönmez; neden geçen yılın arşivde olmasıdır", () => {
    assert.deepEqual(eskiMahsup.slice(0, 2), [409, "devir-closed"]);
    assert.match(eskiMahsup[2], /^Bu mahsup 05\.12\.2026 tarihli; bu şirketin 2026 yılı 31\.12\.2026 tarihinde yıl sonu devriyle arşive ayrıldı\./);
  });
});

// Ocakta kesilip geçen yılın alışıyla / Alacak Yaz'ıyla mahsup edilen satış, yıl devredilmeden önce ya da sonra silinir, devirden sonra geri yüklenir. Devir karşı belgeyi yeni yılın açılış kalemine çevirmiştir;
// mahsup da ona döner. İkizde satış hiç silinmez. Düzeltmeden önce: önce silinen mahsupsuz dönerdi, sonra silinen hiç dönemezdi (409).
it("15/1 — ocakta mahsup edilen satış, devirden sonra geri yüklenince mahsubuyla döner", { timeout: 120_000 }, async () => {
  const r = {};
  const sil = (p, o) => p.ok("sil", p.api.del(p.w(`invoices/${o.s.id}?force=1&cashForce=1`)));
  const hucreler = Object.fromEntries(["alis", "credit"].flatMap(tur => ["önce", "sonra", "ikiz"].map(an => [`${tur} ${an}`, { adim: [
    elle("10.12", async (p, o) => { o.karsi = tur === "alis" ? ["invoice", (await p.fatura(o.C, "2026-12-10", 1, { rest: "open" }, { fiyat: 300, kind: "purchase" })).id] : ["entry", (await p.kayit(o.C, "credit", 300, "2026-12-10")).entryId]; }),
    elle("04.01", async (p, o) => {
      o.s = await p.fatura(o.C, "2027-01-04", 1, { rest: "open" }, { fiyat: 500 });
      await p.ok("mahsup", p.api.post(p.w(`invoices/${o.s.id}/offsets`), { counterType: o.karsi[0], counterId: o.karsi[1], amount: "300", date: "2027-01-04" }));
      if (an === "önce") await sil(p, o);
    }),
  ] }])));
  await kos({ devirli: true, hucreler, okumalar: [], raporlu: false, sonra: async ({ p, O, company, s }) => {
    s.gun("2027-01-20");
    for (const [ad, o] of Object.entries(O)) {
      if (ad.endsWith("sonra")) await sil(p, o);
      if (!ad.endsWith("ikiz")) {
        const { id } = (await p.ok("Silinenler", p.api.get(at("/api/admin/trash", company)))).find(item => item.ref === o.s.id);
        assert.match((await p.ok(`geri ${ad}`, p.api.post(at("/api/admin/trash/restore", company), { id, cashForce: true, stockForce: true }))).message, /hiç silinmemiş gibi\.$/, ad);
      }
      const { paid, open } = await p.ok("fatura", p.api.get(p.w(`invoices/${o.s.id}`)));
      const { bakiye, gecikmis } = await p.oku(o.C);
      r[ad] = [bakiye, gecikmis, paid, open];
    }
    await p.mutabakat("ocakta mahsup");
  } });
  for (const tur of ["alis", "credit"]) for (const an of ["önce", "sonra", "ikiz"]) assert.deepEqual([tur, an, ...r[`${tur} ${an}`].slice(0, 1), ...r[`${tur} ${an}`].slice(2)], [tur, an, 20000, 300, 200]);
  for (const tur of ["alis", "credit"]) for (const an of ["önce", "sonra"]) assert.deepEqual(r[`${tur} ${an}`], r[`${tur} ikiz`]);
});
