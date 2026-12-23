// Kullanım: node cek.mjs <kok>
const ROOT = process.argv[2];
const { bootBank, openAccount, must, BANK } = await import(`${ROOT}/test/banka-210-hesap-ortak.mjs`);
const { integrityOf } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const W = "/api/workspace";
const { api, store, server } = await bootBank();
const P = (...a) => console.log(...a);
const ozet = r => `${r.status}${r.code ? " " + r.code : ""}${r.status === 200 ? "" : " " + (r.error || "").slice(0, 110)}`;
try {
  const m = await must("m", api.post(`${W}/accounts`, { name: "Müşteri Bir", type: "customer" }));
  const t = await must("t", api.post(`${W}/accounts`, { name: "Tedarikçi Bir", type: "supplier" }));
  const cek = (amount, serialNo, ek = {}) => ({ instrument: "cheque", amount, dueDate: "2026-12-15", serialNo, bank: "X Bank", drawer: "Keşideci", ...ek });
  const yeni = async (cheques, ek = {}) => must("fatura", api.post(`${W}/invoices`, { scenario: "service_sale", accountId: m.id, issueDate: "2026-10-02", lines: [{ name: "Hizmet", unit: "Adet", qty: 1, unitPrice: 1000, vatRate: 0 }], payment: { rest: "open", cheques }, ...ek }));
  const oku = id => must("oku", api.get(`${W}/invoices/${id}`));
  const govde = doc => ({ scenario: doc.scenario, accountId: doc.accountId, issueDate: doc.issueDate, number: doc.number, pricesIncludeVat: doc.pricesIncludeVat, note: doc.note, lines: doc.lines.map(l => ({ itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, unitPrice: l.unitPrice, vatRate: l.vatRate, ...(l.expenseCode ? { expenseCode: l.expenseCode } : {}) })), payment: { cash: doc.payment.cash, cheques: doc.payment.cheques, endorse: doc.payment.endorse, rest: "open", dueDate: doc.dueDate } });
  const evrak = id => store.all("SELECT serial_no AS no, amount, instrument AS tur, bank, drawer, due_date AS vade, issue_date AS alis FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", id).map(r => Object.values(r).join("/")).join("  ;  ");
  const duz = async (label, id, fn, dfn = b => b) => { const b = govde(await oku(id)); b.payment.cheques = fn(b.payment.cheques); const r = await api.post(`${W}/invoices/${id}/edit`, dfn(b)); P(`${label}: ${ozet(r)}\n      -> ${evrak(id)}`); return r; };
  const kart = async (id, i, body) => { const c = store.all("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL ORDER BY rowid", id)[i].id; return api.put(`${W}/cheques/${c}`, body); };

  P("== A aynı fatura, iki çek (100, 200): 1. satırın no'su 200 yapılır");
  let d = await yeni([cek(300, "A100"), cek(250, "A200")]);
  await duz("A1 ilk satır -> A200", d.id, l => [{ ...l[0], serialNo: "A200" }, l[1]]);
  d = await yeni([cek(300, "B100"), cek(250, "B200")]);
  await duz("A2 ikinci satır -> B100", d.id, l => [l[0], { ...l[1], serialNo: "B100" }]);
  d = await yeni([cek(300, "C100"), cek(250, "C200")]);
  await duz("A3 yer değiştirme", d.id, l => [{ ...l[0], serialNo: "C200" }, { ...l[1], serialNo: "C100" }]);
  d = await yeni([cek(300, "D100"), cek(250, "D200", { bank: "Y Bank" })]);
  await duz("A4 banka+no 2. satırınki", d.id, l => [{ ...l[0], serialNo: "D200", bank: "Y Bank" }, l[1]]);
  d = await yeni([cek(300, "E1"), cek(250, "E1", { instrument: "note" })]);
  await duz("A5 senet -> değil, ilk çek senede çevrilir (E1 senet 2. satırda)", d.id, l => [{ ...l[0], instrument: "note" }, l[1]]);
  d = await yeni([cek(300, "F1")]);
  await duz("A6 aynı evrak kimliği iki satırda", d.id, l => [l[0], { ...l[0], amount: 100 }]);
  d = await yeni([cek(300, "G1")]);
  await duz("A7 yeni satır ÖNE, no aynı", d.id, l => [cek(100, "G1"), l[0]]);
  const yazim = await yeni([cek(300, "H100"), cek(250, "H200")]);
  await duz("A8 no 'H200 ' boşluklu", yazim.id, l => [{ ...l[0], serialNo: " H200 " }, l[1]]);

  P("== B başka fatura / vade");
  const x = await yeni([cek(300, "J1")]); const y = await yeni([cek(200, "J2")]);
  await duz("B1 başka faturanın no'su", y.id, l => [{ ...l[0], serialNo: "J1" }]);
  const xid = store.get("SELECT id FROM cheques WHERE invoice_id = ? AND deleted_at IS NULL", x.id).id;
  await duz("B2 başka faturanın evrak kimliği + no'su", y.id, l => [{ ...l[0], id: xid, serialNo: "J1" }]);
  P("kart vade 01.10:", ozet(await kart(y.id, 0, { dueDate: "2026-10-01" })));
  await duz("B3 değişmeden", y.id, l => l);
  await duz("B4 vade 30.09", y.id, l => [{ ...l[0], dueDate: "2026-09-30" }]);
  await duz("B5 tarih ileri 03.10", y.id, l => l, b => ({ ...b, issueDate: "2026-10-03" }));
  await duz("B6 tarih geri 01.10", y.id, l => l, b => ({ ...b, issueDate: "2026-10-01" }));
  await duz("B7 kimlik düşürülmüş (id yok)", (await yeni([cek(100, "J9")])).id, l => l.map(({ id, ...r }) => r));
  P("kart vade 25.09:", ozet(await kart(y.id, 0, { dueDate: "2026-09-25" })));
  await duz("B8 tutar değişir vade aynı", y.id, l => [{ ...l[0], amount: 150 }]);
  await duz("B9 tür senet, vade aynı", y.id, l => [{ ...l[0], instrument: "note" }]);
  await duz("B10 no değişir vade aynı", y.id, l => [{ ...l[0], serialNo: "J2-Y" }]);
  await duz("B11 vade 10.12 (geçerli)", y.id, l => [{ ...l[0], dueDate: "2026-12-10" }]);

  P("== C onaylı aynı no: verilen çek, tek hesap / hesap adı değişir");
  const h = await openAccount(api, { kind: "demand", bankName: "Ziraat", name: "Vadesiz", openingDate: "2026-09-01", opening: "50.000", useCheque: true });
  const alis = async (number, cheques) => must("alış", api.post(`${W}/invoices`, { scenario: "expense_purchase", accountId: t.id, number, issueDate: "2026-10-02", lines: [{ name: "Gider", unit: "Adet", qty: 1, unitPrice: 1000, vatRate: 0, expenseCode: "other" }], payment: { rest: "open", cheques } }));
  const vc = (amount, serialNo) => ({ instrument: "cheque", amount, dueDate: "2026-12-15", serialNo, bankAccountId: h.id });
  const v1 = await alis("AL1", [vc(300, "V1")]); const v2 = await alis("AL2", [vc(200, "V2")]);
  P("kart soru:", ozet(await kart(v2.id, 0, { serialNo: "V1" })), "| yine de:", ozet(await kart(v2.id, 0, { serialNo: "V1", allowDuplicate: true })));
  P("payment:", JSON.stringify((await oku(v2.id)).payment.cheques));
  await duz("C1 değişmeden", v2.id, l => l);
  await duz("C2 tek hesap: ekran bankAccountId göndermez", v2.id, l => l.map(({ bankAccountId, ...r }) => r));
  P("hesap adı değişir:", ozet(await api.put(`${BANK}/accounts/${h.id}`, { ...(await must("h", api.get(`${BANK}/accounts/${h.id}`))), name: "Vadesiz TL" })));
  await duz("C3 değişmeden", v2.id, l => l);
  await duz("C4 v1 değişmeden", v1.id, l => l);
  const i = await integrityOf(api); P("Mutabakat:", i.ok, JSON.stringify(i.failures || []).slice(0, 300));
} catch (e) { P("HATA", e.message.slice(0, 600)); } finally { await server.close(); }
process.exit(0);
