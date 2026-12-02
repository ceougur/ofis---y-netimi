// 2.5.2 KİLİT PAKETİ TUR 3 — S255 yolu + Dönem Kilidi (kâhin d71 SK; rapor §1 satır 3). Kararlar (AYNEN, görev metni): 2B-S2 / 28 = A ("kilitli (ya da devredilmiş) dönemde bağsız ödemeyle
// kapanmış kalem, kilitten sonraki bağla yeniden açılmaz; bağ bağsız ödeme gibi dağılır"), S-T4-1 = A, S255 = A ("bağlı tahsilat önce faturanın GÖSTERİLEN açığını (kartın almadığı kısım)
// kapatır; fazlası … carinin vadesi en önce gelen açık borcuna (tek kuyruk)"). Kurgu (programın API'si; sayılar ELLE):
//   SKF 01.12 900; Mevcut Borç kartı 02.12 600 (3 taksit, ilk vade 01.02.2027 — faturanın 600'ünü içine alır; gösterilen açık 300); 10.12 bağsız tahsilat X; kilit 31.12; SKF2 05.01 300;
//   10.01 tahsilat Y SKF'ye BAĞLI. Bugün 15.01.2027.
//   (a) X 300, Y 300 (d71 SK AYNEN): kilit anında gösterilen açık 0 → bağ 0 alır, 300 bağsız gibi en eski açık borca (SKF2 05.01 — kartın ilk taksiti 01.02): SKF2 0, kart ödenen 0 / kalan 600,
//       SKF kendi 600 (kartta 600, gösterilen 0), gecikmiş 0, bakiye 600. Kilit KALDIRILINCA (bağ önceliği): bağ gösterilen 300'ü kapatır, 10.12 bağsız 300 kartın taksitlerine (200 + 100):
//       SKF2 300, kart ödenen 300, SKF kendi 300, gecikmiş 300.
//   (b) X 100, Y 300 (kısmi): kilit anında gösterilen açık 200 → bağ 200 alır, 100 bağsız → SKF2: SKF2 200, kart ödenen 0, SKF kendi 600 (gösterilen 0), gecikmiş 200, bakiye 800.
//   (c) X 100, Y 150 (bağ açık kısımdan küçük): bağın tamamı faturaya → gösterilen 50, SKF2 300, kart ödenen 0, gecikmiş 350 (50 + 300), bakiye 950 — DEĞİŞMEZ (eski kodda da).
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: (a) / (b) kilitli — sınır faturanın tamamından (900 − X) ölçülüyor, bağ gösterilen açığı yeniden kapatıyor, bağsız para karta kayıyor (SKF2 300,
// kart ödenen X); (c) ve kilitsiz hâller eski kodda da YEŞİL (beklenen: düzeltme bu sınıfları değiştirmez).
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const kurus = value => Math.round((Number(value) || 0) * 100);

async function build(api, { free, bond }) {
  const ids = {};
  ids.SK = (await must("cari", api.post("/api/workspace/accounts", { name: "Selim S255 Kilit", type: "customer", registeredOn: "2026-10-01" }))).id;
  ids.SKF = (await must("SKF", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2026-12-01", lines: [L("Hizmet", 900)], payment: pay, force: true }))).id;
  ids.KSK = (await must("kart", api.post("/api/workspace/plans", { name: "Selim S255 Kilit", registeredOn: "2026-12-02", total: "600", accountId: ids.SK, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }))).id;
  await must("bağsız", api.post(`/api/workspace/accounts/${ids.SK}/entries`, { kind: "in", amount: String(free), date: "2026-12-10", method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
  await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  ids.SKF2 = (await must("SKF2", api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.SK, issueDate: "2027-01-05", lines: [L("Hizmet", 300)], payment: pay, force: true }))).id;
  await must("bağlı", api.post(`/api/workspace/accounts/${ids.SK}/entries`, { kind: "in", amount: String(bond), date: "2027-01-10", method: "cash", cashForce: true, similarOk: true, note: "bağlı", invoiceId: ids.SKF }));
  return ids;
}
async function read(api, ids) {
  const skf = await must("SKF", api.get(`/api/workspace/invoices/${ids.SKF}`));
  const skf2 = await must("SKF2", api.get(`/api/workspace/invoices/${ids.SKF2}`));
  const card = await must("kart", api.get(`/api/workspace/plans/${ids.KSK}`));
  const account = await must("cari", api.get(`/api/workspace/accounts/${ids.SK}`));
  return {
    skfOwn: kurus(skf.ownOpen ?? skf.open), skfShown: kurus(skf.open), skfInPlan: kurus(skf.inPlan), skf2: kurus(skf2.ownOpen ?? skf2.open),
    cardPaid: kurus(card.totals?.paid), cardLeft: kurus(card.totals?.remaining), overdue: kurus(account.totals?.overdueDebt), balance: kurus(account.totals?.balance),
  };
}
const CASES = [
  ["(a) d71 SK: kilitli dönemde bağsız gösterilen açığı kapatmış → bağ bağsız gibi SKF2'ye", { free: 300, bond: 300 }, "2026-12-31",
    { skfOwn: 60000, skfShown: 0, skfInPlan: 60000, skf2: 0, cardPaid: 0, cardLeft: 60000, overdue: 0, balance: 60000 }],
  ["(a) kilit kaldırıldı → bağ önceliği (kilitsiz eşdeğer)", { free: 300, bond: 300 }, "",
    { skfOwn: 30000, skfShown: 0, skfInPlan: 30000, skf2: 30000, cardPaid: 30000, cardLeft: 30000, overdue: 30000, balance: 60000 }],
  ["(b) kısmi: kilit anında gösterilen açık 200 → bağ 200, 100 bağsız SKF2'ye", { free: 100, bond: 300 }, "2026-12-31",
    { skfOwn: 60000, skfShown: 0, skfInPlan: 60000, skf2: 20000, cardPaid: 0, cardLeft: 60000, overdue: 20000, balance: 80000 }],
  ["(c) bağ açık kısımdan küçük → bağın tamamı faturaya (değişmez)", { free: 100, bond: 150 }, "2026-12-31",
    { skfOwn: 65000, skfShown: 5000, skfInPlan: 60000, skf2: 30000, cardPaid: 0, cardLeft: 60000, overdue: 35000, balance: 95000 }],
];

describe("Kilit paketi tur 3 — S255 yolu + Dönem Kilidi (28 = A: kilitli dönemde bağsız kapanmış GÖSTERİLEN açık kilitten sonraki bağla açılmaz)", () => {
  for (const [name, setup, lock, want] of CASES) {
    it(name, { timeout: 180_000 }, async () => {
      const ctx = await boot({ now: "2027-01-15T09:00:00" });
      try {
        const ids = await build(ctx.api, setup);
        if (lock !== "2026-12-31") await must("kilit", ctx.api.put("/api/admin/period-lock", { lockedUntil: lock, force: true }));
        assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "", lock, "güncel kilit (veri tabanı)");
        const bond = ctx.store.get("SELECT date, invoice_id AS invoiceId FROM account_entries WHERE account_id = ? AND note = 'bağlı'", ids.SK);
        assert.deepEqual({ ...bond }, { date: "2027-01-10", invoiceId: ids.SKF }, "bağ veri tabanında (ders 3)");
        assert.deepEqual(await read(ctx.api, ids), want);
      } finally {
        await ctx.server.close();
      }
    });
  }
});
