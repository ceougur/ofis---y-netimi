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
const alisF = (c, t, ad) => ok("invoices", { kind: "purchase", accountId: c, number: `A${++n}`, issueDate: gun(ad), status: "issued", lines: [{ name: "Mal", qty: 1, unit: "Adet", unitPrice: t, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } });
const hazir = async (t = 30000, kap = 5000, x = {}) => { const c = await musteri({ type: "both", ...(x.cari || {}) }); if (kap) await kayit(c, "in", kap, "01.10"); const f = await ok("invoices", govde(c, t, x)); return { c, f }; };
const H = {
  async mahsup() { const { c, f } = await hazir(); const a = await alisF(c, 4000, "05.10"); await goster("alış 4.000", f, c); const r = await P(`invoices/${f.id}/offsets`, { counterType: "invoice", counterId: a.id, amount: 4000, date: gun("05.10") }); console.log("  mahsup", red(r)); await goster("mahsup 4.000", f, c);
    const o = (await fat(f)).closers?.find(x => /Mahsup/.test(x.label)); const g = await duzelt(f, 36000); console.log("  düzenle", red(g)); await goster("36.000", await fat(f), c); console.log(JSON.stringify(o)); },
  async kapatDus() { const { c, f } = await hazir(); const r = await k.admin.put(`${W}/plans/${f.planId}`, { status: "closed", closeRule: "waive", waive: true }); console.log("  kapat", red(r)); await goster("kapalı", f, c); const r2 = await k.admin.put(`${W}/plans/${f.planId}`, { status: "active" }); console.log("  aç", red(r2)); await goster("açık", f, c); },
  async supheli() { const { c, f } = await hazir(); const r = await P(`accounts/${c}/doubtful`, { amount: 10000, date: gun("05.10"), reason: "other" }); console.log("  şüpheli", red(r)); await goster("şüpheli 10.000", f, c); const t = (await get(`accounts/${c}`)).totals; console.log("  ", JSON.stringify(t).slice(0, 400)); },
  async iptalOdemeli() { const { c, f } = await hazir(); await ok(`plans/${f.planId}/entries`, { kind: "in", amount: 5000, date: gun("05.10"), method: "cash" }); const r = await P(`invoices/${f.id}/cancel`, { reason: "x" }); console.log("  iptal", red(r)); console.log("  ", JSON.stringify(await cari(c))); },
  async doviz() { const c = await musteri(); await kayit(c, "in", 5000, "01.10"); const b = { ...govde(c, 1000), currency: "USD", rate: 40 }; console.log("  hesap", JSON.stringify((await ok("invoices/calc", b)).advance)); const f = await ok("invoices", b); await goster("1.000 USD × 40", f, c); const e = duzenleGovdesi(await fat(f)); const g = await P(`invoices/${f.id}/edit`, { ...e, rate: 42 }); console.log("  kur 42", red(g)); await goster("42", await fat(f), c); },
  async kurus() { const c = await musteri(); await kayit(c, "in", 29999.98, "01.10"); const f = await ok("invoices", govde(c, 30000)); await goster("kapora 29.999,98", f, c); },
  async pdfYazi() { const { f } = await hazir(); const p = (await fat(f)).payment; console.log("  ", JSON.stringify(p)); },
  async kaporaSilVadeTakip() { const { c, f } = await hazir(); const e = (await get(`accounts/${c}`)).entries.find(x => x.kind === "in"); bekle(await k.admin.del(`${W}/accounts/${c}/entries/${e.id}`)); saat("06.10"); await goster("ertesi gün", f, c); for (const r of ["taksit-vadeleri?from=2026-01-01&to=2027-12-31", "geciken-taksitler", "alacak-yaslandirma", "taksit-kartlari?planStatus=all", "kontrol-edilecek-taksit-kartlari"]) { const d = await get(`report-center/${r}`); console.log("  ", r.split("?")[0], JSON.stringify(d.headers), JSON.stringify(d.rows).slice(0, 700), JSON.stringify(d.totals ?? d.summary ?? "").slice(0, 300)); } },
  async raporKaporali() { const { c, f } = await hazir(); saat("15.11"); for (const r of ["taksit-vadeleri?from=2026-01-01&to=2027-12-31", "geciken-taksitler", "alacak-yaslandirma", "taksit-kartlari?planStatus=all", "kontrol-edilecek-taksit-kartlari"]) { const d = await get(`report-center/${r}`); console.log("  ", r.split("?")[0], JSON.stringify(d.headers), JSON.stringify(d.rows).slice(0, 900), JSON.stringify(d.totals ?? d.summary ?? "").slice(0, 300)); } },
  async cekKarsiliksiz() { const c = await musteri(); const ck = await ok("cheques", { direction: "in", instrument: "cheque", accountId: c, amount: 5000, dueDate: gun("20.10"), serialNo: "1", bank: "X", issueDate: gun("01.10") }); const f = await ok("invoices", govde(c, 30000)); await goster("çekle", f, c); saat("20.10"); console.log("  ", red(await P(`cheques/${ck.id}/actions`, { action: "bounce", date: gun("20.10"), method: "cash" })).slice(0, 120)); await goster("karşılıksız", f, c); const g = await duzelt(f, 31000); await goster("31.000 oldu", await fat(f), c); },
  async tarihOncesi() { const { c, f } = await hazir(); const g = await duzelt(f, 0, { issueDate: gun("30.09") }); console.log("  30.09'a alındı", red(g).slice(0, 200)); await goster("", await fat(f), c); const h = await duzelt(f, 31000); await goster("31.000", await fat(f), c); },
  async otoDagitSonraDuzenle() { const { c, f } = await hazir(); await P(`plans/${f.planId}/distribute`, { count: 10, firstDue: gun("10.11"), everyMonths: 1 }); const g = await duzelt(f, 31000); console.log("  ", red(g).slice(0, 150)); await goster("10'a dağıtılmış kart, fatura 31.000", await fat(f), c); },
  async taksitEkle() { const { c, f } = await hazir(); await ok(`plans/${f.planId}/items`, { dueDate: gun("10.04.2027"), amount: 5000 }); await goster("uyarıya uyuldu: +Taksit 5.000", f, c); const g = await duzelt(f, 36000); console.log("  ", red(g).slice(0, 150)); await goster("36.000", await fat(f), c); },
};
for (const [ad, fn] of Object.entries(H)) { if (suz && !ad.includes(suz)) continue;
  k = await kur({ time: "2026-10-05T09:00:00" }); console.log(ad);
  try { await fn(); } catch (e) { console.log("  HATA", e.message.slice(0, 500)); }
  const d = bekle(await k.admin.get(`${W}/ledger/integrity`)); if (!d.ok) console.log("  MUTABAKAT KIRIK", JSON.stringify(d.checks.filter(x => !x.ok)).slice(0, 500));
  await k.server.close(); }
