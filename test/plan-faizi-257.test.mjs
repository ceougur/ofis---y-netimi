// 2.5.7 P5 — B7 (plan §4): planlı kredi taksitinin faizi Nakit Akış'ta, Banka Nakit Akış Raporu'nda, Vade Takip'te ve zilde tutarın içindedir (bankadan çıkacak toplam). Beklenen tutar elle:
// 500,00 + 77,25 = 577,25; Gerçekleştir'in bankadan çektiğiyle aynı.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { BANK, bootBank, must, openAccount } from "./banka-210-hesap-ortak.mjs";

const W = "/api/workspace";

describe("2.5.7 — planlı kredi taksitinin faizi tahminlerde", () => {
  let ctx;
  let api;
  let banka;
  let kredi;
  before(async () => {
    ctx = await bootBank();
    api = ctx.api;
    banka = await openAccount(api, { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", opening: { date: "2026-10-01", amount: "10.000", confirmed: true } });
    kredi = await openAccount(api, { bankName: "Ziraat Bankası", name: "Taşıt Kredisi", kind: "loan", opening: { date: "2026-10-01", amount: "5.000", confirmed: true } });
  });
  after(() => ctx.server.close());

  it("B7: dört ekran da 577,25 yazar; faizsiz plan, transfer ve öbür türler bugünkü tutarıyla", async () => {
    const plan = body => must(body.kind, api.post(`${BANK}/plans`, { plannedDate: "2026-10-08", ...body }));
    const taksit = await plan({ kind: "loan_repay", accountId: banka.id, loanAccountId: kredi.id, amount: "500", interestAmount: "77,25", description: "Taksit" });
    await plan({ kind: "loan_repay", accountId: banka.id, loanAccountId: kredi.id, amount: "300", description: "Faizsiz" });
    await plan({ kind: "interest_out", accountId: banka.id, amount: "100", taxAmount: "5", description: "Faiz" });
    await plan({ kind: "other_out", accountId: banka.id, amount: "40", description: "Diğer" });
    const beklenen = [40, 105, 300, 577.25];
    const sirali = list => list.map(item => item.amount).sort((a, b) => a - b);
    const zil = (await must("zil", api.get(`${W}/dues`))).items.filter(item => item.source === "bank");
    assert.deepEqual(sirali(zil), beklenen, "zil / Tahsilat Takvimi");
    assert.deepEqual(zil.map(item => item.label).sort(), [
      "Planlı Diğer Gider · Diğer",
      "Planlı Faiz Gideri (BSMV / KKDF 5,00 TL Dahil) · Faiz",
      "Planlı Kredi Geri Ödemesi (Faiz 77,25 TL Dahil) · Taksit",
      "Planlı Kredi Geri Ödemesi · Faizsiz",
    ]);
    const vade = await must("vade takip", api.get(`${W}/overview/vade-takip?preset=open&sources=bank`));
    assert.deepEqual(sirali(vade.items || vade.rows), beklenen, "Vade Takip");
    const akis = await must("nakit akış", api.get(`${W}/overview/nakit-akisi?preset=next90&table=0`));
    const metin = JSON.stringify(akis);
    assert.ok(metin.includes("577.25"), "Nakit Akış");
    const rapor = await must("banka nakit akış", api.get(`${W}/report-center/banka-nakit-akis?preset=all`));
    assert.ok(JSON.stringify(rapor).includes("1.022,25"), "Banka Nakit Akış: 577,25 + 300 + 105 + 40");
    // Tahmin = gerçekleşen: bankadan çıkan aynı tutar.
    const oncesi = (await must("hesap", api.get(`${BANK}/accounts/${banka.id}`))).balanceMinor;
    await must("gerçekleştir", api.post(`${BANK}/plans/${taksit.id}/execute`, {}));
    assert.equal(oncesi - (await must("hesap", api.get(`${BANK}/accounts/${banka.id}`))).balanceMinor, 57725);
  });
});
