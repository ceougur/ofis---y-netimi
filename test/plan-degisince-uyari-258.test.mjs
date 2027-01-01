// 2.5.8 (G24; S-255-10 = B, S235 = B) — taksitlerine elle dokunulmuş açık fatura kartı: fatura ayrıntısı en erken vadeyi (plan.handSet) taşır; Düzenle'de elle verilenler yalnız ödeme planı / müşteri değişince ya da
// fatura tarihi o vadenin ilerisine alınınca gider. Penceredeki cümle test/e2e/senaryo-dkfix-250.mjs'te okunur (F–H adımları). Beklenenler ELLE.
// DERS 59: her kartta işaret veren kod "dokunulmamış" satırında, işareti Düzenle'nin kapalı olduğu belgede de veren kod "tahsilatlı" satırında düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { islemler, saat } from "./fixtures/para-254-ortak.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const belge = (C, o = {}) => ({
  kind: "sale", accountId: C, issueDate: o.gun || "2026-12-05", note: o.not || "", lines: [{ name: "Hizmet", qty: 1, unitPrice: o.tutar || 900, discountRate: 0, vatRate: 0 }], force: true, cashForce: true, similarOk: true,
  payment: { cash: o.pesin ? [{ amount: String(o.pesin), method: "cash" }] : [], cheques: [], endorse: [], rest: o.acik ? "open" : "installments", ...(o.acik ? {} : { installments: { count: o.adet || 3, firstDue: o.ilk || "2027-01-12", everyMonths: o.ara || 1 } }) },
});
describe("2.5.8 — elle verilen vade ve açıklama: hangi değişiklikte gider", () => {
  let side, p, s;
  before(async () => {
    s = saat("2026-12-05");
    side = await boot({ now: s.now });
    p = islemler(side.api, (await side.api.post("/api/companies", { name: "Uyarı" })).data.company.id);
  });
  after(() => side.server.close());
  const oku = async id => p.ok("fatura", p.api.get(p.w(`invoices/${id}`)));
  const kart = async id => { const { plan } = await oku(id); return plan ? (await p.ok("kart", p.api.get(p.w(`plans/${plan.id}`)))).items.map(item => `${item.dueDate} ${item.amount}${item.note ? ` ${item.note}` : ""}`).join(" | ") : "yok"; };
  let sira = 0;
  const kur = async (degisen = { dueDate: "2027-02-25", amount: "300", note: "söz verdi" }) => {
    const C = await p.cari(`Müşteri ${(sira += 1)}`);
    const { id } = await p.ok("fatura", p.api.post(p.w("invoices"), belge(C)));
    const { plan } = await oku(id);
    const items = (await p.ok("kart", p.api.get(p.w(`plans/${plan.id}`)))).items;
    if (degisen) await p.ok("taksit", p.api.put(p.w(`plans/${plan.id}/items/${items[1].id}`), degisen));
    return { C, id, planId: plan.id };
  };
  it("işaret: dokunulmamış kartta yok; vade, yalnız açıklama ya da yalnız tutar değişince en erken vade", async () => {
    assert.equal((await oku((await kur(null)).id)).plan.handSet, undefined, "dokunulmamış");
    assert.equal((await oku((await kur()).id)).plan.handSet, "2027-01-12", "vade ve açıklama");
    assert.equal((await oku((await kur({ note: "söz verdi" })).id)).plan.handSet, "2027-01-12", "yalnız açıklama");
    assert.equal((await oku((await kur({ amount: "200" })).id)).plan.handSet, "2027-01-12", "yalnız tutar");
    assert.equal((await oku((await kur({ dueDate: "2026-12-06" })).id)).plan.handSet, "2026-12-06", "öne alınan vade en erkendir");
  });
  it("işaret: Düzenle'nin kapalı olduğu (tahsilatlı) ve kapatılmış kartta yok", async () => {
    const a = await kur();
    await p.karttan(a.C, 100, "2026-12-05", a.planId);
    assert.equal((await oku(a.id)).plan.handSet, undefined, "tahsilatlı");
    const b = await kur();
    await p.ok("Kartı Kapat", p.api.put(p.w(`plans/${b.planId}`), { status: "closed" }));
    assert.equal((await oku(b.id)).plan.handSet, undefined, "kapatılmış");
  });
  const DURUR = "2027-01-12 300 | 2027-02-25 300 söz verdi | 2027-03-12 300";
  const SATIR = {
    "hiçbir şey": [{}, DURUR],
    "yalnız fatura notu": [{ not: "yeni" }, DURUR],
    "yalnız tutar 960": [{ tutar: 960 }, "2027-01-12 300 | 2027-02-25 300 söz verdi | 2027-03-12 360"],
    "yalnız peşin 100": [{ pesin: 100 }, "2027-01-12 300 | 2027-02-25 300 söz verdi | 2027-03-12 200"],
    "taksit sayısı 4": [{ adet: 4 }, "2027-01-12 225 | 2027-02-12 225 | 2027-03-12 225 | 2027-04-12 225"],
    "ilk vade 20.01": [{ ilk: "2027-01-20" }, "2027-01-20 300 | 2027-02-20 300 | 2027-03-20 300"],
    "aralık 2 ay": [{ ara: 2 }, "2027-01-12 300 | 2027-03-12 300 | 2027-05-12 300"],
    "Açık Hesap": [{ acik: true }, "yok"],
  };
  for (const [ad, [degisen, beklenen]] of Object.entries(SATIR)) it(`Düzenle — ${ad}: ${beklenen === "yok" ? "kart kalkar" : beklenen}`, async () => {
    const { C, id } = await kur();
    await p.ok("Düzenle", p.api.post(p.w(`invoices/${id}/edit`), belge(C, degisen)));
    assert.equal(await kart(id), beklenen);
  });
  it("Düzenle — fatura tarihi öne alınmış vadenin ilerisine alınır: taksitler yeniden bölünür", async () => {
    const { C, id } = await kur({ dueDate: "2026-12-06", note: "erken" });
    s.gun("2026-12-08");
    await p.ok("Düzenle", p.api.post(p.w(`invoices/${id}/edit`), belge(C, { gun: "2026-12-08" })));
    assert.equal(await kart(id), "2027-01-12 300 | 2027-02-12 300 | 2027-03-12 300");
  });
});
