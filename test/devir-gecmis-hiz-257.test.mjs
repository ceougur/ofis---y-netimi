// 2.5.7 P1 — devrin geçmişi toplu okunur: satışı alışıyla netleşmiş cari sayısı arttıkça Açık Faturalar'ın veri tabanı sorgusu artmaz (S-256-1 = A bütün netleşmiş carilerin geçmişini okutur).
// ESKİ KODDA KIRMIZI (P1'in ilk hâli): cari başına üç ek sorgu — 1.500 caride rapor 50 ms yerine 1,5 sn. Süre değil sorgu sayılır (makineye bağlı değil).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Geçmişi hiç okumayan (satır sayısı yarıya iner) → satır sayısı; ilk okumayı bellekte tutup yazımdan sonra cari cari okuyan → tahsilat sonrası sınama; toplu girdide geçmişi hiç okumayan → "aynı girdi" karşılaştırması.
// Verilen carilerin toplu girdisi (gider ödemesinin borç sırası) yalnız o carilerin geçmişini okur. ÖNCEKİ HÂLİNDE KIRMIZI: 2 cari için dosyadaki bütün geçmişler ayrıştırılır (işlem içinde her çağrıda).
import assert from "node:assert/strict";
import { DatabaseSync, StatementSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { createObligationInput } from "../server/lib/obligation-input.mjs";
import { HISTORY_READS } from "../server/lib/devir/history.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { boot } from "./banka-210-ortak.mjs";
import { liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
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
        const db = new DatabaseSync(liveOf(side, company), { readOnly: true });
        try {
          const girdi = createObligationInput({ store: { inTransaction: true, all: (sql, ...args) => db.prepare(sql).all(...args), get: (sql, ...args) => db.prepare(sql).get(...args) } });
          const oku = ids => {
            const once = HISTORY_READS.count;
            const sonuc = girdi.batchInputs("2027-01-05", ids ? { ids } : {});
            return { sonuc, okunan: HISTORY_READS.count - once };
          };
          const [hepsi, iki] = [oku(null), oku(cariler.slice(0, 2))];
          r[adet].toplu = { hepsi: hepsi.okunan, iki: iki.okunan, cari: [...iki.sonuc.keys()].sort(), istenen: cariler.slice(0, 2).sort(), ayni: cariler.slice(0, 2).map(id => [iki, hepsi].map(({ sonuc }) => ({ devir: Boolean(sonuc.get(id).devir), satirlar: sonuc.get(id).lines, kuyruk: buildObligations(sonuc.get(id)).items }))) };
        } finally {
          db.close();
        }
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
  it("iki carinin toplu girdisi yalnız o ikisinin geçmişini okur; borç sırası bütün carilerinkiyle aynı", () => {
    for (const adet of [3, 15]) {
      const { hepsi, iki, cari, istenen, ayni } = r[adet].toplu;
      assert.deepEqual({ hepsi, iki, cari }, { hepsi: adet, iki: 2, cari: istenen });
      for (const [a, b] of ayni) {
        assert.ok(a.devir && a.kuyruk.length, "geçmişi okunmuş girdi");
        assert.deepEqual(a, b);
      }
    }
  });
});
