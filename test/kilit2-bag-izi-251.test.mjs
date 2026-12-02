// 2.5.1 KİLİT PAKETİ TUR 2 — BM (d) (2.5.0 KARARI (3) 2B-S2 / 28 = A, AYNEN: "kilitli (ya da devredilmiş) dönemde bağsız ödemeyle kapanmış kalem, kilitten sonraki bağla yeniden açılmaz; bağ bağsız
// ödeme gibi dağılır ve program bunu kayıtta yazar"; BAŞ MİMAR KARARI 28.11 00:40 UTC (d): "bağın kesilen kısmının yalnız paranın gittiği faturanın kapatanlarında görünmesi — madde 28 'program bunu
// KAYITTA yazar' der → TUR 2: tahsilat hareketinde ve bağlanan faturanın kartında da kısa not"). Programın KENDİ yanıtından (ders 3): fatura kartı (GET fatura) `lockCuts`, cari kartı (GET cari)
// hareketin `lockCut`'u. Beklenen tutarlar ELLE, karardan (test/fixtures/kilit-siniflar.mjs sınıfları): a — bağ 128,00'in TAMAMI faturaya yazılamaz (fatura kilitli dönemde tam kapanmış);
// cb — bağ 150'nin 100'ü (kilit anında açık 50); c2 — iki bağ 30 + 30, ikincinin 10'u; ck (bağ 30 < açık 50) ve z (hiç kapanmamış) — kesinti YOK, not YOK; kilit yokken hiçbirinde not yok.
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: yanıtlarda `lockCuts` / `lockCut` yok.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { buildClasses } from "./fixtures/kilit-siniflar.mjs";

async function world(lock) {
  const ctx = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
  const ids = await buildClasses({ api: ctx.api, must, clock: iso => ctx.server.clock.set(iso), lock });
  return { ctx, ids };
}
const cutsOfInvoice = async (w, key) => ((await must(key, w.ctx.api.get(`/api/workspace/invoices/${w.ids[key]}`))).lockCuts || []).map(row => [row.id, row.date, Math.round(row.amount * 100)]);
const cutOfEntry = async (w, party, entry) => {
  const detail = await must(party, w.ctx.api.get(`/api/workspace/accounts/${w.ids[party]}`));
  const row = detail.entries.find(item => item.id === w.ids[entry]);
  assert.ok(row, `${entry} cari kartında`);
  return Math.round((Number(row.lockCut) || 0) * 100);
};

describe("BM (d) — kilit sınırıyla kesilen bağ tahsilat hareketinde ve bağlanan faturanın kartında yazılır", () => {
  let w;
  before(async () => {
    w = await world(true);
  });
  after(() => w?.ctx.server.close());
  for (const [key, invoice, entries] of [
    ["a", "a_f1", [["a_b", 12800]]],
    ["cb", "cb_f", [["cb_b", 10000]]],
    ["c2", "c2_f", [["c2_b1", 0], ["c2_b2", 1000]]],
    ["e", "e_p1", [["e_b", 12800]]],
  ]) {
    it(`${key}: fatura kartında kesilen tutar(lar) ve hareketlerin notu`, async () => {
      const want = entries.filter(([, minor]) => minor > 0).map(([entry, minor]) => [w.ids[entry], "2027-01-06", minor]);
      assert.deepEqual(await cutsOfInvoice(w, invoice), want, `${invoice} lockCuts`);
      for (const [entry, minor] of entries) assert.equal(await cutOfEntry(w, key, entry), minor, `${entry} lockCut`);
    });
  }
  for (const [key, invoice, entry] of [["ck", "ck_f", "ck_b"], ["z", "z_f", "z_b"], ["b", "b_g1", "b_b"]]) {
    it(`${key}: ${key === "b" ? "kesinti var (iadesiz — bağ faturada yer bulamaz)" : "kesinti yok → not yok"}`, async () => {
      const cuts = await cutsOfInvoice(w, invoice);
      const cut = await cutOfEntry(w, key, entry);
      // b (iadesiz): kilit anında G-1 bağsız tahsilatla tam kapanmış → bağ 128,00'in tamamı kesilir (karar 28 = A; sayılar fikstürün EXPECTED.b'siyle tutarlı: 172 / 800).
      if (key === "b") assert.deepEqual([cuts.map(row => row[2]), cut], [[12800], 12800]);
      else assert.deepEqual([cuts, cut], [[], 0]);
    });
  }
});

describe("BM (d) — kilit yokken not yok (bağ önceliği; karar (2))", () => {
  let w;
  before(async () => {
    w = await world(false);
  });
  after(() => w?.ctx.server.close());
  it("a / cb / c2 / e: lockCuts boş, hareketlerde lockCut yok", async () => {
    for (const [invoice, party, entry] of [["a_f1", "a", "a_b"], ["cb_f", "cb", "cb_b"], ["c2_f", "c2", "c2_b2"], ["e_p1", "e", "e_b"]]) {
      assert.deepEqual(await cutsOfInvoice(w, invoice), [], invoice);
      assert.equal(await cutOfEntry(w, party, entry), 0, entry);
    }
  });
});
