// D3b: kısmî bozuk satır (2.5.4'ten) büyüyor mu; sağlam ikizde aynı kayıt ne oluyor.
const agac = process.argv[2];
const { dosyaAc, klasor } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
const td = (D, C, n, d, ek = {}) => D.dene(`accounts/${C}/entries`, { kind: "in", amount: String(n), date: d, method: "cash", note: "t", similarOk: true, cashForce: true, ...ek });
const tut = async (D, C) => { const t = (await D.oku(`accounts/${C}`)).totals; const m = await D.oku("ledger/integrity"); const r = (await D.oku(`accounts/${C}/doubtful`)).records[0]; const h = m.checks.find(c => c.code === "doubtful:records"); return `bakiye ${t.balance} şüpheli ${t.doubtfulQueue} kayıt kalan ${r.remainingMinor / 100} değ ${r.writtenOffMinor / 100} · Mutabakat ${m.ok ? "ok" : (h?.hint || "").slice(0, 130)}`; };
for (const saglam of [false, true]) {
  const yer = klasor(); let D = await dosyaAc("2026-11-05", { surum: "v2.5.4", yer }); D.tik(); const C = await D.cari("Davalık"); await D.kayit(C, "debt", 500, "2026-11-05"); D.gun("2026-11-10"); const f = await D.fatura(C, "2026-11-10", { net: 1000, qty: 100 });
  D.gun("2026-11-20"); const line = (await D.oku(`invoices/${f}`)).lines[0].id; await D.yaz("iade", "invoices", { kind: "sale_return", accountId: C, originalId: f, issueDate: "2026-11-20", lines: [{ originLineId: line, name: "Hizmet", qty: 40, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
  D.gun("2026-12-10"); const did = (await D.supheli(C, 500, "2026-12-10")).record.id; D.gun("2027-01-14");
  if (saglam) { await td(D, C, 600, "2027-01-14", { invoiceId: f }); await td(D, C, 200, "2027-01-14"); } else await td(D, C, 800, "2027-01-14", { invoiceId: f });
  D.gun("2027-01-15"); await D.kayit(C, "debt", 1000, "2027-01-15"); D.gun("2027-01-20"); await D.kilit("2026-12-31"); D.gun("2027-01-22"); console.log("200", (await td(D, C, 200, "2027-01-22")).status); D.gun("2027-01-25");
  const w = await D.dene(`accounts/${C}/doubtful/${did}/write-off`, { amount: saglam ? "100" : "200", date: "2027-01-21" }); console.log(saglam ? "SAĞLAM İKİZ" : "BOZUK", "değersiz", w.status, w.error || "", "2.5.4:", await tut(D, C));
  await D.close(); D = await dosyaAc("2027-01-26", { yer }); D.tik(); console.log("   2.5.7:", await tut(D, C));
  const r = await td(D, C, 100, "2027-01-20"); console.log("   geriye tarihli 100 →", r.status, r.code || "", (r.error || "").slice(0, 260), "\n     ", await tut(D, C));
  const son = D.satirlar("SELECT id FROM account_entries WHERE source='doubtful'")[0]; const s = await D.dene(`accounts/${C}/doubtful/${did}/write-offs/${son.id}`, undefined, "del"); console.log("   çare: satır silindi", s.status, s.error || "", await tut(D, C));
  await D.close(); removeTestDir(yer.root);
}
process.exit(0);
