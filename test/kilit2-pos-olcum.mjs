// 2.5.1 KİLİT PAKETİ TUR 2 — İŞ 2 ÖLÇÜMÜ (CI dışı; test dosyası DEĞİL): S-SUR-1 = B (KULLANICI 27.11 16:16 UTC, AYNEN: "önerilerini uygula açık sorulara" — "POS ile alınmış tahsilatın
// kısmi iadesi iade edilen tahsilatı azaltır, tahsilatın kapattığı fatura o kadar yeniden açılır, kendi vadesiyle"). Kod DEĞİŞTİRMEDEN, verilen kökün (ROOT) programında POS iadesinin HER
// yolu ne veriyor: B (fatura kendi vadesiyle açılır) mı, A (iade ayrı borç kalemi, vade iade günü) mı; devir planı aynı veride ne taşıyor. Veri programın KENDİ API'sinden.
// Kararın örneği (sayılar AYNEN): fatura 3.577,42, POS tahsilatı 189,00, 12.11'de POS iadesi 10,00 → B: fatura 627,63 açık (kendi vadesiyle), 12.11'de gecikmiş 627,63; A: fatura 617,63 + 10,00 kalem.
// Örneğin öbür kısmı (kararda yazmıyor; kurgu): fatura 01.10.2026 vade 31.10.2026; 15.10 bağsız havale 2.770,79; 05.11 POS tahsilatı 189,00.
// Kullanım: node test/kilit2-pos-olcum.mjs <kök> [--devir]   (çıktı: satır başına bir JSON)
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(process.argv[2] || ".");
const DEVIR = process.argv.includes("--devir");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const P = await imp("test/banka-220-pos-ortak.mjs");
const { buildObligations } = await imp("server/lib/obligation-queue.mjs");
const { createObligationInput } = await imp("server/lib/obligation-input.mjs");
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const DAY = "2026-11-12";

