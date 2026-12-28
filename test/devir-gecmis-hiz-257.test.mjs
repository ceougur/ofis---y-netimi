// 2.5.7 P1 — devrin geçmişi toplu okunur: satışı alışıyla netleşmiş cari sayısı arttıkça Açık Faturalar'ın veri tabanı sorgusu artmaz (S-256-1 = A bütün netleşmiş carilerin geçmişini okutur).
// ESKİ KODDA KIRMIZI (P1'in ilk hâli): cari başına üç ek sorgu — 1.500 caride rapor 50 ms yerine 1,5 sn. Süre değil sorgu sayılır (makineye bağlı değil).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Geçmişi hiç okumayan (satır sayısı yarıya iner) → satır sayısı; ilk okumayı bellekte tutup yazımdan sonra cari cari okuyan → tahsilat sonrası sınama.
import assert from "node:assert/strict";
import { StatementSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { devret } from "./fixtures/ikiz-255-ortak.mjs";
import { acik, islemler, saat } from "./fixtures/para-254-ortak.mjs";

const asil = { get: StatementSync.prototype.get, all: StatementSync.prototype.all };
let sayi = 0;

describe("netleşmiş carilerin geçmişi toplu okunur", () => {
  const r = {};
  before(async () => {
    for (const ad of ["get", "all"]) StatementSync.prototype[ad] = function (...args) {
      sayi += 1;
      return asil[ad].apply(this, args);
    };
    for (const adet of [3, 15]) {
      const s = saat("2026-12-05");
      const side = await boot({ now: s.now });
      try {
        const company = (await side.api.post("/api/companies", { name: "Hız Şirketi" })).data.company.id;
        const p = islemler(side.api, company);
        const cariler = [];
        for (let i = 0; i < adet; i += 1) {
          const C = await p.cari(`Cari ${i + 1}`, "both");
          await p.fatura(C, "2026-12-05", 4, acik, { fiyat: 100 });
          await p.fatura(C, "2026-12-05", 1, acik, { kind: "purchase", fiyat: 150 });
          cariler.push(C);
        }
        s.gun("2027-01-05");
        await devret(side.api, company, "2026-12-31");
        const olc = async () => {
          sayi = 0;
          const { rows } = await p.rapor("acik-faturalar");
          return { satir: rows.length, sorgu: sayi };
        };
        await olc();
        const ikinci = await olc();
        await p.kayit(cariler[0], "in", 50, "2027-01-05");
        r[adet] = { ikinci, yazim: await olc() };
      } finally {
        await side.server.close();
      }
    }
  }, { timeout: 100_000 });
  after(() => Object.assign(StatementSync.prototype, asil));
  it("her carinin satışı ve alışı ayrı satır", () => {
    for (const adet of [3, 15]) assert.deepEqual([r[adet].ikinci.satir, r[adet].yazim.satir], [adet * 2, adet * 2]);
  });
  for (const [an, ad] of [["ikinci", "ikinci açılışta"], ["yazim", "tahsilattan sonraki açılışta"]]) {
    it(`sorgu sayısı cari sayısıyla artmaz — ${ad}`, () => assert.equal(r[15][an].sorgu, r[3][an].sorgu));
  }
});
