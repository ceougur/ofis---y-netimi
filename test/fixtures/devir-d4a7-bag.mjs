// 2.5.2 D4a TUR 7 — ortak senaryo (İş 2 'bekleyen' sınıfı ve İş 1 (f) Devri Yenile okuyucusu): Ocak'ta ≤K faturaya nakit / çek / havale ile Kapatılacak Fatura, K'de kapanmış faturaya
// nakit ve çek bağı, iki tarafı ≤K mahsup, karşısı ≤K mahsup, karşısı ≤K Alacak Yaz satırı olan mahsup (mutasyon M17'de eklendi — Yenile okuyucusunun 'entry' karşı belgesi),
// iade → asıl (d3-bag deseni). Veri programın KENDİ API'sinden (ders 17); saat sahte (ders 13).
import { must } from "../banka-210-ortak.mjs";
import { NOW } from "./devir-d4b1-ortak.mjs";

const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const line = (price, qty = 1) => [{ name: "Hizmet", qty, unitPrice: price, discountRate: 0, vatRate: 0 }];

export async function bagSenaryosu(side) {
  const api = side.api;
  const clock = side.server.clock;
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const ids = {};
  clock.set("2026-11-01T10:00:00+03:00");
  for (const [key, name, type] of [["a1", "Bağ Bir", "customer"], ["a2", "Bağ İki", "customer"], ["a4", "Bağ Dört", "customer"], ["a5", "Bağ Beş", "customer"], ["a6", "Bağ Altı", "customer"], ["a9", "Bağ Dokuz", "customer"], ["b1", "Mahsup Bir", "other"], ["b2", "Mahsup İki", "other"]]) {
    ids[key] = (await must(key, api.post("/api/workspace/accounts", { name, type }))).id;
  }
  ids.bank = (await must("banka", api.post("/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", currency: "TRY", useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } }))).id;
  const sale = async (label, account, issueDate, price, dueDate, qty = 1) => (await must(label, api.post("/api/workspace/invoices", { kind: "sale", accountId: account, issueDate, lines: line(price, qty), payment: dueDate ? { ...pay, dueDate } : pay, force: true }))).id;
  const purchase = async (label, account, number, issueDate, price) => (await must(label, api.post("/api/workspace/invoices", { kind: "purchase", accountId: account, number, issueDate, lines: line(price), payment: pay, force: true }))).id;
  const entry = (label, account, body) => must(label, api.post(`/api/workspace/accounts/${account}/entries`, { similarOk: true, cashForce: true, ...body }));
  clock.set("2026-12-20T10:00:00+03:00");
  ids.f1 = await sale("F1", ids.a1, "2026-11-01", 1000, "2026-12-01");
  ids.f10 = await sale("F10", ids.a9, "2026-11-02", 250, "2026-11-10");
  ids.f2 = await sale("F2", ids.a2, "2026-11-05", 500, "2026-11-10");
  ids.f2b = await sale("F2b", ids.a2, "2026-11-06", 300, "2026-12-15");
  await entry("A2 bağsız", ids.a2, { kind: "in", amount: "500", date: "2026-11-20", note: "Bağsız", method: "cash" });
  await entry("A9 ≤K kapatan", ids.a9, { kind: "in", amount: "250", date: "2026-11-15", note: "Kapattı", method: "cash", invoiceId: ids.f10 });
  ids.fb1 = await sale("FB1", ids.b1, "2026-12-01", 700, "2026-12-20");
  ids.fb2 = await purchase("FB2", ids.b1, "AL-B2", "2026-12-02", 200);
  ids.fb5 = await sale("FB5", ids.b2, "2026-12-02", 400, "2026-12-20");
  ids.fb4 = await purchase("FB4", ids.b2, "AL-B4", "2026-12-03", 150);
  ids.f5 = await sale("F5", ids.a4, "2026-12-10", 300, "2027-01-10", 2);
  ids.f6 = await sale("F6", ids.a5, "2026-12-15", 400, "2026-12-25");
  ids.f7 = await sale("F7", ids.a6, "2026-12-18", 200, "2026-12-18");
  ids.a7 = (await must("a7", api.post("/api/workspace/accounts", { name: "Bağ Yedi", type: "customer" }))).id;
  ids.cr7 = (await entry("A7 Alacak Yaz ≤K", ids.a7, { kind: "credit", amount: "150", date: "2026-12-05", note: "İndirim" })).entryId;
  clock.set(NOW.time);
  ids.chq = (await must("A5 çek (Kapatılacak Fatura F6 — K'de açık)", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.a5, amount: "400", issueDate: "2027-01-02", dueDate: "2027-03-05", serialNo: "D4A7-BAG-1", bank: "Ziraat", invoiceId: ids.f6 }))).id;
  ids.chq2 = (await must("A9 çek (Kapatılacak Fatura F10 — K'de kapanmış)", api.post("/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.a9, amount: "100", issueDate: "2027-01-02", dueDate: "2027-03-05", serialNo: "D4A7-BAG-2", bank: "Ziraat", invoiceId: ids.f10 }))).id;
  await entry("A6 havale F7", ids.a6, { kind: "in", amount: "200", date: "2027-01-02", note: "Havale", method: "bank", bankAccountId: ids.bank, invoiceId: ids.f7 });
  await entry("A1 nakit F1", ids.a1, { kind: "in", amount: "400", date: "2027-01-02", note: "Ocak", method: "cash", invoiceId: ids.f1 });
  await entry("A2 kapanmış F2", ids.a2, { kind: "in", amount: "500", date: "2027-01-03", note: "Ocak", method: "cash", invoiceId: ids.f2 });
  await must("B1 mahsup ≤K belgeler", api.post(`/api/workspace/invoices/${ids.fb1}/offsets`, { counterType: "invoice", counterId: ids.fb2, amount: "200", date: "2027-01-03" }));
  ids.fb3 = await sale("FB3", ids.b2, "2027-01-03", 300, "2027-01-30");
  await must("B2 mahsup karşı ≤K", api.post(`/api/workspace/invoices/${ids.fb3}/offsets`, { counterType: "invoice", counterId: ids.fb4, amount: "150", date: "2027-01-04" }));
  ids.fb7 = await sale("FB7", ids.a7, "2027-01-05", 400, "2027-01-30");
  await must("A7 mahsup karşı ≤K Alacak Yaz", api.post(`/api/workspace/invoices/${ids.fb7}/offsets`, { counterType: "entry", counterId: ids.cr7, amount: "150", date: "2027-01-05" }));
  const f5 = await must("F5 oku", api.get(`/api/workspace/invoices/${ids.f5}`));
  ids.r5 = (await must("A4 iade F5", api.post("/api/workspace/invoices", { kind: "sale_return", originalId: ids.f5, issueDate: "2027-01-04", lines: [{ originLineId: f5.lines[0].id, qty: 1 }], payment: {} }))).id;
  return ids;
}
