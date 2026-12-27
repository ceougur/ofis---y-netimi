// 2.5.7 P5 — Küçük görünüm maddeleri (plan §4).
//   D13  Vergi Ödemesi'nde "Diğer Vergi"nin yanında 360 toplamı "Ödenecek" diye yazılmaz · D15 Kasa'daki Vergi Ödemesi satırında ✎ yok (sunucu tax: true) · D17 sayfa düğmesi tablodaki
//   sayıyı yazar.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { boot, must } from "./banka-210-ortak.mjs";

const W = "/api/workspace";
const kaynak = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8");
/** Kaynaktaki iki yazı arasını (ikincisi dahil) çalıştırır, istenen adları döndürür. */
const parca = (dosya, bas, son, adlar, ortam = {}) => {
  const metin = kaynak(dosya);
  const at = metin.indexOf(bas);
  const end = metin.indexOf(son, at);
  assert.ok(at >= 0 && end > at, `${dosya}: ${bas} bulunamadı`);
  return vm.runInNewContext(`(() => { ${metin.slice(at, end + son.length)}\nreturn { ${adlar} }; })()`, ortam);
};

describe("2.5.7 — küçük görünüm maddeleri", () => {
  let ctx;
  let api;
  before(async () => {
    ctx = await boot({ now: { time: "2026-10-08T12:00:00+03:00", fixed: true } });
    api = ctx.api;
  });
  after(() => ctx?.server.close());

  it("D13: KDV kendi borcunu, Diğer Vergi bütün vergilerin toplamını söyler", () => {
    const { typeLabel } = parca("hof-tax.js", "  const typeLabel = ", ";\n", "typeLabel", { money: value => `₺${value}` });
    assert.equal(typeLabel({ value: "kdv", label: "KDV" }, 825), "KDV (Ödenecek ₺825)");
    assert.equal(typeLabel({ value: "other", label: "Diğer Vergi" }, 825), "Diğer Vergi (Bütün Vergiler Toplamı ₺825)");
  });

  it("D15: Kasa'da Vergi Ödemesi satırı işaretli gelir (✎ çizilmez, × kalır); öbür satır bugünkü gibi", async () => {
    await must("kasa giriş", api.post(`${W}/cash`, { kind: "in", amount: "1.000", description: "Gelir", date: "2026-10-08" }));
    await must("vergi", api.post(`${W}/tax/payments`, { way: "cash", taxType: "kdv", amount: "100", date: "2026-10-08", exceedOk: true }));
    const { entries } = await must("kasa", api.get(`${W}/cash`));
    assert.deepEqual(entries.map(entry => [entry.kind, entry.editable, entry.tax === true]), [["in", true, false], ["out", true, true]]);
    assert.match(kaynak("hof-workspace.js"), /\$\{entry\.tax \? "" : `\$\{payment \? "" : `<button type="button" class="hof-mini" data-edit=/);
  });

  it("D17: programda eklenen kayıt sayfa düğmesinin sayısına girer (dosyada 2, tabloda 3)", async () => {
    const rows = [["Dosya No", "Ad"], ["2026/1", "Kayıt Bir"], ["2026/2", "Kayıt İki"]];
    const hazir = await must("yükle", api.post(`${W}/dataset/stage`, { kind: "excel", fileName: "liste.xlsx", sheets: [{ name: "Liste", matrix: rows, start: { r: 0, c: 0 } }] }));
    await must("uygula", api.post(`${W}/dataset/commit`, { stageId: hazir.stageId, mode: "initial", confirm: true }));
    await must("yeni kayıt", api.post(`${W}/records`, { values: { "Dosya No": "2026/3", Ad: "Kayıt Üç" }, sheet: "Liste" }));
    const { sessions } = await must("sayfalar", api.get(`${W}/sessions`));
    const sayfa = sessions.find(item => item.current);
    assert.deepEqual([sayfa.rowCount, sayfa.recordCount], [2, 1], "ön koşul");
    const satirlar = (await api.client.get(`/api/trpc/sheets.getRows?input=${encodeURIComponent(JSON.stringify({ json: {} }))}`)).data.result.data.json.rows;
    const { meta } = parca("hof-sessions.js", "  const meta = item =>", '.join(" · ");', "meta", { number: String });
    assert.equal(satirlar.length, 3, "tablodaki kayıt");
    assert.equal(meta(sayfa), "3 kayıt (1 yeni)");
    assert.equal(meta({ rowCount: 2, recordCount: 0, linked: true }), "2 kayıt · Sheets'e bağlı");
  });
});
