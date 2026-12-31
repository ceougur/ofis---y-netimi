// 2.5.7 P5 — B7 (plan §4): planlı kredi taksitinin faizi Nakit Akış'ta, Banka Nakit Akış Raporu'nda, Vade Takip'te ve zilde tutarın içindedir (bankadan çıkacak toplam). Beklenen tutar elle:
// 500,00 + 77,25 = 577,25; Gerçekleştir'in bankadan çektiğiyle aynı.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, it } from "node:test";
import vm from "node:vm";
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

/** Ekranın kendi kodu (hof-bank.js): Planlı İşlemler listesinin eki ve Gerçekleştir penceresinin notu, verilen plan görünümüyle. */
function ekran(plan) {
  const src = readFileSync(new URL("../client/assets/hof-bank.js", import.meta.url), "utf8");
  const parca = (bas, son) => src.slice(src.indexOf(bas), src.indexOf(son, src.indexOf(bas)) + son.length);
  const kod = [
    'const PLAN_OUT = new Set(["fee", "interest_out", "other_out", "card_payment", "loan_repay", "transfer"]);',
    parca("  function plansHtml(state) {", "\n  }\n"),
    parca("  function previewMinor(value) {", "\n  }\n"),
    parca("  const previewPpm = value => {", "\n  };\n"),
    parca("  const planExtraNote = plan => {", "\n  };\n"),
    "({ satir: plansHtml({ plans: [plan] }), not: planExtraNote(plan) })",
  ].join("\n");
  const tl = minor => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(minor / 100);
  const { satir, not } = vm.runInNewContext(kod, { plan, HOF: { can: () => true }, TRANSFER_KINDS: new Set(["transfer"]), esc: String, td: (_, html) => `<td>${html}</td>`, dateText: String, fmt: tl, signed: minor => `${minor > 0 ? "+" : "−"}${tl(Math.abs(minor))}` });
  return [/data-plan-extra>([^<]*)</.exec(satir)?.[1] || "", not];
}

