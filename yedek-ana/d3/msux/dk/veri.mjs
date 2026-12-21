// ortak veri — (1)(b): zengin veri; oturumda kilit gidiş gelişinin DÖRT biçimi ↔ kâhin (aynı adımlar devirden önce, Ocak kayıtlarından SONRA).
import { ac, bitir, devret, fark, hal, istemci, kapat, K, L, PAY, lockOf, liveOf, nedenler, yenileBaslat, archiveFileOf, dataDirOf, read } from "./ort.mjs";
const GUN = "2026-12-30";
export async function veri(side) {
  const c = istemci(side); const ids = {};
  await side.api.post(c.u("/api/workspace/bank/setup/dismiss"), {});
  const cari = async (k, name, type = "customer") => (ids[k] = (await c.post(name, "/api/workspace/accounts", { name, type, registeredOn: "2026-06-01" })).id);
  for (const [k, n, t] of [["borc", "Borç"], ["ken", "Kendi Kart"], ["kap", "Kapsayan"], ["bag", "Bağsız"], ["cek", "Çekli"], ["pos", "Poslu"], ["ted", "Tedarikçi", "supplier"], ["ift", "İade Tam"]]) await cari(k, n, t);
  await c.post("kasa", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" });
  ids.b = (await c.post("banka", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ziraat", kind: "demand", currency: "TRY", usePos: true, useCheque: true, opening: { date: "2026-01-01", amount: "0", confirmed: true } })).id;
  await c.post("pos", "/api/workspace/bank/pos", { name: "Mağaza POS", bankAccountId: ids.b, kind: "physical", providerKind: "bank", tax: "bsmv_incl", valorRule: "business", valorDays: 2, installmentPayout: "monthly", provisionDays: 0, refundCommission: "none", validFrom: "2026-01-01", rates: [{ installments: 1, rate: "2,5" }] });
  ids.posId = read(liveOf(side, side.company), "SELECT id FROM pos_terminals")[0].id;
  const giris = (k, body) => c.post(`${k} ${body.kind}`, `/api/workspace/accounts/${ids[k]}/entries`, { similarOk: true, cashForce: true, note: "x", method: "cash", ...body });
  const satis = (k, issueDate, price, qty = 1, payment = PAY, vat = 0, extra = {}) => c.post(`${k} satış`, "/api/workspace/invoices", { kind: "sale", accountId: ids[k], issueDate, lines: L(price, qty, vat), payment, force: true, cashForce: true, ...extra });
  const satir = async id => (await c.get("f", `/api/workspace/invoices/${id}`)).lines[0].id;
  const iade = async (k, id, issueDate, qty = 1) => c.post("iade", "/api/workspace/invoices", { kind: "sale_return", accountId: ids[k], originalId: id, issueDate, lines: [{ originLineId: await satir(id), qty }], payment: {}, force: true, cashForce: true });
  const d = await giris("borc", { kind: "debt", amount: "700", date: GUN }); ids.entry = d.entry?.id || d.entryId || d.id;
  // Kendi kartı: 5 × 300; iadeler 05.12, 30.12 ve 03.01; kart tahsilatı 16.12, 04.01; kart seçmeden 100 (02.01)
  const f1 = await satis("ken", "2026-12-01", 300, 5, { ...PAY, rest: "installments", installments: { count: 5, firstDue: "2026-12-10" } }); ids.f1 = f1.id; ids.p1 = f1.planId || f1.plan.id;
  const f2 = await satis("kap", "2026-12-01", 300, 4); ids.f2 = f2.id;
  await c.post("kart tahsilat", `/api/workspace/plans/${ids.p1}/entries`, { kind: "in", amount: "250", method: "cash", date: "2026-12-16", cashForce: true });
  await iade("ken", ids.f1, "2026-12-05");
  // Kapsayan kart
  const pm = await c.post("kapsayan kart", "/api/workspace/plans", { name: "Kart M", registeredOn: "2026-12-02", total: "1200,00", accountId: ids.kap, mode: "auto", count: "4", firstDue: "2026-12-20", coversBalance: true }); ids.p2 = pm.id ?? pm.plan?.id;
  await satis("bag", "2026-12-10", 600, 1, { ...PAY, dueDate: "2026-12-10" });
  await satis("cek", "2026-12-11", 1000); await satis("pos", "2026-12-11", 900);
  const f4 = await satis("ift", "2026-12-12", 200, 3); ids.f4 = f4.id; await giris("ift", { kind: "in", amount: "300", date: "2026-12-29", invoiceId: ids.f4 });
  ids.c1 = (await c.post("çek", "/api/workspace/cheques", { direction: "in", instrument: "cheque", accountId: ids.cek, amount: "400", issueDate: GUN, dueDate: "2027-01-03", serialNo: "C-1", bank: "Ziraat" })).id;
  await iade("ken", ids.f1, GUN); await iade("kap", ids.f2, GUN); await iade("ift", ids.f4, GUN, 2);
  await satis("bag", GUN, 250, 1, { ...PAY, dueDate: "2027-01-20" });
  await giris("pos", { kind: "in", amount: "400", date: "2026-12-15", method: "card", posId: ids.posId, posInstallments: 1 });
  await giris("pos", { kind: "in", amount: "200", date: GUN, method: "card", posId: ids.posId, posInstallments: 1 });
  await c.post("alış", "/api/workspace/invoices", { kind: "purchase", accountId: ids.ted, number: "AL-1", issueDate: "2026-12-14", lines: L(800, 1, 0), payment: PAY, force: true });
  await giris("ted", { kind: "out", amount: "300", date: GUN });
  await c.kilit(K);
  // Ocak
  await iade("ken", ids.f1, "2027-01-03"); await iade("kap", ids.f2, "2027-01-03");
  await c.post("kart tahsilat Ocak", `/api/workspace/plans/${ids.p1}/entries`, { kind: "in", amount: "120", method: "cash", date: "2027-01-04", cashForce: true });
  await c.post("kapsayan tahsilat Ocak", `/api/workspace/plans/${ids.p2}/entries`, { kind: "in", amount: "150", method: "cash", date: "2027-01-04", cashForce: true });
  await giris("ken", { kind: "in", amount: "100", date: "2027-01-02" });
  await giris("kap", { kind: "in", amount: "70", date: "2027-01-02" });
  await giris("bag", { kind: "in", amount: "100", date: "2027-01-02" });
  await giris("ted", { kind: "out", amount: "50", date: "2027-01-02" });
  await giris("pos", { kind: "in", amount: "60", date: "2027-01-04", method: "card", posId: ids.posId, posInstallments: 1 });
  return ids;
}
export async function duzelt(c, ids) {
  await c.put("700→900", `/api/workspace/accounts/${ids.borc}/entries/${ids.entry}`, { kind: "debt", amount: "900", date: GUN, note: "x" });
  await c.post("yeni 200", "/api/workspace/invoices", { kind: "sale", accountId: ids.borc, issueDate: GUN, lines: L(200), payment: { ...PAY, dueDate: "2027-02-20" }, force: true });
  await c.post("ken yeni tahsilat", `/api/workspace/accounts/${ids.ken}/entries`, { similarOk: true, cashForce: true, note: "geç", method: "cash", kind: "in", amount: "90", date: GUN });
  await c.post("ted yeni alış", "/api/workspace/invoices", { kind: "purchase", accountId: ids.ted, number: "AL-2", issueDate: GUN, lines: L(130), payment: PAY, force: true });
  // POS tahsilatı (30.12, valörü 04.01) oturumda bankaya anında aktarılır → K sonrası satır; kilitten bağımsız ve farktan önce de var (s2-ksonrasi.mjs) — karşılaştırmaya katılmaz.
}
