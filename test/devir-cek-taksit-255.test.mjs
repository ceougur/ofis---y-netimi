// 2.5.5 para-3 (docs/devir/2.5.5-DEVAM/para-3-girdi.md §3.7, §3.8, L22, L23; S-KD3-3 = a: devirli = devirsiz) — geçen yıl taksite sayılmış çek yeni yılda dönünce taksit yeniden açılır;
// devrin özet satırı Mahsup Et'e girmez. Aynı adımlar devredilmemiş ve programın kendi devriyle devredilmiş dosyada (ikiz); beklenen sayılar iş emrinde ELLE yazılıdır.
// DERS 59 — "hangi yanlış kod geçerdi?": çeki hep yok sayan kod L22'yi geçer, TAHSIL'de düşer · her zaman birinci taksiti açan kod L22'yi geçer, IKINCI'de düşer · yalnız "Yeni Borç" kartında
//   çalışan kod MEVCUT ve FATURA'da düşer · çekin tamamını değil taksiti açan kod KISMI'da düşer · geri almayı unutan kod GERIAL'da düşer.
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { alis, borcKarti, elle, fatura, g, kart, karsiliksiz, kos, sorgu, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const DONUS = "2027-01-12";
const SONRA = "2027-01-16";
/** Kartın no'lu taksitine sayılan çek. */
const taksiteCek = (gun, no, tutar, vade) => elle(gun, async (p, o) => {
  const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
  o.c = [...(o.c || []), (await p.ok("taksite sayılan çek", p.api.post(p.w("cheques"), { direction: "in", instrument: "cheque", accountId: o.C, planId: o.k[0], itemId: no ? items[no - 1].id : "", amount: String(tutar), issueDate: g(gun), dueDate: g(vade), serialNo: `${o.ad}-${no}`, bank: "Ziraat" }))).id];
});
const islem = (gun, action, ek = {}) => elle(gun, (p, o) => p.ok(action, p.api.post(p.w(`cheques/${o.c[0]}/actions`), { action, date: g(gun), method: "cash", cashForce: true, ...ek })));
const kartIlk = kart("10.11", 3, 200, "10.01");
const HUCRELER = {
  L22: { adim: [kartIlk, taksiteCek("12.12", 1, 200, "15.01"), karsiliksiz("12.01", 0)] },
  TAHSIL: { adim: [kartIlk, taksiteCek("12.12", 1, 200, "15.01"), islem("15.01", "collect")] },
  IKINCI: { adim: [kartIlk, taksiteCek("12.12", 2, 200, "15.01"), karsiliksiz("12.01", 0)] },
  KISMI: { adim: [kartIlk, taksiteCek("12.12", 1, 120, "15.01"), tahsilat("20.12", 50), karsiliksiz("12.01", 0)] },
  SERBEST: { adim: [kartIlk, taksiteCek("12.12", 0, 200, "15.01"), karsiliksiz("12.01", 0)] },
  MEVCUT: { adim: [fatura("10.11", 600), borcKarti("11.11", "11.11", 600, 3, "10.01"), taksiteCek("12.12", 1, 200, "15.01"), karsiliksiz("12.01", 0)] },
  FATURA: { adim: [taksitliFatura("10.11", 600, 3, "10.01"), taksiteCek("12.12", 1, 200, "15.01"), karsiliksiz("12.01", 0)] },
  GERIAL: { adim: [kartIlk, taksiteCek("12.12", 1, 200, "15.01"), karsiliksiz("12.01", 0), elle("12.01", (p, o) => p.ok("Geri Al", p.api.post(p.w(`cheques/${o.c[0]}/undo`), {})))] },
  // Dönen çekin taksiti yeni yılda karttan yeniden tahsil edilir: sınır ve gösterge kartın kendi hesabından.
  YENIDEN: { adim: [kartIlk, taksiteCek("12.12", 1, 200, "15.01"), karsiliksiz("12.01", 0), elle("15.01", async (p, o) => {
    const { items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
    const tahsil = (amount, itemId) => p.api.post(p.w(`plans/${o.k[0]}/entries`), { kind: "in", amount, method: "cash", date: g("15.01"), itemId, similarOk: true, cashForce: true });
    o.yanit = [(await tahsil("200", items[0].id)).status, (await tahsil("400", "")).status];
  })] },
};
// Ayrı dosyada: eski kodda özet satırının mahsubu veri tabanını bozar (sonraki her kayıt 500), çek hücrelerinin sonucu okunamazdı.
const MAHSUP = {
  L23: { adim: [fatura("10.11", 500, "10.12"), tahsilat("20.12", 200), alis("08.01", 150), elle("08.01", async (p, o) => {
    const adres = p.w(`invoices/${o.f[1].id}/offsets`);
    const bir = await p.ok("Mahsup Et adayları", p.api.get(adres));
    o.aday = [...bir.invoices.map(row => row.shownOpen), ...bir.entries.map(row => row.left)];
    const ozet = `devir-2026-cari-${o.C}-borc-toplami`;
    const res = await p.api.post(adres, { counterType: "entry", counterId: ozet, amount: "150", date: g("08.01") });
    o.ozet = [res.status, res.code || res.data?.code || "", res.error || res.data?.error || ""];
    o.satir = (await p.ok("mahsuplar", p.api.get(adres))).offsets.length;
    const kalem = bir.entries.find(row => row.left === 300);
    const hedef = kalem ? ["entry", kalem.id] : ["invoice", bir.invoices[0].id];
    await p.mahsup(o.f[1].id, hedef[0], hedef[1], 150, g("08.01"));
  })] },
};
/** Beklenen: [bakiye, Gecikmiş, kartın Kalan'ı, taksitlerin kalanı] — çekin döndüğü gün (12.01) ve 16.01. */
const BEKLENEN = {
  L22: { [DONUS]: [600, 200, 600, [200, 200, 200]], [SONRA]: [600, 200, 600, [200, 200, 200]] },
  TAHSIL: { [DONUS]: [400, 0, 400, [0, 200, 200]], [SONRA]: [400, 0, 400, [0, 200, 200]] },
  IKINCI: { [DONUS]: [600, 200, 600, [200, 200, 200]] },
  KISMI: { [DONUS]: [550, 150, 550, [150, 200, 200]] },
  MEVCUT: { [DONUS]: [600, 200, 600, [200, 200, 200]] },
  FATURA: { [DONUS]: [600, 200, 600, [200, 200, 200]] },
  GERIAL: { [DONUS]: [400, 0, 400, [0, 200, 200]] },
  YENIDEN: { [SONRA]: [0, 0, 0, [0, 0, 0]] },
};

describe("2.5.5 para-3 — geçen yılın çeki", { timeout: 600_000 }, () => {
  const r = {};
  const ortak = { hucreler: HUCRELER, okumalar: [DONUS, SONRA], raporlu: false, sonra: async ({ p, O }) => {
    const kartlar = {};
    for (const [no, o] of Object.entries(O)) if (o.k.length) {
      const { totals: t, items } = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)));
      // KISMI: devir kartının kendi tahsilatı K'ye kadarki bağsız payı da taşır (para-1'in bilinen sınırı); öbürlerinde kartın kendi hesabı da ikizinkidir.
      kartlar[no] = [t.total, t.paid, t.returned, t.remaining, ...(no === "KISMI" ? [] : [t.ownPaid, t.ownRemaining]), ...items.map(item => item.ownRemaining)];
    }
    return { kartlar, yanit: O.YENIDEN.yanit, hesap120: await p.hesap("120") };
  } };
  before(async () => {
    r.ikiz = await kos({ devirli: false, ...ortak });
    r.devirli = await kos({ devirli: true, ...ortak });
  });
  const oku = (taraf, gun, no) => {
    const { bakiye, gecikmis, kartlar } = r[taraf][gun][no];
    return [bakiye, gecikmis, kartlar[0].kalan, kartlar[0].satirlar.map(satir => Number(satir.split("→")[1]))];
  };
  for (const taraf of ["ikiz", "devirli"]) for (const no of Object.keys(BEKLENEN)) {
    it(`${no} ${taraf} dosyada`, () => {
      for (const [gun, [bakiye, gecikmis, kalan, taksit]] of Object.entries(BEKLENEN[no])) assert.deepEqual(oku(taraf, gun, no), [bakiye * 100, gecikmis * 100, kalan * 100, taksit.map(x => x * 100)], gun);
    });
  }
  it("her hücrede devirli dosya ikizin aynısı: borç sırası, kartın kendi hesabı, Alıcılar (120)", () => {
    for (const gun of [DONUS, SONRA]) for (const no of Object.keys(HUCRELER)) {
      const [x, y] = ["ikiz", "devirli"].map(taraf => { const { bakiye, gecikmis, geciken, kartlar } = r[taraf][gun][no]; return { bakiye, gecikmis, geciken, kartlar }; });
      assert.deepEqual(y, x, `${no} ${gun}`);
    }
    assert.deepEqual([r.ikiz.ek.yanit, r.devirli.ek.yanit], [[200, 200], [200, 200]], "YENIDEN: taksite 200, karta 400 kabul");
    assert.deepEqual(r.devirli.ek.kartlar, r.ikiz.ek.kartlar);
    assert.equal(r.devirli.ek.hesap120, r.ikiz.ek.hesap120);
  });
});

describe("2.5.5 para-3 — devrin özet satırı Mahsup Et'e girmez", { timeout: 600_000 }, () => {
  const r = {};
  before(async () => {
    const ortak = { hucreler: MAHSUP, okumalar: [DONUS], raporlu: false, sonra: ({ O, dosya }) => ({ O, mahsup: sorgu(dosya, "SELECT amount FROM invoice_offsets") }) };
    for (const devirli of [false, true]) r[devirli ? "devirli" : "ikiz"] = await kos({ devirli, ...ortak });
  });
  it("L23 Mahsup Et: aday yalnız devreden 300'lük açık kalem; özet satırı 409, satır yazılmaz; açık kalemle 150 kabul", () => {
    for (const taraf of ["ikiz", "devirli"]) {
      const o = r[taraf].ek.O.L23;
      assert.deepEqual(o.aday, [300], `${taraf} adayları`);
      assert.equal(o.satir, 0);
      assert.deepEqual(r[taraf].ek.mahsup.map(row => row.amount), [150]);
    }
    assert.deepEqual(r.devirli.ek.O.L23.ozet, [409, "offset-devir-summary", "Devrin özet satırı mahsup edilemez; listeden açık kalemi seçin."]);
  });
});
