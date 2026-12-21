// dk-g1 — madde 1 sondası: cari kartı hareket satırının `remaining` alanı ↔ Tahsilat Takvimi / Vade Takip; sınıf dışı kart ödemeleri alan almamalı.
// Kullanım: node <betik> <ağaç>. Cari A: kilitli POS iadesi (açık kalem) + elle Ödeme / Kredi Kartı / POS terminali (fatura bağı yok) + aynı yoldan faturaya bağlı ödeme.
// Cari B (tedarikçi): Kredi Kartı ile ödeme (kart hesabı — POS değil). Cari C: kilitsiz POS iadesi (asıl tahsilattan düşer).
const [tree] = process.argv.slice(2);
await import(`${tree}/test/fixtures/surec-saati-sabah.mjs`);
const P = await import(`${tree}/test/banka-220-pos-ortak.mjs`);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const L = (name, price) => ({ name, qty: 1, unitPrice: price, discountRate: 0, vatRate: 0 });
const k = P.kurus;
const ctx = await P.bootBank({ now: { time: "2026-10-05T10:00:00+03:00", fixed: true } });
const clock = iso => ctx.server.clock.set(iso);
const api = ctx.api;
const out = { tree: tree.split("/").pop(), tz: process.env.TZ || "" };
try {
  const acc = await P.openAcceptanceAccounts(api);
  const pos = await P.openPos(api, P.ziraatPos(acc.ziraat.id));
  const kartHesap = await P.must("kart hesabı", api.post("/api/workspace/bank/accounts", { bankName: "Garanti BBVA", name: "Şirket Kartı", kind: "card", currency: "TRY", creditLimit: "10.000", opening: { date: "2026-10-01", amount: "0", confirmed: true } }));
  const kartId = kartHesap.id || kartHesap.account?.id;
  const A = (await P.must("cari A", api.post("/api/workspace/accounts", { name: "Pos Kalem A", type: "customer" }))).id;
  const Cc = (await P.must("cari C", api.post("/api/workspace/accounts", { name: "Pos Kilitsiz C", type: "customer" }))).id;
  const B = (await P.must("cari B", api.post("/api/workspace/accounts", { name: "Tedarikçi B", type: "supplier" }))).id;
  const f2 = await P.must("F2", api.post("/api/workspace/invoices", { kind: "sale", accountId: A, issueDate: "2026-09-20", lines: [L("Hizmet F2", 500)], payment: pay, force: true }));
  const f4 = await P.must("F4", api.post("/api/workspace/invoices", { kind: "sale", accountId: A, issueDate: "2026-09-21", lines: [L("Hizmet F4", 250)], payment: pay, force: true }));
  await P.must("POS tahsilatı", api.post(`/api/workspace/accounts/${A}/entries`, { kind: "in", method: "card", amount: "500", date: "2026-10-05", posId: pos.id, note: "POS", invoiceId: f2.id }));
  const fc = await P.must("FC", api.post("/api/workspace/invoices", { kind: "sale", accountId: Cc, issueDate: "2026-09-22", lines: [L("Hizmet FC", 400)], payment: pay, force: true }));
  await P.must("POS tahsilatı C", api.post(`/api/workspace/accounts/${Cc}/entries`, { kind: "in", method: "card", amount: "400", date: "2026-10-05", posId: pos.id, note: "POS C", invoiceId: fc.id }));
  clock("2026-10-31T12:00:00+03:00");
  await P.must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-10-31", force: true }));
  clock("2026-11-05T10:00:00+03:00");
  const sales = ctx.store.all("SELECT * FROM pos_sales WHERE kind = 'sale' ORDER BY rowid");
  out.satislar = sales.length;
  await P.must("POS iadesi A", api.post(`${P.BANK}/pos/sales/${sales[0].id}/refund`, { amount: "100", date: "2026-11-05", note: "POS İadesi" }));
  // C'nin satışı kilitli dönemde; kilitsiz dosyayı ayrıca taban/aday aynı mı diye görmek için C'nin iadesi de (kilitliyken — ayrı kalem)
  await P.must("POS iadesi C", api.post(`${P.BANK}/pos/sales/${sales[1].id}/refund`, { amount: "150", date: "2026-11-05", note: "POS İadesi C" }));
  const elle = await api.post(`/api/workspace/accounts/${A}/entries`, { kind: "out", method: "card", amount: "70", date: "2026-11-05", posId: pos.id, note: "Elle kart ödemesi (POS)", similarOk: true });
  out.elle = `${elle.status} ${JSON.stringify(elle.data).slice(0, 200)}`;
  const elleBagli = await api.post(`/api/workspace/accounts/${A}/entries`, { kind: "out", method: "card", amount: "30", date: "2026-11-05", posId: pos.id, note: "Elle kart ödemesi faturaya bağlı", invoiceId: f4.id, similarOk: true });
  out.elleBagli = `${elleBagli.status} ${JSON.stringify(elleBagli.data).slice(0, 200)}`;
  const kart = await api.post(`/api/workspace/accounts/${B}/entries`, { kind: "out", method: "card", amount: "90", date: "2026-11-05", bankAccountId: kartId, note: "Tedarikçiye kartla", similarOk: true });
  out.tedarikci = `${kart.status} ${JSON.stringify(kart.data).slice(0, 200)}`;
  clock("2026-11-10T10:00:00+03:00");
  const takvim = (await P.must("Tahsilat Takvimi", api.get("/api/workspace/dues"))).items;
  out.kartFin = ctx.store.all("SELECT fin_ref AS f, amount FROM account_entries WHERE account_id = ?", B).map(r => `${r.amount}:${r.f === kartId ? "kart hesabı" : r.f}`);
  const vade = (await P.must("Vade Takip", api.get("/api/workspace/overview/vade-takip?preset=open"))).rows;
  out.cariler = {};
  for (const [ad, id] of [["A", A], ["C", Cc], ["B", B]]) {
    const card = await P.must("cari kartı", api.get(`/api/workspace/accounts/${id}`));
    out.cariler[ad] = {
      bakiye: k(card.totals.balance),
      gecikmis: k(card.totals.overdueDebt),
      satirlar: card.entries.map(e => {
        const db = ctx.store.get("SELECT fin_ref AS f, invoice_id AS i, source AS s FROM account_entries WHERE id = ?", e.id) || {};
        return `${e.date}:${e.kind}:${e.method || ""}:${k(e.amount)}:fin=${db.f ? (db.f === pos.id ? "POS" : "diger") : ""}:inv=${db.i ? "var" : ""}:src=${db.s || ""}:kalan=${"remaining" in e ? k(e.remaining) : "yok"}:takvim=${takvim.filter(t => t.entryId === e.id).map(t => k(t.amount)).join("+")}:vade=${vade.filter(r => JSON.stringify(r).includes(e.id)).map(r => k(r.amount)).join("+")}`;
      }),
    };
  }
} catch (error) {
  out.hata = String(error?.stack || error).slice(0, 600);
} finally {
  await ctx.server.close();
}
console.log(JSON.stringify(out, null, 1));
