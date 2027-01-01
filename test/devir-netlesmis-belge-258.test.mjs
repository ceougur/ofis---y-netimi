// 2.5.8 (A24, ET-47; S-258-13 = A, S-KD3-3 = a: devirli = devirsiz) — geçen yılın belgesi yeni yılda seçilir.
//   A24    31.12'de karşı belgeyle netleşmiş açık fatura (devir satırı yazılmamış) Kapatılacak Fatura'da, çekte ve Mahsup Et'te seçilir; kalemi seçildiği işlemde 0,00 TL ile yazılır.
//   ET-47  Mahsup Et'te geçen yılın faturası numarasıyla ve belge günüyle; geçen yılın Alacak / Borç Yaz'ı mahsupları düşülmüş tam tutarıyla.
// İkiz: aynı işler devredilmemiş, 31.12 KİLİTLİ dosyada (kilitsiz ikizde Mahsup Et'in Gecikmiş'i başkadır — S-K4B2-4 = A).
// "Nasıl bozulur?": tutar eksik / fazla · çek, karşılıksız çek · silinip geri yüklenir · mahsup kaldırılır · aynı anda iki istek · istek reddedilir · ay kilitlenir · bağ devirden önce ve sonra aynı faturaya
//   · Devri Yenile (iki kez) · bütün cariler netleşmiş · taksitli fatura seçilmez · iki mahsup üst üste · tohumlu rastgele ikiz (iki yıl).
// ESKİ KODDA KIRMIZI: seçici boş; mahsupta Alacak Yaz 600 yerine 200; ad "Borç Yaz" (makbuzda ilk biçim "Satış Faturası" yazıyordu).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yalnız listeye ekleyen → bağ 404; kalemi 0 yerine tutarıyla yazan → bakiye; satırı işlem dışında yazan → reddedilen istekten sonra satır 0; satırı 01.01'e yazan →
//   KILIT (Mutabakat kapanmış dönem); Alacak Yaz'ın mahsubunu düşmeyen → AY3'ün ikinci adayı 350; Mutabakat'ı yalnız devir satırından tanıyan → "bütün cariler netleşmiş".
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { removeTestDir } from "./helpers.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { at } from "./fixtures/devir-d4b2-ortak.mjs";
import { alis, borcYaz, cek, devret, elle, fatura, faturaya, g, karsiliksiz, kos, odeme, once, sorgu, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";
import { rastgeleIkiz } from "./fixtures/devir-rastgele-bag-258.mjs";

const alacakYaz = (gun, tutar) => elle(gun, async (p, o) => { o.e = (await p.kayit(o.C, "credit", tutar, g(gun))).entryId; });
/** Serbest meslek makbuzu, açık. */
const makbuz = (gun, tutar, vade) => elle(gun, async (p, o) => {
  const { id } = await p.ok("makbuz", p.api.post(p.w("invoices"), { kind: "smm", scenario: "smm", accountId: o.C, issueDate: g(gun), stoppageRate: 0, lines: [{ name: "Danışmanlık", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: g(vade) }, force: true }));
  o.f.push({ id, kind: "smm", fiyat: tutar, no: (await p.ok("makbuz oku", p.api.get(p.w(`invoices/${id}`)))).number });
});
const bagla = (gun, sira, tutar) => faturaya(gun, sira, tutar);
const adaylar = async (p, f) => { const d = await p.ok("Mahsup Et", p.api.get(p.w(`invoices/${f.id}/offsets`))); return [...d.invoices.map(x => ({ ad: `${x.kindLabel} ${x.displayNo}`, gun: x.issueDate, kalan: x.shownOpen, tur: "invoice", id: x.id })), ...d.entries.map(x => ({ ad: x.label, gun: x.date, kalan: x.left, not: x.note, tur: "entry", id: x.id }))]; };
/** Yeni yılın sira'ncı faturasını tek adayla mahsup et; aday (ad, gün, kalan) kaydedilir. */
const mahsup = (gun, sira, tutar) => elle(gun, async (p, o) => {
  const liste = await adaylar(p, o.f[sira]);
  (o.aday ||= []).push(liste.map(({ ad, gun: tarih, kalan }) => [ad, tarih, kalan]));
  assert.ok(liste.length, `${o.ad}: Mahsup Et'te aday yok`);
  await p.mahsup(o.f[sira].id, liste[0].tur, liste[0].id, tutar, g(gun));
});
const ikili = [fatura("05.12", 400, "20.12"), alis("10.12", 400, "20.12")];
const cop = async (p, kimlik) => (await p.ok("Silinenler", p.api.get(at("/api/admin/trash", p.company)))).find(row => row.ref === kimlik).id;
const geriAl = async (p, kimlik) => p.ok("geri yükle", p.api.post(at("/api/admin/trash/restore", p.company), { id: await cop(p, kimlik), force: true }));
const bagliKayit = async (p, o) => (await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).entries.find(row => row.note.startsWith("bağlı")).id;

// beklenen: 20.02.2027'de açık belgeler (taraf ve Kalan), bakiye, gecikmiş (TL). Elle yazıldı.
const HUCRELER = {
  A: { ad: "netleşmiş satışa 400 tahsilat", adim: [...ikili, bagla("11.01", 0, 400)], bakiye: -400, gecikmis: 0, acik: ["alış 400"] },
  C: { ad: "satış 4.000, alış 1.500; Ocak satışı 2.000 alışla mahsup", adim: [fatura("05.12", 4000, "20.12"), alis("10.12", 1500, "20.12"), fatura("09.01", 2000, "20.04"), mahsup("11.01", 2, 1500)], bakiye: 4500, gecikmis: 4000, acik: ["satış 4000", "satış 500"] },
  F: { ad: "satış 400 ve 600, alış 1.000; 600'lük fatura ödenir", adim: [fatura("05.12", 400, "20.12"), fatura("06.12", 600, "21.12"), alis("10.12", 1000, "20.12"), bagla("11.01", 1, 600)], bakiye: -600, gecikmis: 0, acik: ["alış 1000", "satış 400"] },
  EKSIK: { ad: "eksik tahsilat 150", adim: [...ikili, bagla("11.01", 0, 150)], bakiye: -150, gecikmis: 0, acik: ["alış 400", "satış 250"] },
  FAZLA: { ad: "fazla tahsilat 1.000", adim: [...ikili, bagla("11.01", 0, 1000)], bakiye: -1000, gecikmis: 0, acik: ["alış 400"] },
  ALIS: { ad: "netleşmiş alışa 400 ödeme", adim: [...ikili, elle("11.01", async (p, o) => p.kayit(o.C, "out", 400, "2027-01-11", { invoiceId: (await p.secici(o.C, "purchase"))[0].id }))], bakiye: 400, gecikmis: 400, acik: ["satış 400"] },
  CEK: { ad: "alınan çek satışa bağlı", adim: [...ikili, elle("11.01", async (p, o) => cek("11.01", 400, "01.04", { invoiceId: (await p.secici(o.C))[0].id })[1](p, o))], bakiye: -400, gecikmis: 0, acik: ["alış 400"] },
  KARSILIKSIZ: { ad: "bağlı çek karşılıksız döner", adim: [...ikili, elle("11.01", async (p, o) => cek("11.01", 400, "12.01", { invoiceId: (await p.secici(o.C))[0].id })[1](p, o)), karsiliksiz("14.01", 0)], bakiye: 0, gecikmis: 0, acik: ["alış 400", "satış 400"] },
  SILGERI: { ad: "bağlı tahsilat silinir, geri yüklenir", adim: [...ikili, bagla("11.01", 0, 400), elle("12.01", async (p, o) => { const id = await bagliKayit(p, o); await p.ok("sil", p.api.del(p.w(`accounts/${o.C}/entries/${id}`))); assert.equal((await p.secici(o.C)).length, 1); await geriAl(p, id); })], bakiye: -400, gecikmis: 0, acik: ["alış 400"] },
  DUZELT: { ad: "bağsız tahsilat sonradan bağlanır", adim: [...ikili, tahsilat("11.01", 400), elle("12.01", async (p, o) => { const { entries } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))); const kayit = entries.find(row => row.kind === "in"); const hedef = (await p.secici(o.C))[0]; if (hedef) await p.ok("düzelt", p.api.put(p.w(`accounts/${o.C}/entries/${kayit.id}`), { kind: "in", amount: "150", date: "2027-01-11", note: kayit.note, method: "cash", invoiceId: hedef.id, cashForce: true, similarOk: true })); })], bakiye: -400, gecikmis: 0, acik: ["alış 400"] },
  KALDIR: { ad: "mahsup yapılır, kaldırılır", adim: [...ikili, fatura("09.01", 1000, "20.04"), mahsup("11.01", 2, 400), elle("12.01", async (p, o) => { const { offsets } = await p.ok("mahsuplar", p.api.get(p.w(`invoices/${o.f[2].id}/offsets`))); await p.ok("kaldır", p.api.del(p.w(`invoices/${o.f[2].id}/offsets/${offsets[0].id}`))); })], bakiye: 1000, gecikmis: 0, acik: ["alış 400", "satış 1000", "satış 400"] },
  ONCEBAG: { ad: "aynı faturaya devirden önce ve sonra tahsilat", adim: [...ikili, [g("03.01"), async (p, o) => p.kayit(o.C, "in", 100, "2027-01-03", { invoiceId: o.f[0].id, note: "ilk" }), { once: true }], bagla("11.01", 0, 200)], bakiye: -300, gecikmis: 0, acik: ["alış 400", "satış 100"] },
  SMM: { ad: "makbuz 1.000, Alacak Yaz 1.000 netleşmiş; Ocak alışı 600 makbuzla mahsup", adim: [makbuz("05.12", 1000, "20.12"), alacakYaz("10.12", 1000), alis("09.01", 600, "20.04"), mahsup("11.01", 1, 600)], bakiye: -600, gecikmis: 0, acik: ["satış 400"] },
  AY: { ad: "satış 400, Alacak Yaz 600; Ocak satışı 900 Alacak Yaz'la mahsup", adim: [fatura("05.12", 400, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.04"), mahsup("11.01", 1, 600)], bakiye: 700, gecikmis: 400, acik: ["satış 300", "satış 400"], aday: [[["Alacak Yaz", 600]]] },
  AY2: { ad: "satış 600 Alacak Yaz'ın tamamını almış", adim: [fatura("05.12", 600, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.04"), mahsup("11.01", 1, 600)], bakiye: 900, gecikmis: 600, acik: ["satış 300", "satış 600"], aday: [[["Alacak Yaz", 600]]] },
  // 300 tahsilat vadesi önce gelen satışındır (600 → 300), Alacak Yaz'la netleşmiş kısmı da; ikinci mahsuptan sonra Gecikmiş, Fatura Listesi'nin 300'üdür (S-258-122 = A; 2.5.7'de 350).
  AY3: { ad: "aynı Alacak Yaz iki kez mahsup edilir", adim: [fatura("05.12", 600, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.04"), mahsup("11.01", 1, 250), tahsilat("14.01", 300), mahsup("16.01", 1, 350)], bakiye: 600, gecikmis: 300, acik: ["satış 300", "satış 300"], aday: [[["Alacak Yaz", 600]], [["Alacak Yaz", 350]]] },
  AY4: { ad: "Alacak Yaz'ın 200'ü eski yılda mahsup edilmiş", adim: [fatura("05.12", 200, "20.12"), fatura("06.12", 400, "21.12"), alacakYaz("10.12", 600), mahsup("12.12", 0, 200), fatura("09.01", 900, "20.04"), mahsup("11.01", 2, 400)], bakiye: 900, gecikmis: 400, acik: ["satış 400", "satış 500"], aday: [[["Alacak Yaz", 600]], [["Alacak Yaz", 400]]] },
  BY: { ad: "alış 400, Borç Yaz 600; Ocak alışı 900 Borç Yaz'la mahsup", adim: [alis("05.12", 400, "20.12"), borcYaz("10.12", 600), alis("09.01", 900, "20.04"), mahsup("11.01", 1, 600), odeme("15.01", 100)], bakiye: -600, gecikmis: 0, acik: ["alış 300", "alış 300"], aday: [[["Borç Yaz", 600]]] },
};
// Bir hücrenin adımı reddedilirse öbürleri yürür; ret o hücrenin sınamasında okunur.
for (const h of Object.values(HUCRELER)) h.adim = h.adim.map(([gun, f, ek]) => [gun, async (p, o) => {
  if (!o.hata) await f(p, o).catch(error => { o.hata = `${gun}: ${error.message}`; });
}, ek]);
const EKRAN = ["bakiye", "gecikmis", "geciken", "liste", "kartlar", "alacak-yaslandirma"];
const acikListe = async (p, C) => {
  const { headers, rows } = await p.rapor("acik-faturalar", `account=${C}`);
  const [taraf, kalan] = ["Taraf", "Kalan"].map(ad => headers.indexOf(ad));
  return rows.map(row => `${/Satış\)/.test(row[taraf]) ? "satış" : "alış"} ${row[kalan].replace(/\./g, "").replace(/,00 TL$/, "")}`).sort();
};
const satirlar = (dosya, C) => sorgu(dosya, "SELECT id, amount, date FROM account_entries WHERE account_id = ? AND id LIKE 'devir-%-kalem-%'", C);

describe("2.5.8 — geçen yılın netleşmiş belgesi yeni yılda seçilir (devirli = 31.12 kilitli devirsiz)", () => {
  const sonuc = {};
  const oku = async (p, O) => Object.fromEntries(await Promise.all(Object.entries(O).map(async ([no, o]) => {
    const { bakiye, gecikmis } = await p.oku(o.C);
    const secici = async side => (await p.secici(o.C, side)).map(row => [row.no, row.kalan]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(row => row[1]);
    return [no, { bakiye: bakiye / 100, gecikmis: Number(gecikmis.split("/")[0]) / 100, acik: await acikListe(p, o.C), satis: await secici("sale"), alis: await secici("purchase") }];
  })));
  before(async () => {
    for (const devirli of [false, true]) {
      sonuc[devirli ? "devirli" : "ikiz"] = await kos({ devirli, hucreler: HUCRELER, okumalar: ["2027-01-20", "2027-02-20"], sonra: async ({ p, O, side, company, dosya }) => {
        const ek = { hata: Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.hata || ""])), son: await oku(p, O), aday: Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.aday || []])), no: Object.fromEntries(Object.entries(O).map(([no, o]) => [no, o.f.map(f => f.no)])) };
        if (!devirli) return ek;
        ek.satir = satirlar(dosya, O.A.C);
        ek.yenile = [];
        for (let tur = 0; tur < 2; tur += 1) {
          const son = await bitir(side.api, await yenileBaslat(side.api, company));
          assert.equal(son.state, "done", `Devri Yenile ${tur + 1}: ${JSON.stringify(son.nedenler || son).slice(0, 900)}`);
          assert.match(JSON.stringify(son), /"korunanBag":\[\]/, "Devir Raporu: devrin boşalttığı bağ, belge sonradan seçildi diye \"kullanıcı değiştirdi\" sayılmaz");
          ek.yenile.push(await oku(p, O));
          await p.mutabakat(`Devri Yenile ${tur + 1}`);
        }
        ek.sahipsiz = [["account_entries", "invoice_id"], ["cheque_events", "invoice_id"], ["invoice_offsets", "counter_id"]].flatMap(([tablo, alan]) => sorgu(dosya, `SELECT '${tablo}' AS tablo, ${alan} AS hedef FROM ${tablo} WHERE ${alan} LIKE 'devir-%' AND ${alan} NOT IN (SELECT id FROM account_entries)`));
        // Devirden önce bağlanmış tahsilatın arşiv başvurusu durur.
        ek.ilkBag = sorgu(dosya, "SELECT e.invoice_id AS bag, (SELECT COUNT(*) FROM archive_refs r WHERE r.src_table = 'account_entries' AND r.src_id = e.id AND r.field = 'invoice_id') AS basvuru FROM account_entries e WHERE e.account_id = ? AND e.note = 'ilk'", O.ONCEBAG.C);
        // Devri Yenile'den sonra da mahsup edilmiş Alacak Yaz yeniden sunulmaz.
        ek.kalanAday = (await adaylar(p, O.AY3.f[1])).map(row => [row.ad, row.kalan]);
        return ek;
      } });
    }
  }, { timeout: 600_000 });

  for (const [no, h] of Object.entries(HUCRELER)) {
    it(`(${no}) ${h.ad}`, () => {
      const [ikiz, devirli] = [sonuc.ikiz, sonuc.devirli];
      assert.deepEqual([ikiz.ek.hata[no], devirli.ek.hata[no]], ["", ""], "adımlar");
      for (const [ad, r] of [["ikiz", ikiz.ek.son], ["devirli", devirli.ek.son], ["Devri Yenile", devirli.ek.yenile[0]], ["ikinci Devri Yenile", devirli.ek.yenile[1]]]) {
        assert.deepEqual({ bakiye: r[no].bakiye, gecikmis: r[no].gecikmis, acik: r[no].acik }, { bakiye: h.bakiye, gecikmis: h.gecikmis, acik: h.acik }, ad);
        assert.deepEqual([r[no].satis, r[no].alis], [ikiz.ek.son[no].satis, ikiz.ek.son[no].alis], `${ad}: Kapatılacak Fatura listesi`);
      }
      for (const gun of ["2027-01-20", "2027-02-20"]) for (const alan of EKRAN) assert.deepEqual(devirli[gun][no][alan], ikiz[gun][no][alan], `${gun} ${alan}`);
      if (h.aday) for (const r of [ikiz, devirli]) assert.deepEqual(r.ek.aday[no].map(liste => liste.map(([ad, , kalan]) => [ad, kalan])), h.aday, "Mahsup Et adayları");
    });
  }
  it("seçilen belgenin kalemi tek satır ve 0,00 TL; sahipsiz bağ yok; bitmiş Alacak Yaz yeniden sunulmaz", () => {
    assert.deepEqual(sonuc.devirli.ek.satir.map(row => [row.amount, row.date]), [[0, "2027-01-01"]]);
    assert.deepEqual(sonuc.devirli.ek.sahipsiz, []);
    assert.deepEqual(sonuc.devirli.ek.kalanAday, []);
    assert.deepEqual(sonuc.devirli.ek.ilkBag, [{ bag: "", basvuru: 1 }]);
  });
  it("Mahsup Et'te geçen yılın faturası devirsizdeki gibi: türü, numarası, belge günü", () => {
    for (const [no, tur, sira, gun] of [["C", "Alış Faturası", 1, "2026-12-10"], ["KALDIR", "Alış Faturası", 1, "2026-12-10"], ["SMM", "Serbest Meslek Makbuzu", 0, "2026-12-05"]]) {
      assert.deepEqual(sonuc.devirli.ek.aday[no].map(liste => liste.map(([ad, gun, kalan]) => [ad.replace(/\S+$/, ""), gun, kalan])), sonuc.ikiz.ek.aday[no].map(liste => liste.map(([ad, gun, kalan]) => [ad.replace(/\S+$/, ""), gun, kalan])));
      assert.equal(sonuc.devirli.ek.aday[no][0][0][0], `${tur} ${sonuc.devirli.ek.no[no][sira]}`);
      assert.equal(sonuc.devirli.ek.aday[no][0][0][1], gun);
    }
    assert.equal(sonuc.devirli.ek.aday.AY[0][0][1], "2026-12-10", "Alacak Yaz hareket günüyle");
  });
});

describe("2.5.8 — kalem seçildiği işlemde yazılır", () => {
  it("ret satır bırakmaz; aynı anda iki istek tek satır; taksitli ve kapanmış fatura; kilitli ay; bütün cariler netleşmişken Devri Yenile", { timeout: 300_000 }, async () => {
    const HUCRE = { RET: { adim: ikili }, IKI: { adim: ikili }, KILIT: { adim: ikili }, KMAHSUP: { adim: ikili }, COP: { adim: ikili }, TAKSIT: { adim: [taksitliFatura("05.12", 400, 2, "20.12"), alis("10.12", 400, "20.12")] } };
    await kos({ devirli: true, hucreler: HUCRE, okumalar: ["2027-01-20"], raporlu: false, sonra: async ({ p, O, side, company, dosya, s }) => {
      const yaz = (o, ek) => p.api.post(p.w(`accounts/${o.C}/entries`), { kind: "in", amount: "400", date: "2027-01-20", note: "bağlı", method: "cash", similarOk: true, cashForce: true, ...ek });
      const hedef = async o => (await p.secici(o.C))[0]?.id;
      assert.equal(sorgu(dosya, "SELECT COUNT(*) AS n FROM account_entries WHERE devir_run <> ''")[0].n, 0, "ön koşul: hiç devir satırı yok");
      const ret = await yaz(O.RET, { method: "bank", bankAccountId: "yok", invoiceId: await hedef(O.RET) });
      assert.ok(ret.status >= 400, `ret beklenir: ${ret.status}`);
      assert.equal((await yaz(O.RET, { kind: "out", invoiceId: await hedef(O.RET) })).status, 409, "yön");
      assert.equal((await yaz(O.RET, { invoiceId: await hedef(O.IKI) })).status, 404, "başka carinin faturası");
      assert.deepEqual(satirlar(dosya, O.RET.C), []);
      const id = await hedef(O.IKI);
      assert.deepEqual((await Promise.all([yaz(O.IKI, { amount: "150", invoiceId: id }), yaz(O.IKI, { amount: "250", invoiceId: id })])).map(r => r.status), [200, 200]);
      assert.deepEqual(satirlar(dosya, O.IKI.C).map(row => row.amount), [0]);
      // Bağlı tahsilat silinir, Devri Yenile koşar (kalemin satırı kalkar), sonra Silinenler'den geri yüklenir: kalem yeniden yazılır.
      await p.ok("bağlı", yaz(O.COP, { invoiceId: await hedef(O.COP) }));
      const cop1 = await bagliKayit(p, O.COP);
      await p.ok("sil", p.api.del(p.w(`accounts/${O.COP.C}/entries/${cop1}`)));
      assert.equal((await bitir(side.api, await yenileBaslat(side.api, company))).state, "done");
      const arada = satirlar(dosya, O.COP.C).length;
      await geriAl(p, cop1);
      assert.deepEqual([arada, satirlar(dosya, O.COP.C).map(row => row.amount), await acikListe(p, O.COP.C)], [0, [0], ["alış 400"]], "geri yüklenen bağ");
      const taksitli = await yaz(O.TAKSIT, { invoiceId: `devir-2026-kalem-inv:${O.TAKSIT.f[0].id}` });
      assert.equal(await hedef(O.TAKSIT), undefined, "taksitli fatura listede yok");
      assert.equal(taksitli.status, 409);
      assert.match(taksitli.error, /taksitli/);
      // Ocak kilitli: satır kilitli döneme girmez, Mutabakat yeşil kalır.
      s.gun("2027-02-05");
      const yeni = await p.fatura(O.KMAHSUP.C, "2027-02-05", 1, { rest: "open" }, { fiyat: 1000, vade: "2027-04-20" });
      await p.kilit("2027-01-31");
      await p.ok("kilitli ayda bağlı tahsilat", yaz(O.KILIT, { date: "2027-02-05", invoiceId: await hedef(O.KILIT) }));
      const [aday] = await adaylar(p, yeni);
      await p.mahsup(yeni.id, aday.tur, aday.id, 400, "2027-02-05");
      for (const no of ["KILIT", "KMAHSUP"]) assert.deepEqual(satirlar(dosya, O[no].C).map(row => [row.amount, row.date]), [[0, "2027-02-01"]], no);
      await p.mutabakat("Ocak kilitli");
      const once = await Promise.all(Object.values(O).map(o => acikListe(p, o.C)));
      assert.deepEqual(once.slice(1, 4), [["alış 400"], ["alış 400"], ["satış 400", "satış 600"]]);
      const son = await bitir(side.api, await yenileBaslat(side.api, company));
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
      assert.deepEqual(await Promise.all(Object.values(O).map(o => acikListe(p, o.C))), once, "Devri Yenile sayıları değiştirmez");
      await p.mutabakat("Devri Yenile");
    } });
  });
});

// S-YEN-1 = A: Devri Yenile, yeni yılda bağlı tutarın ALTINA inen (ya da kalkan) belgede durur. Ölçü belgenin kendi tutarıdır, 31.12'de netleşmemiş kısmı değil.
// DERS 59 — hangi yanlış kod geçerdi? NET kalemle ölçen (2.5.7) → "yeter" hücrelerinin hepsi durur, "alış 100'e iner" geçer; yalnız mahsupta açılan satırı tam tutarla ölçen → kısmen netleşmiş Alacak Yaz;
//   yalnız Alacak Yaz'ı ölçen → fatura hücreleri; eski mahsubu düşmeyen → "200'ü eski yılda mahsup edilmiş"; hiç durmayan → iptal ve silme.
describe("2.5.8 — yeni yılda seçilmiş geçen yıl belgesi Devri Yenile oturumunda değişir (S-YEN-1 = A)", () => {
  const yaz = tutar => (q, o) => q.ok("Alacak Yaz düzelt", q.api.put(q.w(`accounts/${o.C}/entries/${o.e}`), { kind: "credit", amount: String(tutar), date: "2026-12-10", note: "x" }));
  const duzenle = (sira, gun, tutar) => (q, o) => q.vadeDegistir(o.C, { ...o.f[sira], fiyat: tutar }, g(gun), 1, { rest: "open" }, "2026-12-20");
  const iptal = sira => (q, o) => q.iptal(o.f[sira].id);
  const unutulan = (tutar, ek = {}) => (q, o) => q.fatura(o.C, "2026-12-15", 1, { rest: "open" }, { fiyat: tutar, vade: "2026-12-20", ...ek });
  const durur = (bag, sonuc) => new RegExp(`${bag}(?:: bağlı olduğu devir kalemi düzeltmeden sonra kalmıyor \\(önceki tutar ${sonuc}|, düzeltilen kalem ${sonuc})`);
  const ALACAK = [fatura("05.12", 600, "20.12"), alacakYaz("10.12", 600), fatura("09.01", 900, "20.04"), mahsup("11.01", 1, 600)];
  const KISMEN = [fatura("05.12", 400, "20.12"), alacakYaz("10.12", 500), fatura("09.01", 900, "20.04"), mahsup("11.01", 1, 300)];
  const ALIS = [...ikili, fatura("09.01", 900, "20.04"), mahsup("11.01", 2, 400)];
  const m = tutar => `11\\.01\\.2027 tarihli mahsup ${tutar},00 TL`;
  const OTURUM = {
    "Alacak Yaz silinir": { adim: ALACAK, is: [(q, o) => q.ok("sil", q.api.del(q.w(`accounts/${o.C}/entries/${o.e}`)))], neden: durur(m(600), "600,00 TL\\)") },
    "Alacak Yaz 300'e iner": { adim: ALACAK, is: [yaz(300)], neden: durur(m(600), "300,00 TL \\(önceki 600,00 TL\\)") },
    "Alacak Yaz 700'e çıkar": { adim: ALACAK, is: [yaz(700)], bakiye: 800, acik: ["satış 300", "satış 600"] },
    "kısmen netleşmiş Alacak Yaz 400'e iner, 300 mahsuba yeter": { adim: KISMEN, is: [yaz(400)], bakiye: 900, acik: ["satış 400", "satış 600"] },
    "Alacak Yaz'a dokunulmaz, eski satış 500 olur": { adim: KISMEN, is: [duzenle(0, "05.12", 500)], bakiye: 900, acik: ["satış 500", "satış 600"] },
    "Alacak Yaz'a dokunulmaz, unutulan 100'lük satış eklenir": { adim: KISMEN, is: [unutulan(100)], bakiye: 900, acik: ["satış 100", "satış 400", "satış 600"] },
    "Alacak Yaz 250'ye iner, eski satış iptal": { adim: KISMEN, is: [yaz(250), iptal(0)], neden: durur(m(300), "250,00 TL \\(önceki 500,00 TL\\)") },
    "Alacak Yaz'ın 200'ü eski yılda mahsup edilmiş, 500'e iner": { adim: [fatura("05.12", 200, "20.12"), fatura("06.12", 400, "21.12"), alacakYaz("10.12", 600), mahsup("12.12", 0, 200), fatura("09.01", 900, "20.04"), mahsup("11.01", 2, 400)], is: [yaz(500)], neden: durur(m(400), "300,00 TL \\(önceki 400,00 TL\\)") },
    "netleşmiş alış 100'e iner": { adim: ALIS, is: [duzenle(1, "10.12", 100)], neden: durur(m(400), "100,00 TL \\(önceki 400,00 TL\\)") },
    "netleşmiş alış iptal edilir": { adim: ALIS, is: [iptal(1)], neden: durur(m(400), "400,00 TL\\)") },
    "netleşmemiş alışa dokunulmaz, unutulan 400'lük satış eklenir": { adim: [alis("10.12", 400, "20.12"), fatura("09.01", 900, "20.04"), mahsup("11.01", 1, 400)], is: [unutulan(400)], bakiye: 900, acik: ["satış 400", "satış 500"] },
    "300 tahsilat bağlı netleşmiş satış 350 olur": { adim: [...ikili, bagla("11.01", 0, 300)], is: [duzenle(0, "05.12", 350)], bakiye: -350, acik: ["alış 400", "satış 50"] },
    "300 tahsilat bağlı netleşmiş satış 250 olur": { adim: [...ikili, bagla("11.01", 0, 300)], is: [duzenle(0, "05.12", 250)], neden: durur("11\\.01\\.2027 tarihli tahsilat 300,00 TL", "250,00 TL \\(önceki 400,00 TL\\)") },
    // Ocak kaydı devirden önce yazılmışsa düzeltilen dosyada da durur: belgenin 31.12 tutarından düşülürse Bitir haksız durur (900 − 600 = 300 < 600; 500 − 300 = 200 < 300).
    "devirden önce yazılmış 600 tahsilat bağlı satış 900 olur, unutulan 500'lük alış eklenir": { adim: [fatura("05.12", 1000, "20.12"), once(elle("03.01", async (p, o) => p.kayit(o.C, "in", 600, "2027-01-03", { invoiceId: o.f[0].id })))], is: [duzenle(0, "05.12", 900), unutulan(500, { kind: "purchase" })], bakiye: -200, acik: ["alış 500", "satış 300"] },
    "devirden önce yazılmış 300 mahsup: Alacak Yaz 500'e iner, yeter": { adim: [fatura("05.12", 600, "20.12"), alacakYaz("10.12", 600), once(fatura("03.01", 900, "20.04")), once(mahsup("04.01", 1, 300))], is: [yaz(500)], bakiye: 1000, acik: ["satış 600", "satış 600"] },
    "çek bağlı netleşmiş satış iptal edilir": { adim: [...ikili, elle("11.01", async (p, o) => cek("11.01", 400, "01.04", { invoiceId: (await p.secici(o.C))[0].id })[1](p, o))], is: [iptal(0)], neden: /11\.01\.2027 tarihli [^"]*çek[^"]*: bağlı olduğu devir kalemi düzeltmeden sonra kalmıyor/ },
  };
  for (const [ad, h] of Object.entries(OTURUM)) it(ad, { timeout: 200_000 }, async () => {
    await kos({ devirli: true, hucreler: { X: { adim: h.adim } }, okumalar: ["2027-01-20"], raporlu: false, sonra: async ({ p, O, side, company }) => {
      const o = O.X;
      const once = [(await p.oku(o.C)).bakiye / 100, await acikListe(p, o.C)];
      const job = await yenileBaslat(side.api, company);
      const adres = url => `${at(url, company)}&hofArchive=2026&yenile=${job.id}`;
      const q = islemler(side.api, company, adres);
      const kilit = gun => q.ok("oturum kilidi", side.api.put(adres("/api/admin/period-lock"), { lockedUntil: gun, force: true }));
      await kilit("2026-11-30");
      for (const is of h.is) await is(q, o);
      await kilit("2026-12-31");
      const son = await bitir(side.api, job);
      if (h.neden) assert.match(JSON.stringify(son.nedenler || son).replaceAll("\u00a0", " "), h.neden);
      else assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
      assert.deepEqual([(await p.oku(o.C)).bakiye / 100, await acikListe(p, o.C)], h.neden ? once : [h.bakiye, h.acik]);
      await p.mutabakat("oturumdan sonra");
    } });
  });
  it("ikinci devir: 2026 belgesi 2028'de mahsup edilir; 2027 oturumunda başka belge eklenince Bitir biter, belgenin kendisi ödenince durur", { timeout: 300_000 }, async () => {
    const NET = ["NET", "YAZ", "ODE"];
    await kos({ devirli: true, hucreler: { NET: { adim: ikili }, YAZ: { adim: [fatura("05.12", 400, "20.12"), alacakYaz("10.12", 500)] }, ODE: { adim: ikili } }, okumalar: [], raporlu: false, sonra: async ({ p, O, side, company, s }) => {
      s.gun("2028-01-05");
      await devret(side.api, company, "2027-12-31");
      s.gun("2028-01-11");
      for (const ad of NET) {
        const o = O[ad];
        const f = await p.fatura(o.C, "2028-01-11", 1, { rest: "open" }, { fiyat: 900, vade: "2028-04-20" });
        const [aday] = await adaylar(p, f);
        await p.mahsup(f.id, aday.tur, aday.id, ad === "YAZ" ? 300 : 400, "2028-01-11");
      }
      const oturumda = async is => {
        const job = await yenileBaslat(side.api, company);
        const adres = url => `${at(url, company)}&hofArchive=2027&yenile=${job.id}`;
        const q = islemler(side.api, company, adres);
        const kilit = gun => q.ok("oturum kilidi", side.api.put(adres("/api/admin/period-lock"), { lockedUntil: gun, force: true }));
        await kilit("2027-11-30");
        await is(q);
        await kilit("2027-12-31");
        return bitir(side.api, job);
      };
      const son = await oturumda(async q => { for (const ad of ["NET", "YAZ"]) await q.fatura(O[ad].C, "2027-12-15", 1, { rest: "open" }, { fiyat: 100, vade: "2027-12-20" }); });
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
      const hal = async () => Object.fromEntries(await Promise.all(NET.map(async ad => [ad, [(await p.oku(O[ad].C)).bakiye / 100, await acikListe(p, O[ad].C)]])));
      const beklenen = { NET: [1000, ["satış 100", "satış 400", "satış 500"]], YAZ: [900, ["satış 100", "satış 400", "satış 600"]], ODE: [900, ["satış 400", "satış 500"]] };
      assert.deepEqual(await hal(), beklenen);
      const duran = await oturumda(async q => q.kayit(O.ODE.C, "out", 400, "2027-12-20", { invoiceId: (await q.secici(O.ODE.C, "purchase"))[0].id }));
      assert.match(JSON.stringify(duran.nedenler || duran).replaceAll("\u00a0", " "), /Cari ODE[^"]*11\.01\.2028 tarihli mahsup 400,00 TL: bağlı olduğu devir kalemi düzeltmeden sonra kalmıyor/);
      assert.deepEqual(await hal(), beklenen);
      await p.mutabakat("ikinci devirden sonra");
    } });
  });
});

describe("2.5.8 — önceki sürümlerin gerçek koduyla devredilmiş dosya: Devri Yenile gerekmez", () => {
  for (const surum of ["v2.5.5", "v2.5.6", "v2.5.7"]) it(surum, { timeout: 200_000, skip: tagsAvailable([surum]) ? false : `${surum} etiketi yok` }, async () => {
    const kok = mkdtempSync(path.join(tmpdir(), "netlesmis-surum-"));
    const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
    const s = saat("2026-12-05");
    const O = {};
    let side = await bootVersion(surum, { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      const api = await side.login();
      const company = (await api.post("/api/companies", { name: "Sürüm" })).data.company.id;
      let p = islemler(api, company);
      const belge = (C, gun, kind, tutar, vade) => p.fatura(C, gun, 1, { rest: "open" }, { kind, fiyat: tutar, vade });
      for (const [no, tutar] of [["NET", 400], ["KESIM", 400], ["AY", 600]]) {
        O[no] = { C: await p.cari(no) };
        await belge(O[no].C, "2026-12-05", "sale", tutar, "2026-12-20");
      }
      s.gun("2026-12-10");
      for (const no of ["NET", "KESIM"]) await belge(O[no].C, "2026-12-10", "purchase", 400, "2026-12-20");
      await p.kayit(O.AY.C, "credit", 600, "2026-12-10");
      s.gun("2027-01-05");
      await devret(api, company);
      await side.close();
      side = null;
      const yeni = await boot({ ...dizin, now: s.now });
      side = { close: () => yeni.server.close() };
      p = islemler(yeni.api, company);
      s.gun("2027-01-11");
      await p.kayit(O.NET.C, "in", 400, "2027-01-11", { invoiceId: (await p.secici(O.NET.C))[0].id });
      for (const [no, tutar, yeniTutar] of [["KESIM", 400, 1000], ["AY", 600, 900]]) {
        const f = await belge(O[no].C, "2027-01-11", "sale", yeniTutar, "2027-04-20");
        const [aday] = await adaylar(p, f);
        assert.equal(aday.kalan, tutar, no);
        await p.mahsup(f.id, aday.tur, aday.id, tutar, "2027-01-11");
      }
      s.gun("2027-01-20");
      const bak = async ad => {
        const vade = (await p.ok("Vade Takip", p.api.get(p.w("overview/vade-takip?from=2026-01-01&to=2027-12-31")))).rows.filter(row => row.party === "KESIM").map(row => [row.date, row.amount]);
        const r = {};
        for (const [no, o] of Object.entries(O)) { const { bakiye, gecikmis } = await p.oku(o.C); r[no] = [bakiye / 100, gecikmis, await acikListe(p, o.C)]; }
        assert.deepEqual(r, { NET: [-400, "0/0", ["alış 400"]], KESIM: [1000, "40000/0", ["satış 400", "satış 600"]], AY: [900, "60000/0", ["satış 300", "satış 600"]] }, ad);
        assert.deepEqual(vade, [["2027-01-11", 400], ["2027-04-20", 600]], `${ad}: Vade Takip`);
        await p.mutabakat(ad);
      };
      await bak("güncel kodda");
      const son = await bitir(yeni.api, await yenileBaslat(yeni.api, company));
      assert.equal(son.state, "done", JSON.stringify(son.nedenler || son).slice(0, 900));
      await bak("Devri Yenile");
    } finally {
      await side?.close();
      await removeTestDir(kok);
    }
  });
});

describe("2.5.8 — tohumlu rastgele ikiz: iki yıl, listeden bağlı tahsilat / ödeme / Mahsup Et", () => {
  for (const [tohum, ayKilidi] of [[21, false], [22, false], [22, true]]) it(`tohum ${tohum}${ayKilidi ? ", yıl içinde ay kilitlenir" : ""}: 30 caride her adım ve her sayı aynı`, { timeout: 400_000 }, async () => {
    const { fark, say } = await rastgeleIkiz({ tohum, adet: 30, ayKilidi });
    assert.ok(say.yapilan >= 8 && say.mahsup >= 5, `yeterli bağ: ${JSON.stringify(say)}`);
    assert.deepEqual(fark, []);
  });
});
