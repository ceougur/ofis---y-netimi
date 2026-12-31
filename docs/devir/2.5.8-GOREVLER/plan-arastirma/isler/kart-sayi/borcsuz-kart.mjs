// node borcsuz-kart.mjs <ağaç>  — Borç Yaz 600 + kart 600 (tam bölünmüş) → stoktan iade 400 → Borç Yaz silinir → iade silinir. Beklenen (elle): borç kalmadı, bakiye 0, kart 0.
const agac = process.argv[2]; const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id;
const p = islemler(side.api, company); const { api, w, ok } = p;
const urun = (await ok("ürün", api.post(w("stock"), { name: "Defter", unit: "Adet", unitPrice: "10", openingQty: "1000", openingCash: false, openingDate: "2026-11-01" }))).id;
for (const [ad, ikinci] of [["tek borç", 0], ["yanında 300 kartsız borç", 300]]) {
  const C = await p.cari(ad); const yaz = async t => (await ok("borç", api.post(w(`accounts/${C}/entries`), { kind: "debt", amount: String(t), date: "2026-11-01", dueDate: "2027-05-01", note: "x", similarOk: true }))).entryId;
  const b = await yaz(600); const k = (await ok("kart", api.post(w("plans"), { name: "K", registeredOn: "2026-11-01", total: "600", accountId: C, mode: "manual", coversBalance: true }))).id;
  for (const v of ["2026-12-01", "2027-01-01"]) await ok("taksit", api.post(w(`plans/${k}/items`), { dueDate: v, amount: "300" })); if (ikinci) await yaz(ikinci);
  const oku = async n => { const c = (await ok("c", api.get(w(`accounts/${C}`)))).totals; const r = await api.get(w(`plans/${k}`)); const t = r.data?.totals || {}; console.log(ad.padEnd(26), n.padEnd(22), "bakiye", c.balance, "| kart Toplam", t.total, "Kalan", t.remaining, r.data?.status || r.status); };
  await oku("başta"); const m = (await ok("iade", api.post(w(`stock/${urun}/moves`), { kind: "in", reason: "return", qty: "40", unitPrice: "10", pay: "account", accountId: C, date: "2026-11-01" }))).moveId; await oku("iade 400");
  const x = await api.del(w(`accounts/${C}/entries/${b}?cashForce=1`)); await oku(`borç silinir (${x.status})`); const y = await api.del(w(`stock/${urun}/moves/${m}?cashForce=1&force=1`)); await oku(`iade silinir (${y.status})`);
}
side.server.close(); process.exit(0);
