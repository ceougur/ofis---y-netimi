// dk-s7 (a): DEVİRSİZ dosyada t252-s7-oncesi ↔ t252-s7-d aynı sayılar mı? Aynı senaryo (gerçek API) iki kodda kurulur, okuma uçları dökülür.
// Koşu: ROOT=<kod kökü> OUT=<json> TZ=<dilim> HUKUK_LICENSE_URL=http://127.0.0.1:9 node a-devirsiz.mjs
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = process.env.ROOT;
const OUT = process.env.OUT;
const { boot, must } = await import(pathToFileURL(path.join(ROOT, "test/banka-210-ortak.mjs")).href);
const { removeTestDir } = await import(pathToFileURL(path.join(ROOT, "test/helpers.mjs")).href);
const BANK = "/api/workspace/bank";
const NOW = "2027-01-05T10:00:00+03:00";
const side = await boot({ now: { time: "2026-01-02T10:00:00+03:00", fixed: true } });
const { api } = side;
const clock = side.server.clock;
const at = day => clock.set(`${day}T10:00:00+03:00`);
const log = [];
const step = async (label, promise) => {
  const r = await promise;
  log.push([label, r.status, r.status === 200 ? "" : JSON.stringify(r.data).slice(0, 300)]);
  if (r.status !== 200) console.error("ADIM", label, r.status, JSON.stringify(r.data).slice(0, 300));
  return r.data;
};
const open = { cash: [], cheques: [], endorse: [], rest: "open" };
try {
  await api.post(`${BANK}/setup/dismiss`, {});
  const z = (await must("Ziraat", api.post(`${BANK}/accounts`, { bankName: "Ziraat Bankası", name: "Ziraat Vadesiz", kind: "demand", currency: "TRY", usePos: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const posBody = (name, bankAccountId, extra = {}) => ({ name, bankAccountId, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "proportional", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }, { installments: 3, rate: "3,5" }], ...extra });
  await must("banka POS", api.post(`${BANK}/pos`, posBody("Ziraat POS", z)));
  const pos = side.server.app.store.get("SELECT id FROM pos_terminals WHERE name = 'Ziraat POS'");
  await must("kasa açılış", api.post("/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" }));
  const cari = async (name, type = "customer") => (await must(name, api.post("/api/workspace/accounts", { name, type, registeredOn: "2026-01-02" }))).id;
  const A = await cari("Ali Müşteri");
  const B = await cari("Berk Tedarik", "supplier");
  const C = await cari("Cem Müşteri");
  const D = await cari("Deniz Müşteri");
  const U = (await must("ürün", api.post("/api/workspace/stock", { name: "Ürün Bir", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
  at("2026-01-05");
  await must("U giriş", api.post(`/api/workspace/stock/${U}/moves`, { pay: "none", note: "giriş", kind: "in", qty: "50", unitPrice: "100", date: "2026-01-05" }));
  const inv = async (label, body) => step(label, api.post("/api/workspace/invoices", { payment: open, force: true, cashForce: true, ...body }));
  at("2026-02-10");
  const f1 = await inv("A satış 1", { kind: "sale", accountId: A, issueDate: "2026-02-10", dueDate: "2026-03-10", lines: [{ itemId: U, name: "Ürün Bir", qty: 4, unitPrice: 500, discountRate: 0, vatRate: 20 }] });
  at("2026-03-01");
  const f2 = await inv("A satış 2", { kind: "sale", accountId: A, issueDate: "2026-03-01", dueDate: "2026-04-01", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }] });
  at("2026-03-05");
  const p1 = await inv("B alış", { kind: "purchase", number: "ALS-1", accountId: B, issueDate: "2026-03-05", dueDate: "2026-04-05", lines: [{ itemId: U, name: "Ürün Bir", qty: 10, unitPrice: 90, discountRate: 0, vatRate: 20 }] });
  at("2026-03-20");
  await step("A tahsilat 1000", api.post(`/api/workspace/accounts/${A}/entries`, { kind: "in", amount: "1000", date: "2026-03-20", method: "cash", similarOk: true }));
  const d1 = await step("f1 detay", api.get(`/api/workspace/invoices/${f1.id}`));
  at("2026-04-02");
  await inv("A iade kilit öncesi", { kind: "sale_return", originalId: f1.id, issueDate: "2026-04-02", lines: [{ originLineId: d1.lines[0].id, qty: 1 }] });
  const dp = await step("p1 detay", api.get(`/api/workspace/invoices/${p1.id}`));
  at("2026-04-03");
  await inv("B alış iadesi", { kind: "purchase_return", originalId: p1.id, issueDate: "2026-04-03", lines: [{ originLineId: dp.lines[0].id, qty: 2 }] });
  at("2026-04-15");
  const plan = await step("C kart", api.post("/api/workspace/plans", { accountId: C, name: "Cem Müşteri", total: "3.000", mode: "auto", count: 3, firstDue: "2026-05-01", registeredOn: "2026-04-15" }));
  at("2026-05-02");
  await step("C kart tahsilat", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "1000", date: "2026-05-02", method: "cash", cashForce: true }));
  at("2026-05-10");
  await step("D borç", api.post(`/api/workspace/accounts/${D}/entries`, { kind: "debt", amount: "9000", date: "2026-05-10", note: "Hizmet", similarOk: true }));
  await step("D POS 3 taksit", api.post(`/api/workspace/accounts/${D}/entries`, { kind: "in", amount: "1200", date: "2026-05-10", note: "POS", method: "card", posId: pos.id, posInstallments: 3, similarOk: true }));
  at("2026-05-12");
  const f3 = await inv("D POS faturası", { kind: "sale", accountId: D, issueDate: "2026-05-12", dueDate: "2026-06-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [{ amount: 600, method: "card", posId: pos.id, lineKey: "p1", posInstallments: 1 }], cheques: [], endorse: [], rest: "open" } });
  for (const day of ["2026-06-20", "2026-07-20"]) {
    clock.set(`${day}T23:00:00+03:00`);
    await step(`aktarım ${day}`, api.post(`${BANK}/settle`, {}));
  }
  at("2026-07-25");
  for (const month of ["2026-02", "2026-03", "2026-04", "2026-05"]) await step(`KDV ${month}`, api.post("/api/workspace/tax/vat-offset", { month }));
  await step("kilit 2026-05-31", api.put("/api/admin/period-lock", { lockedUntil: "2026-05-31", force: true }));
  // kilitten sonra: kilitli dönem faturasına iade + aynı gün tahsilat (ders 31), A'nın 2. faturasına kısmi iade
  at("2026-07-27");
  await inv("A iade kilit sonrası (f1)", { kind: "sale_return", originalId: f1.id, issueDate: "2026-07-27", lines: [{ originLineId: d1.lines[0].id, qty: 1 }] });
  await step("A aynı gün tahsilat", api.post(`/api/workspace/accounts/${A}/entries`, { kind: "in", amount: "300", date: "2026-07-27", method: "cash", similarOk: true }));
  const d2 = await step("f2 detay", api.get(`/api/workspace/invoices/${f2.id}`));
  at("2026-07-28");
  await inv("A iade f2 kısmi", { kind: "sale_return", originalId: f2.id, issueDate: "2026-07-28", lines: [{ originLineId: d2.lines[0].id, qty: 0.5 }] });
  const d3 = await step("f3 detay", api.get(`/api/workspace/invoices/${f3.id}`));
  at("2026-07-29");
  await inv("D iade (POS'lu fatura)", { kind: "sale_return", originalId: f3.id, issueDate: "2026-07-29", lines: [{ originLineId: d3.lines[0].id, qty: 0.2 }] });
  at("2026-08-10");
  await inv("A satış 3", { kind: "sale", accountId: A, issueDate: "2026-08-10", dueDate: "2026-09-10", lines: [{ itemId: U, name: "Ürün Bir", qty: 2, unitPrice: 600, discountRate: 0, vatRate: 20 }] });
  at("2026-08-11");
  await step("U stok çıkış", api.post(`/api/workspace/stock/${U}/moves`, { pay: "none", note: "fire", kind: "out", qty: "1", date: "2026-08-11" }));
  at("2026-08-12");
  await step("A tahsilat 2", api.post(`/api/workspace/accounts/${A}/entries`, { kind: "in", amount: "500", date: "2026-08-12", method: "cash", similarOk: true }));
  clock.set(NOW);

  // ---------- okuma ----------
  const dump = {};
  const get = async (url, tag = "") => {
    const r = await api.get(url);
    dump[tag + url.replace(/[0-9a-z]+-[0-9a-f]{8}-[0-9a-f-]{27}/g, "<id>")] = { status: r.status, data: r.data };
  };
  const ids = { A, B, C, D, U, plan: plan.id };
  for (const u of ["/api/workspace/accounts", "/api/workspace/accounts/group-summary", "/api/workspace/ledger", "/api/workspace/ledger/integrity", "/api/workspace/overview", "/api/workspace/overview/mizan", "/api/workspace/overview/nakit-akisi", "/api/workspace/overview/vade-takip", "/api/workspace/invoices", "/api/workspace/stock", "/api/workspace/tax", "/api/workspace/tax/vat-offset", "/api/workspace/plans", "/api/workspace/cash", "/api/workspace/cheques", "/api/workspace/dues", "/api/workspace/profile", `${BANK}/summary`, `${BANK}/balances`, `${BANK}/sub-trial`, `${BANK}/accounts`, `${BANK}/movements`, `${BANK}/pos/sales`, `${BANK}/pos/calendar`, `${BANK}/pos/commission-invoices`, "/api/workspace/financial-statements/income-statement", "/api/workspace/financial-statements/balance-sheet", "/api/workspace/financial-statements/stock-valuation"]) await get(u);
  for (const [k, id] of Object.entries(ids)) {
    if (k === "U") await get(`/api/workspace/stock/${id}`, k);
    else if (k === "plan") await get(`/api/workspace/plans/${id}`, k);
    else {
      await get(`/api/workspace/accounts/${id}`, k);
      await get(`/api/workspace/overview/ekstre?account=${id}&from=2026-01-01&to=2027-01-05`, k); await get(`/api/workspace/report-center/cari-ekstre?account=${id}&from=2026-01-01&to=2027-01-05`, k);
      await get(`/api/workspace/invoices/returnable?side=${k === "B" ? "purchase" : "sale"}&account=${id}`, k);
    }
  }
  let n = 0;
  for (const row of side.server.app.store.all("SELECT id FROM invoices ORDER BY rowid")) await get(`/api/workspace/invoices/${row.id}`, `F${n++}`);
  const rc = await api.get("/api/workspace/report-center");
  const list = rc.data?.data?.reports || rc.data?.data?.list || rc.data?.reports || [];
  dump.__rcCount = list.length;
  for (const report of list) await get(`/api/workspace/report-center/${report.id}`);
  // normalize: kimlik ve zaman damgaları
  const map = new Map();
  const norm = value => {
    if (Array.isArray(value)) return value.map(norm);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).filter(([k]) => !/^(createdAt|updatedAt|created_at|updated_at|generatedAt|etag|version|took|ms|elapsed|sessionId)$/i.test(k)).map(([k, v]) => [k, norm(v)]));
    if (typeof value === "string") {
      let s = value.replace(/[0-9a-z]+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, m => {
        if (!map.has(m)) map.set(m, `<id${map.size}>`);
        return map.get(m);
      });
      s = s.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?/g, "<ts>");
      return s;
    }
    return value;
  };
  writeFileSync(OUT, JSON.stringify({ log, dump: norm(dump) }, null, 1));
  console.log(`yazıldı ${OUT}: ${Object.keys(dump).length} uç, adım hata ${log.filter(r => r[1] !== 200).length}`);
} finally {
  await side.server.close?.();
  if (side.server.root) removeTestDir?.(side.server.root);
}
