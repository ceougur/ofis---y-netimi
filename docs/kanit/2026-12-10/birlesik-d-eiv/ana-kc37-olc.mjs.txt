// KTA-2 (e) S-KC37-1 = B — ÖNCE ÖLÇ. ROOT kodunda DUZEN (i | ii | iii | iv | kilitsiz) ve OPTION (devirli düzende devir seçeneği): F0 100 (15.12, vade 25.01), F1 800 POS'la tahsil
// (bağlı; i / iii: 22.12 — valör 24.12, K'den önce bankaya geçmiş; ii / iv / kilitsiz: 30.12 — K'de bekleyen), K = 31.12 (i / ii: Dönem Kilidi; iii / iv: programın kendi devri), 08.01
// POS iadesi 200 (POS işleminin İade'si; satış yeni yılda yoksa cari kartından POS çıkışı). 20.01'de okunur: Açık Faturalar, borç sırası kalemleri, F1 kapalı mı, gecikmiş, bakiye.
// Kullanım: ROOT=<kod> DUZEN=iv OPTION=borc-alacak node kc37-olc.mjs  (çıktı JSON)
import path from "node:path";
import { pathToFileURL } from "node:url";
const ROOT = process.env.ROOT;
const DUZEN = process.env.DUZEN || "i";
const OPTION = process.env.OPTION || "borc-alacak";
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);
const P = await imp("test/banka-220-pos-ortak.mjs");
const { takas, restart } = await imp("test/fixtures/devir-d4b2-ortak.mjs");
const { buildObligations } = await imp("server/lib/obligation-queue.mjs");
const { createObligationInput } = await imp("server/lib/obligation-input.mjs");
const out = { ROOT, DUZEN, OPTION, TZ: process.env.TZ || "" };
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const devirli = DUZEN === "iii" || DUZEN === "iv";
const gecmis = DUZEN === "i" || DUZEN === "iii";
let ctx;
try {
  ctx = await P.bootBank({ now: { time: "2026-12-01T10:00:00+03:00", fixed: true } });
  const clock = iso => ctx.server.clock.set(iso);
  let api = ctx.api;
  clock("2026-12-01T10:00:00+03:00");
  const acc = await P.openAcceptanceAccounts(api);
  const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const party = (await P.must("cari", api.post("/api/workspace/accounts", { name: "KC37 Carisi", type: "customer" }))).id;
  clock("2026-12-15T10:00:00+03:00");
  const f0 = await P.must("F0", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: "2026-12-15", lines: [L("Hizmet F0", 100)], payment: { ...pay, dueDate: "2027-01-25" }, force: true }));
  const tday = gecmis ? "2026-12-22" : "2026-12-30";
  clock(`${tday}T10:00:00+03:00`);
  const f1 = await P.must("F1", api.post("/api/workspace/invoices", { kind: "sale", accountId: party, issueDate: tday, lines: [L("Hizmet F1", 800)], payment: { ...pay, dueDate: tday }, force: true }));
  await P.must("F1 POS tahsilatı", api.post(`/api/workspace/accounts/${party}/entries`, { kind: "in", method: "card", amount: "800", date: tday, posId: pos.id, note: "POS", ...(process.env.BAGSIZ ? {} : { invoiceId: f1.id }) }));
  if (gecmis) {
    clock("2026-12-28T10:00:00+03:00");
    await P.settle(api);
  }
  const saleRow = () => ctx.server.app.store.get("SELECT s.id, (SELECT GROUP_CONCAT(i.status || ':' || COALESCE(i.settled_on, ''), ',') FROM pos_items i WHERE i.sale_id = s.id) AS items FROM pos_sales s WHERE s.kind = 'sale' AND s.gross_minor = 80000");
  out.posK = saleRow()?.items || "";
  if (DUZEN === "i" || DUZEN === "ii") {
    clock("2027-01-02T09:00:00+03:00");
    await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  } else if (devirli) {
    clock("2027-01-05T10:00:00+03:00");
    const done = await takas(api, { option: OPTION });
    out.devir = done.job.state;
    if (done.job.state !== "done") out.isAyrinti = JSON.stringify(done.job).replace(/"metin":"[^"]*"/g, "").slice(0, 200000);
    if (done.job.state !== "done") throw new Error(`devir durdu: ${JSON.stringify(done.job.nedenler || []).slice(0, 1500)}`);
    const side = await restart({ server: ctx.server, api: ctx.api }, { now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    ctx = { ...ctx, server: side.server, api: side.api, store: side.server.app.store };
    api = side.api;
  }
  ctx.server.clock.set("2027-01-08T10:00:00+03:00");
  const sale = saleRow();
  out.satisYeniYilda = Boolean(sale);
  if (sale) {
    const r = await api.post(`${P.BANK}/pos/sales/${sale.id}/refund`, { amount: "200", date: "2027-01-08", note: "POS İadesi" });
    out.iade = { yol: "POS işleminin İade'si", status: r.status, hata: r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 400) };
  } else {
    const r = await api.post(`/api/workspace/accounts/${party}/entries`, { kind: "out", method: "card", amount: "200", date: "2027-01-08", posId: pos.id, posRefund: true, posSourceless: true, note: "POS İadesi", similarOk: true });
    out.iade = { yol: "cari kartından POS çıkışı (satış yeni yılda yok)", status: r.status, hata: r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 400) };
  }
  out.iadeSatiri = ctx.server.app.store.all("SELECT kind, amount, date, method, COALESCE(invoice_id, '') AS invoiceId FROM account_entries WHERE account_id = ? AND kind = 'out'", party).map(row => ({ ...row, invoiceId: row.invoiceId === f1.id ? "F1" : row.invoiceId ? "başka" : "" }));
  ctx.server.clock.set("2027-01-20T10:00:00+03:00");
  for (const day of ["2027-01-08", "2027-01-20"]) {
    const r = buildObligations(createObligationInput({ store: ctx.server.app.store }).accountInput(party, day));
    out[`sira-${day}`] = {
      kalemler: r.items.filter(item => item.remaining > 0.005).map(item => [item.invoiceId === f0.id ? "F0" : item.invoiceId === f1.id ? "F1" : item.label || item.kind, item.vade, Math.round(item.remaining * 100)]),
      gecikmis: Math.round(r.overdue(day).amount * 100),
    };
  }
  const acik = await P.must("Açık Faturalar", api.get(`/api/workspace/report-center/acik-faturalar?account=${party}`));
  out.acikFaturalar = acik.rows.map(row => [row[1], row[6]]);
  const f1Card = await api.get(`/api/workspace/invoices/${f1.id}`);
  out.f1No = f1.no || f1.invoiceNo || "";
  out.f1 = f1Card.status === 200 ? { acikFaturalarda: out.acikFaturalar.some(row => row[0] === out.f1No), durum: f1Card.data?.invoice?.status || "" } : { http: f1Card.status, not: "yeni yılda yok (arşivde)" };
  const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${party}`));
  out.bakiye = Math.round(Number(card.totals?.balance ?? card.balance) * 100);
  out.gecikmisKart = Math.round(Number(card.totals?.overdueDebt) * 100);
  out.kartKalemleri = (card.obligations?.items || card.openItems || []).slice(0, 10).map(item => [item.label || item.kind, item.vade || item.dueDate, item.remaining]);
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 1500);
} finally {
  try {
    await ctx?.server?.close?.();
  } catch {}
}
console.log(JSON.stringify(out));
process.exit(0);
