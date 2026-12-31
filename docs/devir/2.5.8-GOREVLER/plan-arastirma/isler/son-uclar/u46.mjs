process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2]; const J = JSON.stringify;
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${R}/server/lib/logger.mjs`);
const yeni = async gun => { const s = saat(gun); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; return { s, side, p: islemler(side.api, company) }; };
const oku = async (p, C) => { const t = (await p.ok("c", p.api.get(p.w(`accounts/${C}`)))).totals; const vt = await p.ok("vt", p.api.get(p.w("overview/vade-takip?from=2025-01-01&to=2028-12-31"))); const cari = (await p.ok("l", p.api.get(p.w("accounts?limit=500")))).accounts.find(r => r.id === C); return { t, vt: vt.rows.filter(r => r.party === cari.name || r.accountId === C).map(r => `${r.date} ${r.direction} ${r.amount} ${r.label}`), liste: cari.balance }; };
console.log("===== U4 s160y (350,40 · 1.245,40 · iade 175,20 · 175,20 · 408 · bağlı 128)");
const DIZI = { "kilit yok": [], "yalnız 31.03": ["2026-03-31"], "31.03 → 31.12 (ileri)": ["2026-03-31", null, "2026-12-31"], "31.03 → 30.06 → 31.12": ["2026-03-31", null, "2026-06-30", "2026-12-31"], "31.03 → 31.12 → 30.06 (geri)": ["2026-03-31", null, "2026-12-31", "2026-06-30"], "31.03 → 31.12 → 30.06 → 31.12": ["2026-03-31", null, "2026-12-31", "2026-06-30", "2026-12-31"], "yalnız 31.12": [null, "2026-12-31"], "31.12 → 30.06 → 31.12": [null, "2026-12-31", "2026-06-30", "2026-12-31"], "31.03 → 31.12 → kaldır → 31.12": ["2026-03-31", null, "2026-12-31", "", "2026-12-31"] };
for (const [ad, d] of Object.entries(DIZI)) {
  const { s, side, p } = await yeni("2026-03-01"); const C = await p.cari("Ahmet Yılmaz");
  const f = await p.fatura(C, "2026-03-01", 2, { rest: "open" }, { fiyat: 175.2 }); s.gun("2026-03-05"); await p.kayit(C, "debt", 1245.4, "2026-03-05", { dueDate: "2027-02-19" });
  s.gun("2026-03-10"); await p.iade(C, f, "2026-03-10", 1); s.gun("2026-03-15"); await p.kayit(C, "in", 175.2, "2026-03-15"); s.gun("2026-03-22"); await p.fatura(C, "2026-03-22", 1, { rest: "open" }, { fiyat: 408 });
  const bol = d.indexOf(null); s.gun("2026-04-02"); if (bol !== 0 && d[0] !== undefined) await p.kilit(d[0]);
  s.gun("2026-05-15"); const r = await p.api.post(p.w(`accounts/${C}/entries`), { kind: "in", amount: "128", date: "2026-05-15", note: "bağlı", method: "cash", similarOk: true, cashForce: true, invoiceId: f.id });
  s.gun("2027-01-10"); if (bol >= 0) for (const k of d.slice(bol + 1)) await p.kilit(k);
  s.gun("2027-01-15"); const o = await oku(p, C); const af = await p.acikFaturalar(C);
  console.log(ad.padEnd(34), "bağ", r.status, "| bakiye", o.t.balance, "Gecikmiş", o.t.overdueDebt, "| Açık Faturalar", J(af.satirlar.map(x => [x.gun, x.kalan / 100])), "| VT", J(o.vt)); await p.mutabakat(ad); await side.server.close();
}
console.log("===== U6-a ET-18 tedarikçi");
{ const { s, side, p } = await yeni("2026-06-12"); const C = await p.cari("Tedarikçi", "supplier");
  const b = await p.kayit(C, "debt", 12000, "2026-06-12"); s.gun("2026-06-30"); await p.kayit(C, "credit", 1200, "2026-06-30"); s.gun("2026-07-05"); const f1 = await p.fatura(C, "2026-07-05", 1, { rest: "open" }, { kind: "purchase", fiyat: 12000 }); s.gun("2026-09-08"); await p.fatura(C, "2026-09-08", 1, { rest: "open" }, { kind: "purchase", fiyat: 1000 });
  s.gun("2026-11-01"); const m = await p.api.post(p.w(`invoices/${f1.id}/offsets`), { counterType: "entry", counterId: b.entryId, amount: "11000", date: "2026-11-01" }); console.log("mahsup", m.status, J(m.data?.error || ""));
  const yaz = async ad => { const o = await oku(p, C); const l = (await p.ok("e", p.api.get(p.w(`accounts/${C}`)))).ledger; console.log(ad.padEnd(26), "bakiye", o.t.balance, "liste", o.liste, "Gecikmiş alacak/borç", o.t.overdueCredit ?? o.t.overduePayable, o.t.overdueDebt, "ekstre sonu", l.at(-1).balance, "320", (await p.hesap("320")) / 100, "120", (await p.hesap("120")) / 100, "VT", J(o.vt)); };
  await yaz("kilitsiz"); await p.kilit("2026-06-30"); await yaz("kilit 30.06"); await p.mutabakat("ET-18"); await p.kilit("2026-10-31"); await yaz("kilit 31.10"); s.gun("2026-11-02"); await p.kayit(C, "out", 2200, "2026-11-02"); await yaz("2.200 ödenince"); await side.server.close(); }
console.log("===== U6-b ET-21 KDV dahil üç iade");
{ const { s, side, p } = await yeni("2026-10-01"); const C = await p.cari("Müşteri");
  const govde = (kind, ek, l) => ({ kind, accountId: C, issueDate: ek.d, pricesIncludeVat: true, lines: l, payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true, ...ek });
  const f = await p.ok("f", p.api.post(p.w("invoices"), govde("sale", { d: "2026-10-01" }, [{ name: "H", qty: 3, unitPrice: 114.95, discountRate: 0, vatRate: 20 }]))); const F = await p.ok("fo", p.api.get(p.w(`invoices/${f.id}`))); const say = x => J({ net: x.tryNet ?? x.netTotal, kdv: x.tryVat ?? x.vatTotal, odenecek: x.tryPayable ?? x.payableTotal }); console.log("fatura", say(F));
  for (const g of ["2026-10-02", "2026-10-03", "2026-10-04"]) { s.gun(g); const i = await p.ok("i", p.api.post(p.w("invoices"), govde("sale_return", { d: g, originalId: f.id }, [{ originLineId: F.lines[0].id, name: "H", qty: 1, unitPrice: 114.95, discountRate: 0, vatRate: 20 }]))); console.log("iade", say(await p.ok("io", p.api.get(p.w(`invoices/${i.id}`))))); }
  const o = await oku(p, C); console.log("bakiye", o.t.balance, "120", await p.hesap("120"), "391 kuruş", await p.hesap("391"), "600", await p.hesap("600"), "610", await p.hesap("610")); await p.mutabakat("ET-21"); await side.server.close(); }
process.exit(0);