async function scenario(name, { path: way, bagli = false, iade = "10", lock = "" }) {
  const ctx = await P.bootBank({ now: { time: "2026-10-01T10:00:00+03:00", fixed: true } });
  const clock = iso => ctx.server.clock.set(iso);
  const api = ctx.api;
  try {
    const acc = await P.openAcceptanceAccounts(api);
    const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
    const party = await P.must("cari", api.post("/api/workspace/accounts", { name: `POS Ölçüm ${name}`, type: "customer" }));
    let invoiceId = "";
    let planId = "";
    if (way === "cari" || way === "iade-belgesi") {
      const lines = way === "iade-belgesi" ? [L("Hizmet A", 3567.42), L("Hizmet B", 10)] : [L("Hizmet", 3577.42)];
      const f = await P.must("F", api.post("/api/workspace/invoices", { kind: "sale", accountId: party.id, issueDate: "2026-10-01", lines, payment: { ...pay, dueDate: "2026-10-31" }, force: true }));
      invoiceId = f.id;
      clock("2026-10-15T10:00:00+03:00");
      await P.must("havale", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", amount: "2770.79", date: "2026-10-15", note: "Havale" }));
      clock("2026-11-05T10:00:00+03:00");
      await P.must("POS tahsilatı", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", method: "card", amount: "189", date: "2026-11-05", posId: pos.id, note: "POS", ...(bagli ? { invoiceId } : {}) }));
      if (way === "iade-belgesi") ctx.__lines = f.lines;
    } else if (way === "pesin") {
      // Fatura peşinindeki POS tahsilatı: fatura 05.11'de kesilir, 189,00 peşin POS; 15.10'da havale önceden (bağsız) — tutarlar örnekle aynı.
      clock("2026-10-15T10:00:00+03:00");
      await P.must("havale", api.post(`/api/workspace/accounts/${party.id}/entries`, { kind: "in", amount: "2770.79", date: "2026-10-15", note: "Havale" }));
      clock("2026-11-05T10:00:00+03:00");
      const f = await P.must("F peşin POS", api.post("/api/workspace/invoices", { kind: "sale", accountId: party.id, issueDate: "2026-11-05", lines: [L("Hizmet", 3577.42)], payment: { cash: [{ amount: 189, method: "card", posId: pos.id }], cheques: [], endorse: [], rest: "open", dueDate: "2026-11-10" }, force: true }));
      invoiceId = f.id;
    } else if (way === "kart" || way === "kart-iade") {
      const plan = await P.must("kart", api.post("/api/workspace/plans", { accountId: party.id, name: party.name, total: "3577.42", mode: "auto", count: 1, firstDue: "2026-10-31", registeredOn: "2026-10-01" }));
      planId = plan.id;
      clock("2026-10-15T10:00:00+03:00");
      await P.must("havale", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "2770.79", date: "2026-10-15", method: "cash", note: "Nakit" }));
      clock("2026-11-05T10:00:00+03:00");
      await P.must("kart POS tahsilatı", api.post(`/api/workspace/plans/${planId}/entries`, { kind: "in", amount: "189", date: "2026-11-05", method: "card", posId: pos.id, note: "POS" }));
    }
    clock("2026-11-12T10:00:00+03:00");
    const sales = await P.salesOf(api, "?kind=sale&status=");
    const sale = sales.find(row => row.party?.id === party.id) || sales.at(-1);
    let refund;
    if (way === "iade-belgesi") {
      refund = await api.post("/api/workspace/invoices", { kind: "sale_return", originalId: invoiceId, issueDate: "2026-11-12", lines: [{ originLineId: ctx.__lines[1].id, qty: 1 }], payment: { cash: [{ amount: 10, method: "card", posId: pos.id, posRefundOf: sale.id }], cheques: [], endorse: [], rest: "open" }, force: true });
    } else if (way === "kart-iade") {
      refund = await api.post(`/api/workspace/plans/${planId}/entries`, { kind: "out", amount: iade, date: "2026-11-12", method: "card", posId: pos.id, posRefundOf: sale.id, note: "POS İadesi" });
    } else {
      refund = await api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: iade, date: "2026-11-12", note: "Kısmi iade" });
    }
    if (lock) {
      clock("2026-11-12T12:00:00+03:00");
      await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: lock, force: true }));
    }
    const input = createObligationInput({ store: ctx.store });
    const r = buildObligations(input.accountInput(party.id, DAY));
    const items = r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId === invoiceId && invoiceId ? "F" : item.planId ? `taksit:${item.kind}` : `${item.kind}:${item.origin || ""}`, item.vade, Math.round(item.remaining * 100)]);
    const balance = r.items.reduce((sum, item) => sum + Math.round(item.remaining * 100) * (item.side === "receivable" ? 1 : -1), 0);
    const detail = await P.must("cari kartı", api.get(`/api/workspace/accounts/${party.id}`));
    const refundRow = ctx.store.get("SELECT kind, amount, date, method, source FROM account_entries WHERE account_id = ? AND kind = 'out' ORDER BY rowid DESC LIMIT 1", party.id) || null;
    const out = {
      senaryo: name, yol: way, bagli, iade, kilit: lock || "yok", iadeYaniti: refund?.status, iadeHatasi: refund?.status >= 300 ? String(refund?.data?.error || refund?.data?.message || JSON.stringify(refund?.data)).slice(0, 160) : "",
      iadeSatiri: refundRow, kalemler: items, gecikmis: Math.round(r.overdue(DAY).amount * 100), bakiye: balance, apiBakiye: Math.round(detail.totals.balance * 100), apiGecikmis: Math.round((detail.totals.overdueDebt || 0) * 100),
      faturaAcik: invoiceId ? Math.round((r.invoices.get(invoiceId)?.open || 0) * 100) : null,
    };
    out.okuma = invoiceId && out.faturaAcik === 62763 && !items.some(row => row[0] !== "F") ? "B" : items.some(row => row[0].startsWith("payment") || row[0].startsWith("due")) ? "A (ayrı kalem)" : "başka";
    if (DEVIR) {
      clock("2027-01-10T10:00:00+03:00");
      await P.must("kilit K", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
      await ctx.app.ledger.snapshots.runPending?.();
      const started = await P.must("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" }));
      let job;
      for (let i = 0; i < 1200; i += 1) {
        job = await P.must("ön izleme durumu", api.get(`/api/admin/devir/preview/${started.id}`));
        if (job.state !== "running") break;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      const row = job?.result?.plan?.newYear?.cariler?.find(c => c.cari === party.id);
      out.devir = { durum: job?.state, hata: job?.error ? JSON.stringify(job.error).slice(0, 200) : "", acikKalemler: (row?.satirlar || []).filter(s => s.tur === "acik-kalem").map(s => [s.kalemSinifi === "fatura" && s.belge?.faturaId === invoiceId ? "F" : s.kalemSinifi, s.tutarMinor, s.vade]), kBakiye: row?.kBakiyeMinor };
    }
    console.log(JSON.stringify(out));
  } finally {
    await ctx.server.close();
  }
}

const LIST = [
  ["cari-bagsiz-kismi", { path: "cari" }],
  ["cari-bagli-kismi", { path: "cari", bagli: true }],
  ["cari-bagsiz-tam", { path: "cari", iade: "189" }],
  ["cari-bagli-tam", { path: "cari", bagli: true, iade: "189" }],
  ["pesin-kismi", { path: "pesin" }],
  ["kart-pos-islemleri-kismi", { path: "kart" }],
  ["kart-geri-odeme-kismi", { path: "kart-iade" }],
  ["iade-belgesi", { path: "iade-belgesi" }],
  ["cari-bagsiz-kismi-sonra-kilit", { path: "cari", lock: "2026-11-12" }],
];
const only = process.env.SADECE ? process.env.SADECE.split(",") : null;
for (const [name, opts] of LIST) if (!only || only.includes(name)) await scenario(name, opts);
