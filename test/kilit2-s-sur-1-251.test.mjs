// 2.5.1 KİLİT PAKETİ TUR 2 — S-SUR-1 = B (KULLANICI KARARI 27.11 16:16 UTC, AYNEN: "önerilerini uygula açık sorulara" — "POS ile alınmış tahsilatın kısmi iadesi iade edilen tahsilatı azaltır,
// tahsilatın kapattığı fatura o kadar yeniden açılır, kendi vadesiyle (… örnekte fatura 627,63 açık)"). Kararın örneği AYNEN: fatura 3.577,42, POS tahsilatı 189,00, 12.11'de POS iadesi 10,00 →
// fatura 627,63 açık, kendi vadesiyle; 12.11'de gecikmiş 627,63. Örneğin kararda yazmayan kısmı (kurgu): fatura 01.10.2026 vade 31.10.2026, 15.10 bağsız havale 2.770,79, 05.11 POS tahsilatı.
// ÖNCE ÖLÇÜLDÜ (rapor §3; test/kilit2-pos-olcum.mjs, taban t251-kilit-tur1 iki TZ): Banka › POS İşlemleri › İade bu yolların HEPSİNDE iadeyi AYRI borç kalemi yapıyordu (S-SUR-1'in A'sı;
// fatura 617,63 + 10,00 kalem, vade iade günü — 12.11'de gecikmiş 617,63); devir planı da aynı (A). Taksit kartının kendi geri ödemesi zaten B'ydi. Bu dosya yolları B'de sabitler.
// Kilitli dönemdeki tahsilatın kilitten SONRAKİ iadesi S-KD3-1 = a — AYRI kalem (test/kilit-s-kd3-1-251.test.mjs; bozulmaz). Kilit sonradan konmuş (tahsilat da iade de kilidin içinde) → B.
// Beklenen sayılar ELLE (karar metninden; bakiye her durumda değişmez — kalemler toplamı = cari bakiyesi). Hareketler (cari ekstresi) DEĞİŞMEZ: iade satırı 10,00 olarak durur (veri tabanı + yanıt).
// ESKİ KOD (taban) beklenen nedenle KIRMIZI: fatura 61763 (617,63) + ayrı kalem ["payment", "2026-11-12", 1000]; 12.11 gecikmiş 61763.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as P from "./banka-220-pos-ortak.mjs";
import { buildObligations } from "../server/lib/obligation-queue.mjs";
import { createObligationInput } from "../server/lib/obligation-input.mjs";
import { buildPos } from "./fixtures/kilit-siniflar.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const DAY = "2026-11-12";

