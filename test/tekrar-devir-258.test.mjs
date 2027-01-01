// 2.5.8 (S-258-94 = A) — yıl devrinden sonra Tekrarla açık fatura: geçen yılın faturası arşivdedir, tekrar yeni yılda da sürer. Beklenen: devredilen şirketin taslakları devredilmeyeninkiyle
// (ikiz) gün, tutar ve kalem olarak aynıdır. 2.5.7'de devirden sonra tekrar sessizce dururdu (taslak gelmez, kayıt açık kalırdı).
import assert from "node:assert/strict";
import { renameSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { devret, sorgu } from "./fixtures/ikiz-255-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

/** Bir şirket: fatura yaz, Tekrarla, günü gelince taslakları oku. Saat yalnız ileri gider. */
async function ofis(is) {
  const s = saat("2026-09-01");
  const side = await boot({ now: s.now });
  try {
    const company = (await side.api.post("/api/companies", { name: "Tekrar" })).data.company.id;
    const p = islemler(side.api, company);
    const o = {
      p, side, company, gun: gun => s.gun(gun),
      devret: cutoff => devret(side.api, company, cutoff),
      tekrarla: (id, ek = {}) => p.ok("Tekrarla", p.api.post(p.w(`invoices/${id}/repeat`), { everyMonths: 1, ...ek })),
      meta: () => p.ok("meta", p.api.get(p.w("invoices/meta"))),
      belge: id => p.ok("belge", p.api.get(p.w(`invoices/${id}`))),
      /** Taslaklar sekmesi: { cari adı: ["gün tutar | kalem adet × fiyat [ürün]"] }. */
      taslaklar: async () => {
        const meta = await o.meta();
        const { invoices } = await p.ok("faturalar", p.api.get(p.w("invoices?status=draft&limit=200")));
        const sonuc = {};
        for (const row of invoices) {
          const d = await o.belge(row.id);
          (sonuc[row.accountName] ||= []).push(`${d.issueDate} ${d.tryPayable} | ${d.lines.map(l => `${l.name} ${l.qty} × ${l.unitPrice}${l.itemId ? " [ürün]" : ""}`).join(", ")}`);
          (o.taslakNo ||= {})[`${row.accountName} ${d.issueDate}`] = row.id;
        }
        for (const list of Object.values(sonuc)) list.sort();
        return { sonuc, meta };
      },
      arsiv: yil => path.join(side.server.app.context.companies.archiveDirFor(side.server.app.context.companies.get(company), yil), "destekofis.sqlite"),
      tekrarlar: () => sorgu(liveOf(side, company), "SELECT next_date AS gun, active, made FROM invoice_repeats ORDER BY created_at, rowid"),
    };
    return await is(o);
  } finally {
    await side.server.close();
  }
}
const YIL_SONU = "2027-01-05";

describe("Yıl devrinden sonra tekrarlayan fatura (S-258-94)", { concurrency: false }, () => {
  it("devredilen şirkette kira, alış, stok kalemli ve bitiş tarihli tekrarlar devredilmeyendeki gibi sürer", async () => {
    const yurut = devirli => ofis(async o => {
      const { p } = o;
      o.gun("2026-12-10");
      const [kira, satici, market, biten] = [await p.cari("Kiracı"), await p.cari("Satıcı", "supplier"), await p.cari("Market"), await p.cari("Biten")];
      const urun = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Defter", unit: "Adet", unitPrice: "100", openingQty: "1000", openingCash: false, openingDate: "2026-09-01" }))).id;
      await o.tekrarla((await p.fatura(kira, "2026-12-10", 1, { rest: "open" }, { fiyat: 5000 })).id);
      await o.tekrarla((await p.fatura(biten, "2026-12-10", 1, { rest: "open" }, { fiyat: 300 })).id, { untilDate: "2027-01-31" });
      await o.tekrarla((await p.fatura(satici, "2026-12-10", 2, { rest: "open" }, { fiyat: 600, kind: "purchase" })).id);
      const stoklu = await p.ok("stoklu fatura", p.api.post(p.w("invoices"), { kind: "sale", accountId: market, issueDate: "2026-12-10", lines: [{ itemId: urun, name: "Defter", unit: "Adet", qty: 2, unitPrice: 250, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
      await o.tekrarla(stoklu.id);
      o.gun(YIL_SONU);
      if (devirli) await o.devret();
      const okunan = {};
      for (const gun of ["2027-01-10", "2027-02-10", "2027-03-10"]) {
        o.gun(gun);
        const { sonuc, meta } = await o.taslaklar();
        okunan[gun] = { sonuc, hazirlanan: meta.repeated, duran: meta.repeatStopped || 0, okunamayan: meta.repeatUnread || "" };
      }
      return { okunan, tekrarlar: o.tekrarlar(), bakiye: (await p.ok("cari", p.api.get(p.w(`accounts/${kira}`)))).totals.balance };
    });
    const beklenen = n => ({
      Kiracı: ["2027-01-10", "2027-02-10", "2027-03-10"].slice(0, n).map(gun => `${gun} 5000 | Hizmet 1 × 5000`),
      Satıcı: ["2027-01-10", "2027-02-10", "2027-03-10"].slice(0, n).map(gun => `${gun} 1200 | Hizmet 2 × 600`),
      Market: ["2027-01-10", "2027-02-10", "2027-03-10"].slice(0, n).map(gun => `${gun} 500 | Defter 2 × 250 [ürün]`),
      Biten: ["2027-01-10 300 | Hizmet 1 × 300"],
    });
    const devirsiz = await yurut(false);
    const devirli = await yurut(true);
    assert.deepEqual(devirsiz.okunan["2027-03-10"].sonuc, beklenen(3), "devredilmeyen");
    for (const [n, gun] of [[1, "2027-01-10"], [2, "2027-02-10"], [3, "2027-03-10"]]) assert.deepEqual(devirli.okunan[gun], { sonuc: beklenen(n), hazirlanan: n === 1 ? 4 : 3, duran: 0, okunamayan: "" }, `devredilen ${gun}`);
    assert.deepEqual(devirli, devirsiz, "ikiz");
    assert.equal(devirli.bakiye, 5000, "taslak deftere işlemez");
  });

  it("program ancak Mart'ta açılırsa kaçan ayların taslakları birlikte gelir; gelen son belgeden durdurulur, yeniden Tekrarla eskisinin yerine geçer", async () => {
    await ofis(async o => {
      const { p } = o;
      o.gun("2026-12-10");
      const [a, b] = [await p.cari("Durdurulan"), await p.cari("Zamlanan")];
      for (const C of [a, b]) await o.tekrarla((await p.fatura(C, "2026-12-10", 1, { rest: "open" }, { fiyat: 1000 })).id);
      o.gun(YIL_SONU);
      await o.devret();
      o.gun("2027-03-12");
      const ilk = await o.taslaklar();
      const uc = ["2027-01-10", "2027-02-10", "2027-03-10"].map(gun => `${gun} 1000 | Hizmet 1 × 1000`);
      assert.deepEqual(ilk.sonuc, { Durdurulan: uc, Zamlanan: uc });
      assert.equal(ilk.meta.repeated, 6);
      // Tekrar, hazırladığı son belgede görünür (ilk taslakta değil); taslaktan durdurulur.
      const [ocak, mart] = [o.taslakNo["Durdurulan 2027-01-10"], o.taslakNo["Durdurulan 2027-03-10"]];
      assert.deepEqual([(await o.belge(ocak)).repeat, (await o.belge(ocak)).canRepeat], [null, false]);
      const son = await o.belge(mart);
      assert.deepEqual([son.repeat.nextDate, son.repeat.everyMonths, son.canRepeat], ["2027-04-10", 1, true]);
      const durdu = await p.ok("Tekrarı Durdur", p.api.post(p.w(`invoices/${mart}/repeat-stop`), {}));
      assert.deepEqual([durdu.repeat, durdu.canRepeat], [null, false]);
      // Zam: son taslak 1.200 ile kesilir, o faturada Tekrarla; eski tutarla ikinci taslak gelmez.
      const zamli = o.taslakNo["Zamlanan 2027-03-10"];
      const taslak = await o.belge(zamli);
      await p.ok("taslak kaydet", p.api.post(p.w(`invoices/${zamli}/issue`), { kind: "sale", accountId: b, issueDate: "2027-03-10", lines: [{ ...taslak.lines[0], unitPrice: 1200 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
      assert.equal((await o.belge(zamli)).repeat.nextDate, "2027-04-10");
      await o.tekrarla(zamli);
      assert.deepEqual(o.tekrarlar().map(row => row.active), [0, 0, 1], "açık tek tekrar kalır");
      o.gun("2027-04-10");
      const nisan = (await o.taslaklar()).sonuc;
      assert.deepEqual(nisan.Zamlanan, [...uc.slice(0, 2), "2027-04-10 1200 | Hizmet 1 × 1200"]);
      assert.deepEqual(nisan.Durdurulan, uc);
    });
  });

  it("arşiv dosyası yerinde değilse tekrar durmaz, bekler ve söylenir; arşiv gelince taslak hazırlanır. Ürünü silinmiş tekrar durur ve söylenir, öbürleri sürer", async () => {
    await ofis(async o => {
      const { p } = o;
      o.gun("2026-12-10");
      const [a, b] = [await p.cari("Süren"), await p.cari("Silinen")];
      await o.tekrarla((await p.fatura(a, "2026-12-10", 1, { rest: "open" }, { fiyat: 1000 })).id);
      const bakim = (await p.ok("hizmet", p.api.post(p.w("stock"), { name: "Bakım", unit: "Adet", kind: "service", salePrice: "700" }))).id;
      await o.tekrarla((await p.ok("fatura", p.api.post(p.w("invoices"), { kind: "sale", accountId: b, issueDate: "2026-12-10", lines: [{ itemId: bakim, name: "Bakım", unit: "Adet", qty: 1, unitPrice: 700, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }))).id);
      o.gun(YIL_SONU);
      await o.devret();
      await p.ok("ürün sil", p.api.del(p.w(`stock/${bakim}?force=1`)));
      const dosya = o.arsiv("2026");
      renameSync(dosya, `${dosya}.kenar`);
      try {
        o.gun("2027-01-10");
        const { sonuc, meta } = await o.taslaklar();
        assert.deepEqual([sonuc, meta.repeated, meta.repeatStopped, meta.repeatUnread], [{}, 0, undefined, "2026"]);
        assert.deepEqual(o.tekrarlar().map(row => [row.gun, row.active]), [["2027-01-10", 1], ["2027-01-10", 1]], "tekrarlar açık kalır");
      } finally {
        renameSync(`${dosya}.kenar`, dosya);
      }
      o.gun("2027-01-11");
      const { sonuc, meta } = await o.taslaklar();
      assert.deepEqual(sonuc, { Süren: ["2027-01-10 1000 | Hizmet 1 × 1000"] });
      assert.deepEqual([meta.repeated, meta.repeatStopped, meta.repeatUnread], [1, 1, undefined]);
      assert.deepEqual([(await o.meta()).repeatStopped, o.tekrarlar().map(row => row.active)], [undefined, [1, 0]], "duran tekrar bir kez söylenir");
    });
  });

  it("devirden önce hiç hazırlanmamış Aralık taslağı ön denetimde hazırlanır ve devri durdurur; kesilince devir geçer, ikinci yılın devrinden sonra da sürer", async () => {
    await ofis(async o => {
      const { p } = o;
      o.gun("2026-11-10");
      const C = await p.cari("Yıllık");
      await o.tekrarla((await p.fatura(C, "2026-11-10", 1, { rest: "open" }, { fiyat: 1000 })).id);
      o.gun(YIL_SONU);
      const ilk = await previewOf(o.side.api, { company: o.company });
      const taslak = ilk.result.onDenetim.durdurur.find(row => row.kod === "taslak-fatura");
      assert.match(taslak.neOldu, /Yıllık, 10\.12\.2026, 1\.000,00 TL/);
      const uyari = ilk.result.onDenetim.uyarir.find(row => row.kod === "tekrarlayan-sablon");
      assert.deepEqual([uyari.baslik, uyari.neOldu], ["Tekrarlayan Fatura Yeni Yılda Sürer", "1 fatura için Tekrarla açık."]);
      const { sonuc } = await o.taslaklar();
      assert.deepEqual(sonuc, { Yıllık: ["2026-12-10 1000 | Hizmet 1 × 1000"] });
      const kes = async (no, tutar) => {
        const d = await o.belge(no);
        return p.ok("taslak kaydet", p.api.post(p.w(`invoices/${no}/issue`), { kind: "sale", accountId: C, issueDate: d.issueDate, lines: [{ ...d.lines[0], unitPrice: tutar }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
      };
      await kes(o.taslakNo["Yıllık 2026-12-10"], 1000);
      await o.devret();
      // Yeni yılda yılda bir tekrar: Aralık 2027'de bir taslak; sonra 2027 de devredilir (asıl fatura iki arşiv geride).
      o.gun("2027-01-10");
      assert.deepEqual((await o.taslaklar()).sonuc, { Yıllık: ["2027-01-10 1000 | Hizmet 1 × 1000"] });
      await kes(o.taslakNo["Yıllık 2027-01-10"], 1000);
      await o.tekrarla(o.taslakNo["Yıllık 2027-01-10"], { everyMonths: 12 });
      o.gun("2028-01-05");
      const ikinci = await previewOf(o.side.api, { company: o.company, cutoff: "2027-12-31" });
      assert.deepEqual(ikinci.result.onDenetim.uyarir.filter(row => row.kod === "tekrarlayan-sablon").map(row => row.adet), [1]);
      await o.devret("2027-12-31");
      o.gun("2028-01-10");
      assert.deepEqual((await o.taslaklar()).sonuc, { Yıllık: ["2028-01-10 1000 | Hizmet 1 × 1000"] });
      o.gun("2029-01-05");
      await kes(o.taslakNo["Yıllık 2028-01-10"], 1000);
      const ucuncu = await previewOf(o.side.api, { company: o.company, cutoff: "2028-12-31" });
      assert.deepEqual(ucuncu.result.onDenetim.uyarir.filter(row => row.kod === "tekrarlayan-sablon").map(row => row.adet), [1], "asıl faturası bu dosyada olmayan tekrar da sayılır");
      await o.devret("2028-12-31");
      o.gun("2029-01-10");
      assert.deepEqual((await o.taslaklar()).sonuc, { Yıllık: ["2029-01-10 1000 | Hizmet 1 × 1000"] });
    });
  });
});