// 2.5.8 (S-258-42): BSMV Hariç masraf, stopajlı faiz geliri ve ücretli transfer de bankadan çıkacak / bankaya girecek tutarıyla. Beklenenler elle hesaplandı.
describe("2.5.8 — planlı banka işleminin tahmini, bankanın çektiği tutardır", () => {
  let ctx;
  let api;
  let ziraat;
  let garanti;
  const acilis = { date: "2026-10-01", amount: "10.000", confirmed: true };
  before(async () => {
    ctx = await bootBank();
    api = ctx.api;
    ziraat = await openAccount(api, { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", opening: acilis });
    garanti = await openAccount(api, { bankName: "Garanti BBVA", name: "Vadesiz", kind: "demand", opening: acilis });
  });
  after(() => ctx.server.close());
  // Düşen bir hücrenin planı sonrakine taşmasın.
  beforeEach(async () => {
    for (const plan of (await must("liste", api.get(`${BANK}/plans`))).plans) await must("sil", api.del(`${BANK}/plans/${plan.id}`));
  });
  const bakiye = async hesap => (await must("hesap", api.get(`${BANK}/accounts/${hesap.id}`))).balanceMinor;
  // ad, plan, Ziraat'a etkisi, Garanti'ye etkisi, kalemler (yön, tutar, etiket), listenin eki
  const HUCRELER = [
    ["masraf BSMV Hariç", { kind: "fee", amount: "100", tax: "bsmv_excl" }, -10500, 0, [["out", 105, "Planlı Banka Masrafı (BSMV 5,00 TL Dahil)"]], 500],
    ["masraf BSMV Hariç, oran %10", { kind: "fee", amount: "200", tax: "bsmv_excl", taxRate: "10" }, -22000, 0, [["out", 220, "Planlı Banka Masrafı (BSMV 20,00 TL Dahil)"]], 2000],
    ["masraf BSMV Hariç, kuruşlu", { kind: "fee", amount: "33,33", tax: "bsmv_excl" }, -3500, 0, [["out", 35, "Planlı Banka Masrafı (BSMV 1,67 TL Dahil)"]], 167],
    ["masraf BSMV Dahil", { kind: "fee", amount: "100", tax: "bsmv_incl" }, -10000, 0, [["out", 100, "Planlı Banka Masrafı"]], 0],
    ["masraf vergisiz", { kind: "fee", amount: "60", tax: "none" }, -6000, 0, [["out", 60, "Planlı Banka Masrafı"]], 0],
    ["masraf, vergisi Banka Ayarları'ndan (BSMV Dahil)", { kind: "fee", amount: "80" }, -8000, 0, [["out", 80, "Planlı Banka Masrafı"]], 0],
    ["faiz geliri, stopaj %15", { kind: "interest_in", amount: "1.000", stoppageRate: "15" }, 85000, 0, [["in", 850, "Planlı Faiz Geliri (Stopaj 150,00 TL Düşülmüş)"]], -15000],
    ["faiz geliri, stopaj tutarla", { kind: "interest_in", amount: "1.000", stoppageRate: "15", stoppageAmount: "120" }, 88000, 0, [["in", 880, "Planlı Faiz Geliri (Stopaj 120,00 TL Düşülmüş)"]], -12000],
    ["faiz geliri, stopajsız", { kind: "interest_in", amount: "400" }, 40000, 0, [["in", 400, "Planlı Faiz Geliri"]], 0],
    ["transfer, ücret BSMV Hariç", { kind: "transfer", amount: "1.000", feeAmount: "5", feeTax: "bsmv_excl" }, -100525, 100000, [["", 1000, "Planlı Bankalar Arası Transfer 1.000,00 TL · Ziraat Bankası · Vadesiz → Garanti BBVA · Vadesiz"], ["out", 5.25, "Planlı Transfer Ücreti"]], 525],
    ["transfer, ücret BSMV Dahil, kanaldan", { kind: "transfer", amount: "700", feeAmount: "6", channel: "fast" }, -70600, 70000, [["", 700, "Planlı Bankalar Arası Transfer 700,00 TL · Ziraat Bankası · Vadesiz → Garanti BBVA · Vadesiz"], ["out", 6, "Planlı Transfer Ücreti"]], 600],
    ["transfer, ücretsiz", { kind: "transfer", amount: "300" }, -30000, 30000, [["", 300, "Planlı Bankalar Arası Transfer 300,00 TL · Ziraat Bankası · Vadesiz → Garanti BBVA · Vadesiz"]], 0],
  ];
  for (const [ad, govde, ziraatEtki, garantiEtki, kalemler, ek] of HUCRELER) {
    it(ad, async () => {
      const plan = await must(ad, api.post(`${BANK}/plans`, { plannedDate: "2026-10-08", accountId: ziraat.id, ...(govde.kind === "transfer" ? { toAccountId: garanti.id } : {}), description: "Deneme", ...govde }));
      const beklenen = kalemler.map(([yon, tutar, etiket]) => [yon, tutar, `${etiket} · Deneme`]);
      const zil = (await must("zil", api.get(`${W}/dues`))).items.filter(item => item.source === "bank");
      assert.deepEqual(zil.map(item => [item.direction, item.amount, item.label]), beklenen, "zil / Tahsilat Takvimi");
      assert.equal(new Set(zil.map(item => item.id)).size, zil.length, "zilde kalem kimlikleri ayrı");
      assert.ok(zil.every(item => item.bankPlanId === plan.id), "her kalem planı açar");
      // Ücret alıcıdan değil gönderen hesaptan çıkar.
      assert.deepEqual(zil.filter(item => item.direction).map(item => item.person), kalemler.filter(([yon]) => yon).map(() => "Ziraat Bankası · Vadesiz"), "kalemin hesabı");
      const vade = await must("vade takip", api.get(`${W}/overview/vade-takip?preset=open&sources=bank`));
      assert.deepEqual(vade.rows.map(row => [row.direction, row.amount, row.label]).sort(), [...beklenen].sort(), "Vade Takip");
      const akis = (await must("nakit akış", api.get(`${W}/overview/nakit-akisi?preset=next90&table=0`))).rows.filter(row => /^Planlı /.test(row.label));
      assert.deepEqual(akis.map(row => [row.direction, row.amount, row.label]), beklenen.filter(([yon]) => yon), "Nakit Akış: transferin kendisi girmez, ücreti girer");
      const rapor = await must("banka nakit akış", api.get(`${W}/report-center/banka-nakit-akis?preset=all`));
      const ozet = Object.fromEntries(rapor.summary.map(([key, value]) => [key, value]));
      const tl = kurus => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 }).format(kurus / 100)} TL`;
      const [ilkZ, ilkG] = [await bakiye(ziraat), await bakiye(garanti)];
      assert.equal(ozet["Dönem Sonu Tahmini Gerçek Banka"], tl(ilkZ + ilkG + ziraatEtki + garantiEtki), "Banka Nakit Akış Raporu");
      const liste = (await must("planlı liste", api.get(`${BANK}/plans`))).plans;
      assert.deepEqual(liste.map(row => [row.id, row.extra?.minor || 0]), [[plan.id, ek]], "Planlı İşlemler listesi");
      await must("gerçekleştir", api.post(`${BANK}/plans/${plan.id}/execute`, {}));
      assert.deepEqual([await bakiye(ziraat) - ilkZ, await bakiye(garanti) - ilkG], [ziraatEtki, garantiEtki], "Gerçekleştir'in bankadan çektiği");
      const tahmin = kalemler.reduce((sum, [yon, tutar]) => sum + (yon === "in" ? 1 : yon === "out" ? -1 : 0) * Math.round(tutar * 100), 0);
      assert.equal(tahmin, ziraatEtki + garantiEtki, "tahmin = gerçekleşen");
    });
  }

  it("liste eki ve pencerenin notu sunucunun hesapladığı tutarı yazar", async () => {
    const bekle = [
      [{ kind: "fee", amount: "100", tax: "bsmv_excl" }, "+ BSMV ₺5,00", " BSMV (₺5,00) ayrıca çıkar."],
      [{ kind: "fee", amount: "100", tax: "bsmv_incl" }, "", ""],
      [{ kind: "interest_in", amount: "1.000", stoppageRate: "15" }, "− Stopaj ₺150,00", " Stopaj (%15) bu tutardan ayrıca kesilir."],
      [{ kind: "interest_out", amount: "100", taxAmount: "5" }, "+ BSMV / KKDF ₺5,00", ""],
      [{ kind: "transfer", toAccountId: garanti.id, amount: "1.000", feeAmount: "5", feeTax: "bsmv_excl" }, "+ Transfer Ücreti ₺5,25", " Transfer ücreti (₺5,25) ayrıca çıkar."],
      [{ kind: "other_out", amount: "40" }, "", ""],
    ];
    for (const [govde, ek, not] of bekle) {
      const plan = await must(govde.kind, api.post(`${BANK}/plans`, { plannedDate: "2026-10-08", accountId: ziraat.id, ...govde }));
      assert.deepEqual(ekran(plan), [ek, not], JSON.stringify(govde));
      await must("sil", api.del(`${BANK}/plans/${plan.id}`));
    }
  });

  it("masraf türü sonradan kaldırılırsa plan durur, kalem planın tutarıyla yazılır ve zil hemen yenilenir", async () => {
    const plan = await must("plan", api.post(`${BANK}/plans`, { kind: "fee", accountId: ziraat.id, plannedDate: "2026-10-08", amount: "100", tax: "bsmv_excl", feeType: "eft" }));
    const zil = async () => (await must("zil", api.get(`${W}/dues`))).items.filter(item => item.source === "bank").map(item => item.amount);
    assert.deepEqual(await zil(), [105]);
    const ayar = (await must("ayarlar", api.get(`${BANK}/settings`))).values;
    await must("tür kaldırılır", api.put(`${BANK}/settings`, { values: { fee: { types: ayar.fee.types.filter(type => type.key !== "eft") } } }));
    assert.equal((await api.post(`${BANK}/plans/${plan.id}/execute`, {})).status, 400);
    assert.deepEqual(await zil(), [100]);
  });
});