/** way: cari | pesin | kart. bagli: POS tahsilatı faturaya bağlı. refunds: POS İşlemleri › İade tutarları (12.11). lock: iadeden sonra konacak kilit (tahsilat ve iade kilidin içinde). */
async function build(ctx, { way = "cari", bagli = false, refunds = ["10"], lock = "" }) {
  const api = ctx.api;
  const clock = iso => ctx.server.clock.set(iso);
  const acc = await P.openAcceptanceAccounts(api);
  const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const party = await P.must("cari", api.post("/api/workspace/accounts", { name: `POS İade ${way}`, type: "customer" }));
  const ids = { party: party.id };
  if (way === "cari") {
    ids.invoice = (await P.must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: party.id, issueDate: "2026-10-01", lines: [L("Hizmet", 3577.42)], payment: { ...pay, dueDate: "2026-10-31" }, force: true }))).id;
    clock("2026-10-15T10:00:00+03:00");
    await P.must("havale", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", amount: "2770.79", date: "2026-10-15", note: "Havale" }));
    clock("2026-11-05T10:00:00+03:00");
    ids.pos = (await P.must("POS tahsilatı", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", method: "card", amount: "189", date: "2026-11-05", posId: pos.id, note: "POS", ...(bagli ? { invoiceId: ids.invoice } : {}) }))).entryId;
  } else if (way === "pesin") {
    clock("2026-10-15T10:00:00+03:00");
    await P.must("havale", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", amount: "2770.79", date: "2026-10-15", note: "Havale" }));
    clock("2026-11-05T10:00:00+03:00");
    ids.invoice = (await P.must("F peşin POS", api.post("/api/workspace/invoices", { kind: "sale", accountId: party.id, issueDate: "2026-11-05", lines: [L("Hizmet", 3577.42)], payment: { cash: [{ amount: 189, method: "card", posId: pos.id }], cheques: [], endorse: [], rest: "open", dueDate: "2026-11-10" }, force: true }))).id;
  } else {
    ids.plan = (await P.must("kart", api.post("/api/workspace/plans", { accountId: party.id, name: party.name, total: "3577.42", mode: "auto", count: 1, firstDue: "2026-10-31", registeredOn: "2026-10-01" }))).id;
    clock("2026-10-15T10:00:00+03:00");
    await P.must("kart nakit", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "2770.79", date: "2026-10-15", method: "cash", note: "Nakit" }));
    clock("2026-11-05T10:00:00+03:00");
    await P.must("kart POS tahsilatı", api.post(`/api/workspace/plans/${ids.plan}/entries`, { kind: "in", amount: "189", date: "2026-11-05", method: "card", posId: pos.id, note: "POS" }));
  }
  clock("2026-11-12T10:00:00+03:00");
  const sales = await P.salesOf(api, "?kind=sale&status=");
  const sale = sales.find(row => row.party?.id === party.id);
  assert.ok(sale, "POS İşlemleri'nde asıl satış (cari)");
  for (const amount of refunds) await P.must(`POS iadesi ${amount}`, api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount, date: "2026-11-12", note: "Kısmi iade" }));
  if (lock) {
    clock("2026-11-12T12:00:00+03:00");
    await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: lock, force: true }));
  }
  return ids;
}
const viewOf = (ctx, ids, day = DAY) => {
  const r = buildObligations(createObligationInput({ store: ctx.store }).accountInput(ids.party, day));
  const items = r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId && item.invoiceId === ids.invoice ? "F" : item.planId ? "taksit" : item.kind, item.vade, Math.round(item.remaining * 100)]);
  const balance = r.items.reduce((sum, item) => sum + Math.round(item.remaining * 100) * (item.side === "receivable" ? 1 : -1), 0);
  return { items, overdue: Math.round(r.overdue(day).amount * 100), balance, open: ids.invoice ? Math.round((r.invoices.get(ids.invoice)?.open || 0) * 100) : null };
};

const CASES = [
  // [ad, kurgu, beklenen açık kalemler, 12.11 gecikmiş, bakiye]
  ["kararın örneği — POS tahsilatı bağsız, kısmi iade 10,00 → fatura 627,63 açık (kendi vadesi 31.10), 12.11'de gecikmiş 627,63", { way: "cari" }, [["F", "2026-10-31", 62763]], 62763, 62763],
  ["POS tahsilatı faturaya BAĞLI, kısmi iade 10,00 → aynı sayılar", { way: "cari", bagli: true }, [["F", "2026-10-31", 62763]], 62763, 62763],
  ["tam iade 189,00 (bağlı) → fatura 806,63 açık, ayrı kalem yok", { way: "cari", bagli: true, refunds: ["189"] }, [["F", "2026-10-31", 80663]], 80663, 80663],
  // ELLE: 3.577,42 − 2.770,79 − (189,00 − 30,00) = 647,63 (ilk yazımda elle toplama hatası 657,63 yazılmıştı — program değil beklenti düzeltildi, hesap burada).
  ["iki kısmi iade 10,00 + 20,00 → fatura 647,63 açık", { way: "cari", refunds: ["10", "20"] }, [["F", "2026-10-31", 64763]], 64763, 64763],
  ["fatura peşinindeki POS tahsilatının iadesi → fatura 627,63 açık (kendi vadesi 10.11)", { way: "pesin" }, [["F", "2026-11-10", 62763]], 62763, 62763],
  ["taksit kartının POS tahsilatı POS İşlemleri'nden iade → taksit 627,63 açık (kendi vadesi 31.10)", { way: "kart" }, [["taksit", "2026-10-31", 62763]], 62763, 62763],
  ["kilit SONRADAN konmuş (12.11; tahsilat da iade de kilidin içinde) → B aynen", { way: "cari", lock: "2026-11-12" }, [["F", "2026-10-31", 62763]], 62763, 62763],
];

