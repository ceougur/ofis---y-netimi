// kapora hücreleri: node k1.mjs <ağaç> [süzgeç]
const [agac, suz = ""] = process.argv.slice(2);
const { W, bekle, kur } = await import(`${agac}/test/fixtures/teklif-258.mjs`);
const { duzenleGovdesi, faturaGovdesi } = await import(`${agac}/test/fixtures/siparis-fatura-258.mjs`);
const gun = ad => `${ad.length > 5 ? ad.slice(6) : 2026}-${ad.slice(3, 5)}-${ad.slice(0, 2)}`;
let k, n = 0;
const P = async (u, b) => { const r = await k.admin.post(`${W}/${u}`, b); return r; };
const ok = async (u, b) => bekle(await P(u, b));
const get = async u => bekle(await k.admin.get(`${W}/${u}`));
const red = r => r.status === 200 ? "200" : `${r.status} ${JSON.stringify(r.data ?? r.body).slice(0, 330)}`;
const saat = ad => k.server.clock.set(new Date(`${gun(ad)}T09:00:00`));
const musteri = async (x = {}) => (await k.cari(`M${++n} Ltd`, x)).id;
const kayit = (c, kind, amount, ad, x = {}) => ok(`accounts/${c}/entries`, { kind, amount, date: gun(ad), ...(kind === "in" || kind === "out" ? { method: "cash" } : { dueDate: gun(ad) }), ...x });
const govde = (c, t, { kutu = true, tarih = "05.10", adet = 5, ilk = "10.11", pesin = 0, ...x } = {}) => ({ kind: "sale", profile: "KAGIT", accountId: c, issueDate: gun(tarih), status: "issued", lines: [{ name: "Mutfak", qty: 10, unit: "Adet", unitPrice: t / 10, vatRate: 0 }],
  payment: { cash: pesin ? [{ amount: pesin, method: "cash", lineKey: "p" }] : [], cheques: [], endorse: [], rest: adet ? "installments" : "open", ...(adet ? { installments: { count: adet, firstDue: gun(ilk), everyMonths: 1 } } : {}), deductAdvance: kutu }, ...x });
