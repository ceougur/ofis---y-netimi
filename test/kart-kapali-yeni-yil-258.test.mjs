// 2.5.8 (S-258-49 = A) — Aralık'ta Kartı Kapat denip borcu duran kart, yıl devrinden SONRA da Yeniden Aç ile açılır ve taksite bölünür. Devredilmemiş = devredilmiş; beklenen sayılar ELLE.
// DERS 59: kartı açıp kalanı düşüren kod Kalan'da, borcu yeniden yazan kod bakiyede, eski vadeleri unutan kod "yalnız açılır" hücresinde, denetimi büsbütün kaldıran kod "tutarla birlikte açılmaz" ile
// "kalanı düşülmüş kart" hücrelerinde düşer.
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { before, describe, it } from "node:test";
import { geriAl } from "./fixtures/devir-d4c1-ortak.mjs";
import { bitir, yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { DEVIR_GUNU, MAYIS, OCAK, SUBAT, borcKarti, borcYaz, dagit, devret, elle, fatura, gorunum, kart, kartiKapat, karttan, kos, supheli, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";

const ac = (gun, sira = 0) => elle(gun, (p, o) => p.ok("Yeniden Aç", p.api.put(p.w(`plans/${o.k[sira]}`), { status: "active" })));
const MB = [borcYaz("05.11", 12000), borcKarti("05.11", "05.11", 12000, 6, "20.11")];
const SON = [karttan("08.12", 0, 4000), kartiKapat("20.12", 0), ac("12.01"), dagit("12.01", 0, 4, "20.02"), karttan("15.01", 0, 1000)];
// bekle: [20.01, 20.02, 12.05 Gecikmiş, bakiye], sonra her kart [Toplam, Kalan]. 4 × 3.000 (20.02 … 20.05), 5.000 alındı → mayıs ortası mart 1.000 + nisan 3.000 = 4.000.
const H = {
  "mevcut borç kartı": { adim: [...MB, ...SON], bekle: [[0, 0, 4000, 7000], [12000, 7000]] },
  "yeni borç kartı": { adim: [kart("05.11", 6, 2000, "20.11"), ...SON], bekle: [[0, 0, 4000, 7000], [12000, 7000]] },
  "faturanın kartı": { adim: [taksitliFatura("05.11", 12000, 6, "20.11"), ...SON], bekle: [[0, 0, 4000, 7000], [12000, 7000]] },
  "yalnız açılır, bölünmez": { adim: [...MB, karttan("08.12", 0, 4000), kartiKapat("20.12", 0), ac("12.01")], bekle: [[0, 2000, 8000, 8000], [12000, 8000]] },
  "para cariden alınmış": { adim: [...MB, tahsilat("08.12", 4000), kartiKapat("20.12", 0), ac("12.01"), dagit("12.01", 0, 4, "20.02"), tahsilat("15.01", 1000)], bekle: [[0, 0, 4000, 7000], [12000, 7000]] },
  "ikinci kart açık": { adim: [...MB, ...SON.slice(0, 2), fatura("21.12", 600, "20.03"), borcKarti("22.12", "22.12", 600, 2, "10.04"), ...SON.slice(2)], bekle: [[0, 0, 4600, 7600], [12000, 7000], [600, 600]] },
  "2.000'i şüpheli": { adim: [...MB, karttan("08.12", 0, 4000), supheli("10.12", 2000), kartiKapat("20.12", 0), ac("12.01"), dagit("12.01", 0, 4, "20.02")], bekle: [[null, null, null, 8000], null] },
};
const KAPALI = [...MB, karttan("08.12", 0, 4000), kartiKapat("20.12", 0)];
const sayi = r => [r.gecikmis, r.bakiye, ...r.kartlar.map(k => `${k.toplam}/${k.kalan}/${k.satirlar.join(" ")}`)];

describe("2.5.8 — geçen yıl kapatılmış kart yeni yılda açılır (devirli = devirsiz)", { timeout: 600_000 }, () => {
  const r = {};
  before(async () => {
    const sonra = devirli => async ({ p, O, dosya, s, side, company }) => {
      const ek = {};
      const iste = (ad, govde, method = "put") => p.api[method](p.w(`plans/${O[ad].k[0]}`), govde);
      if (devirli) ek.acikKart = [await iste("mevcut borç kartı", { total: "11000" }), await iste("yeni borç kartı", { total: "11000" }), await iste("yeni borç kartı", undefined, "del")].map(x => x.status);
      ek.birlikte = await iste("tutarla birlikte açılmaz", { status: "active", total: "11000" });
      const db = new DatabaseSync(dosya);
      db.prepare("UPDATE plans SET close_rule = '2.4.9' WHERE id = ?").run(O["kalanı düşülmüş kart"].k[0]);
      db.close();
      ek.dusulmus = await iste("kalanı düşülmüş kart", { status: "active" });
      const db2 = new DatabaseSync(dosya);
      db2.prepare("UPDATE plans SET close_rule = '' WHERE id = ?").run(O["kalanı düşülmüş kart"].k[0]);
      db2.close();
      // Aralık 2027'de yeniden kapatılır; ikinci devirden sonra yine açılır.
      s.gun("2027-12-20");
      await p.ok("Kapat", iste("yeni borç kartı", { status: "closed" }));
      s.gun("2028-01-05");
      if (devirli) await devret(side.api, company, "2027-12-31");
      else await p.kilit("2027-12-31");
      ek.ikinciAc = (await iste("yeni borç kartı", { status: "active" })).status;
      ek.ikinci = await gorunum(p, O, { raporlu: false });
      await p.mutabakat("ikinci yıl");
      return ek;
    };
    const hucreler = { ...H, "tutarla birlikte açılmaz": { adim: KAPALI }, "kalanı düşülmüş kart": { adim: KAPALI } };
    for (const devirli of [false, true]) r[devirli] = await kos({ devirli, hucreler, okumalar: [OCAK, SUBAT, MAYIS], raporlu: false, sonra: sonra(devirli) });
  });
  for (const devirli of [false, true]) for (const [ad, { bekle: [genel, ...kartlar] }] of Object.entries(H)) it(`${ad} — ${devirli ? `${DEVIR_GUNU} günü devredilmiş` : "devredilmemiş"}`, () => {
    const [ocak, subat, mayis] = [OCAK, SUBAT, MAYIS].map(gun => r[devirli][gun][ad]);
    assert.deepEqual([ocak.gecikmis, subat.gecikmis, mayis.gecikmis, mayis.bakiye].map((x, i) => (genel[i] === null ? null : x / 100)), genel, "20.01, 20.02, 12.05 Gecikmiş Borç, bakiye");
    kartlar.forEach((beklenen, i) => beklenen && assert.deepEqual([mayis.kartlar[i].toplam, mayis.kartlar[i].kalan].map(x => x / 100), beklenen, "kart [Toplam, Kalan]"));
  });
  it("her hücrede her taksit, Gecikmiş ve bakiye devredilmemiş ikiziyle aynı; ikinci devirden sonra da", () => {
    for (const ad of Object.keys(H)) {
      for (const gun of [OCAK, SUBAT, MAYIS]) assert.deepEqual(sayi(r.true[gun][ad]), sayi(r.false[gun][ad]), `${ad} ${gun}`);
      assert.deepEqual(sayi(r.true.ek.ikinci[ad]), sayi(r.false.ek.ikinci[ad]), `${ad} ikinci devir`);
    }
    assert.deepEqual([r.true.ek.ikinciAc, r.false.ek.ikinciAc], [200, 200]);
  });
  it("devirden sonra: açılan kartın tutarı değişmez, kart silinmez; tutarla birlikte açılmaz; kalanı düşülmüş eski kart kapalı kalır", () => {
    const { acikKart, birlikte, dusulmus } = r.true.ek;
    assert.deepEqual(acikKart, [409, 409, 409]);
    for (const red of [birlikte, dusulmus]) {
      assert.equal(red.status, 409);
      assert.match(red.data?.error || red.error, /yıl sonu devriyle arşive ayrıldı/);
    }
  });
});

describe("2.5.8 — yeni yılda açılan kart: Devri Yenile ve Devri Geri Al", { timeout: 600_000 }, () => {
  it("Devri Yenile'den sonra açık kart ve sayılar aynı; Devri Geri Al'dan sonra kart kapalı döner ve yine açılır", async () => {
    const hucreler = { A: { adim: [...MB, ...SON] }, B: { adim: [kart("05.11", 6, 2000, "20.11"), ...SON] } };
    let oku;
    const sonuc = await kos({
      devirli: true, hucreler, okumalar: [OCAK], raporlu: false,
      sonra: async ({ p, O, side, company }) => {
        oku = () => gorunum(p, O, { raporlu: false });
        const is = await bitir(side.api, await yenileBaslat(side.api, company));
        const yenilenmis = await oku();
        await p.mutabakat("Devri Yenile");
        const { job: geriIs } = await geriAl(side.api, { company, code: side.server.app.companies.get(company).code });
        const eski = await oku();
        const durum = [];
        for (const o of Object.values(O)) durum.push((await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`)))).status, (await p.api.put(p.w(`plans/${o.k[0]}`), { status: "active" })).status);
        return { is, yenilenmis, geriIs, eski, durum };
      },
    });
    const { is, yenilenmis, geriIs, eski, durum } = sonuc.ek;
    assert.equal(is.state, "done", JSON.stringify(is.nedenler || is.error || ""));
    for (const no of ["A", "B"]) assert.deepEqual(sayi(yenilenmis[no]), sayi(sonuc[OCAK][no]), `Devri Yenile ${no}`);
    assert.equal(geriIs.state, "done", JSON.stringify(geriIs.nedenler || geriIs.error || ""));
    for (const no of ["A", "B"]) assert.deepEqual([eski[no].bakiye, eski[no].kartlar[0].kalan], [800000, 800000], `Devri Geri Al ${no}`);
    assert.deepEqual(durum, ["closed", 200, "closed", 200]);
  });
});