describe("S-SUR-1 = B — POS İşlemleri iadesi iade edilen tahsilatı azaltır, tahsilatın kapattığı borç kendi vadesiyle açılır", () => {
  for (const [name, opts, items, overdue, balance] of CASES) {
    it(name, { timeout: 120_000 }, async () => {
      const ctx = await P.bootBank({ now: { time: "2026-10-01T10:00:00+03:00", fixed: true } });
      try {
        const ids = await build(ctx, opts);
        // Hareket DEĞİŞMEZ (veri tabanı — ders 3): iade satırları cari ekstresinde kendi tutarlarıyla (Ödeme, Kredi Kartı yolu).
        const refundRows = ctx.store.all("SELECT kind, amount, date, method FROM account_entries WHERE account_id = ? AND kind = 'out' ORDER BY rowid", ids.party).map(row => [row.kind, row.amount, row.date, row.method]);
        assert.deepEqual(refundRows, (opts.refunds || ["10"]).map(value => ["out", Number(value), "2026-11-12", "card"]), "iade hareketleri");
        const got = viewOf(ctx, ids);
        assert.deepEqual(got.items, items, "açık kalemler (ayrı iade kalemi yok)");
        assert.equal(got.overdue, overdue, "12.11 gecikmiş");
        assert.equal(got.balance, balance, "kalemler toplamı = bakiye");
        if (ids.invoice) assert.equal(got.open, items[0][2], "fatura açığı (fatura durumu)");
        const detail = await P.must("cari kartı", ctx.api.get(`/api/workspace/accounts/${ids.party}`));
        assert.equal(Math.round(detail.totals.balance * 100), balance, "cari kartının bakiyesi");
        assert.equal(Math.round((detail.totals.overdueDebt || 0) * 100), overdue, "cari kartının Gecikmiş Borç'u");
      } finally {
        await ctx.server.close();
      }
    });
  }
  // S-KD3-1 = a'nın sınıfı (F1 500 vade 15.12, 28.12 POS tahsilatı 500, 31.12 kilit, 02.01 iade 10) — kilit KALDIRILINCA dönem artık kilitli değil (S-T4-1-K = A: güncel kilit) → B: F1 10,00
  // kendi vadesiyle (15.12) açılır, 02.01'de gecikmiş 10,00 (kilitliyken 0 — test/kilit-s-kd3-1-251.test.mjs). İki kararın birlikte okuması (rapor §BAŞ MİMAR değerlendir).
  it("S-KD3-1 sınıfında kilit kaldırılınca → B: F1 10,00 kendi vadesiyle (15.12) açık, 02.01'de gecikmiş 10,00", { timeout: 120_000 }, async () => {
    const ctx = await P.bootBank({ now: { time: "2026-12-01T10:00:00+03:00", fixed: true } });
    try {
      const { party, invoice } = await buildPos({ P, api: ctx.api, clock: iso => ctx.server.clock.set(iso), lock: true, tahsilat: "500", bagli: false });
      ctx.server.clock.set("2027-01-02T11:00:00+03:00");
      await P.must("kilit kaldır", ctx.api.put("/api/admin/period-lock", { lockedUntil: "" }));
      assert.equal(ctx.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "", "", "kilit kalktı");
      const got = viewOf(ctx, { party, invoice }, "2027-01-02");
      assert.deepEqual(got.items, [["F", "2026-12-15", 1000]]);
      assert.equal(got.overdue, 1000);
      assert.equal(got.balance, 1000);
    } finally {
      await ctx.server.close();
    }
  });
});