const kart = async f => { if (!f.planId) return "kart yok"; const d = await get(`plans/${f.planId}`); const p = d.plan || d; const t = p.totals; return { T: t.total, tak: p.items.map(i => `${i.amount}/${i.remaining}`).join(" "), kalan: t.remaining, odenen: t.paid, gecik: t.overdue, unplanned: t.unplanned, iade: t.returned, ind: t.discount, durum: p.state || p.status }; };
const cari = async c => { const { totals: t, plans } = await get(`accounts/${c}`); return { bakiye: t.balance, gecikmis: t.overdueDebt, kartlar: (plans || []).map(p => p.totals.remaining) }; };
const goster = async (ad, f, c) => console.log(`  ${ad}:`, JSON.stringify(await kart(f)), JSON.stringify(await cari(c)));
const fat = async f => get(`invoices/${f.id}`);
const duzelt = async (f, t, x = {}) => { const e = duzenleGovdesi(await fat(f)); return P(`invoices/${f.id}/edit`, { ...e, ...(t ? { lines: [{ ...e.lines[0], unitPrice: t / 10 }] } : {}), ...x, payment: { ...e.payment, ...(x.payment || {}) } }); };
const H = {
  async karttanOde() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); await goster("kesildi", f, c);
    saat("10.11"); await ok(`plans/${f.planId}/entries`, { kind: "in", amount: 5000, date: gun("10.11"), method: "cash" }); await goster("10.11 karttan 5.000", f, c);
    for (let i = 0; i < 4; i++) await ok(`plans/${f.planId}/entries`, { kind: "in", amount: 5000, date: gun("10.11"), method: "cash" }); await goster("bütün taksitler karttan", f, c);
    console.log("  fazlası:", red(await P(`plans/${f.planId}/entries`, { kind: "in", amount: 5000, date: gun("10.11"), method: "cash" })));
    const e = (await get(`accounts/${c}`)).entries.find(x => x.kind === "in" && x.date === gun("01.10")); console.log("  kapora sil", red(await k.admin.del(`${W}/accounts/${c}/entries/${e.id}`))); await goster("kapora silindi", f, c); },
  async kaporaSilKarttanYaz() { const c = await musteri(); const e = await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); const id = (await get(`accounts/${c}`)).entries.find(x => x.kind === "in").id;
    bekle(await k.admin.del(`${W}/accounts/${c}/entries/${id}`)); await ok(`plans/${f.planId}/entries`, { kind: "in", amount: 5000, date: gun("05.10"), method: "cash" }); await goster("karttan yeniden", f, c); },
  async kaporaDuzelt() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); const e = (await get(`accounts/${c}`)).entries.find(x => x.kind === "in");
    const r = await k.admin.put(`${W}/accounts/${c}/entries/${e.id}`, { kind: "in", amount: 7000, date: gun("01.10"), method: "cash" }); console.log(" ", red(r)); await goster("7.000 oldu", f, c); const g = bekle(await duzelt(f, 31000)); await goster("fatura 31.000", g, c); },
  async buyukIade() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); const l = (await fat(f)).lines[0].id;
    for (const q of [9, 10, 8]) { const r = await ok("invoices", { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: gun("05.10"), status: "issued", lines: [{ originLineId: l, qty: q }], payment: { cash: [] } }); await goster(`iade ${q}`, f, c);
      bekle(await P(`invoices/${r.id}/cancel`, { reason: "y" })); await goster(`iptal`, f, c); } },
  async iadeKaporaSonraDegisim() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); const l = (await fat(f)).lines[0].id; const e = (await get(`accounts/${c}`)).entries.find(x => x.kind === "in");
    const r = await ok("invoices", { kind: "sale_return", profile: "KAGIT", originalId: f.id, issueDate: gun("05.10"), status: "issued", lines: [{ originLineId: l, qty: 2 }], payment: { cash: [] } }); await goster("iade 6.000", f, c);
    bekle(await k.admin.del(`${W}/accounts/${c}/entries/${e.id}`)); await goster("kapora silindi", f, c);
    const ed = duzenleGovdesi(await fat(r)); const rr = await P(`invoices/${r.id}/edit`, { ...ed, originalId: f.id, lines: [{ originLineId: l, qty: 3 }], payment: { cash: [] } }); console.log("  iade düzenle", red(rr)); await goster("iade 9.000", f, c);
    bekle(await P(`invoices/${r.id}/cancel`, { reason: "y" })); await goster("iade iptal", f, c); },
  async alacakYaz() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); await kayit(c, "credit", 2000, "05.10"); await goster("Alacak Yaz 2.000", f, c); },
  async indirim() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); console.log(" ", red(await P(`plans/${f.planId}/discount`, { amount: 2500, spread: "equal" }))); await goster("indirim 2.500 eşit", f, c);
    console.log("  düzenle 36.000:", red(await duzelt(f, 36000))); const g = await fat(f); await goster("36.000", g, c); },
  async otomatikDagit() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000)); console.log(" ", red(await P(`plans/${f.planId}/distribute`, { total: "30.000,00", count: 10, firstDue: gun("10.11"), everyMonths: 1 }))); await goster("Otomatik Dağıt 10 taksit", f, c);
    const g = await duzelt(f, 0, { note: "x" }); console.log("  dokunmadan", red(g)); await goster("dokunmadan kaydet", await fat(f), c); },
  async cekKapora() { const c = await musteri(); const ck = await P("cheques", { direction: "in", instrument: "cheque", accountId: c, amount: 5000, dueDate: gun("20.10"), serialNo: "1", bank: "X", date: gun("01.10"), issueDate: gun("01.10"), receivedOn: gun("01.10") }); console.log("  çek", red(ck).slice(0, 80)); const f = await ok("invoices", govde(c, 30000)); await goster("çekle kapora", f, c);
    const id = (ck.data?.data ?? ck.data)?.id ?? (ck.data?.data ?? ck.data)?.cheque?.id; saat("20.10"); console.log("  karşılıksız", red(await P(`cheques/${id}/events`, { kind: "bounce", date: gun("20.10") })).slice(0, 200)); await goster("karşılıksız", f, c); },
  async iadeliKapora() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); await kayit(c, "out", 2000, "03.10"); const f = await ok("invoices", govde(c, 30000)); await goster("2.000 geri ödendi, 3.000 düşer", f, c); },
  async alacakAcilis() { const c = await musteri(); await kayit(c, "credit", 5000, "01.10"); const h = await ok("invoices/calc", govde(c, 30000)); console.log("  hesap", JSON.stringify(h.advance)); const f = await ok("invoices", govde(c, 30000)); await goster("Alacak Yaz 5.000 önce", f, c); },
  async pesinKapora() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const f = await ok("invoices", govde(c, 30000, { pesin: 28000 })); await goster("peşin 28.000 + kapora 5.000", f, c); const g = await duzelt(f, 0, { payment: { cash: [] } }); console.log(red(g).slice(0, 100)); await goster("peşin kaldırıldı", await fat(f), c); },
  async bagliOdeme() { const c = await musteri(); await kayit(c, "in", 30000, "01.10"); const f = await ok("invoices", govde(c, 30000)); const e = (await get(`accounts/${c}`)).entries.find(x => x.kind === "in"); bekle(await k.admin.del(`${W}/accounts/${c}/entries/${e.id}`)); saat("20.10");
    await kayit(c, "in", 10000, "20.10", { invoiceId: f.id }); await goster("kapora silindi, bağlı 10.000", f, c); const g = await duzelt(f, 36000); console.log("  düzenle 36.000", red(g).slice(0, 300)); await goster("sonra", await fat(f), c); console.log("  durum", JSON.stringify((({ paid, open, payState, closers }) => ({ paid, open, payState, closers }))(await fat(f)))); },
  async kurus() { const c = await musteri(); await kayit(c, "in", 29999.98, "01.10"); console.log("  ", red(await P("invoices", govde(c, 30000)))); },
  async ikiFatura() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const a = await ok("invoices", govde(c, 4000, { adet: 2 })); const b = await ok("invoices", govde(c, 26000)); await goster("1.", a, c); await goster("2.", b, c); bekle(await P(`invoices/${a.id}/cancel`, { reason: "y" })); await goster("1. iptal → 2.", b, c);
    const g = bekle(await duzelt(b, 27000)); await goster("2. 27.000", g, c); },
};
for (const [ad, fn] of Object.entries(H)) { if (suz && !ad.includes(suz)) continue;
  k = await kur({ time: "2026-10-05T09:00:00" }); console.log(ad);
  try { await fn(); } catch (e) { console.log("  HATA", e.message.slice(0, 500)); }
  const d = bekle(await k.admin.get(`${W}/ledger/integrity`)); if (!d.ok) console.log("  MUTABAKAT KIRIK", JSON.stringify(d.checks.filter(x => !x.ok)).slice(0, 500));
  await k.server.close(); }
