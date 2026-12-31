// D3: bozuk Değersiz satırı programın kendi yollarıyla oluşuyor mu (2.5.5 notundaki sıralar); oluşursa büyüten kayıt kapıdan geçiyor mu. Sağlam ikiz: aynı kayıt.
const agac = process.argv[2];
const { dosyaAc, klasor } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
const S = v => (v === "guncel" ? {} : { surum: v });
const tut = async (D, C) => { const t = (await D.oku(`accounts/${C}`)).totals; const m = await D.oku("ledger/integrity"); const rec = (await D.oku(`accounts/${C}/doubtful`)).records.map(r => `${r.amountMinor / 100}/kalan ${r.remainingMinor / 100}/değ ${r.writtenOffMinor / 100}/${r.status}`); const z = await D.mizan(); return `bakiye ${t.balance} şüpheli ${t.doubtfulQueue} 120 ${z["120"] || 0} 128 ${z["128"] || 0} 659 ${z["659"] || 0} [${rec}] mutabakat ${m.ok ? "ok" : m.checks.filter(c => c.ok === false).map(c => `${c.code} ${c.count} ${c.hint || JSON.stringify(c.sample)}`).join(" ; ").slice(0, 420)}`; };
const td = (D, C, n, d, ek = {}) => D.dene(`accounts/${C}/entries`, { kind: "in", amount: String(n), date: d, method: "cash", note: "t", similarOk: true, cashForce: true, ...ek });
const say = (ad, r) => console.log(`   ${ad}: ${r.status} ${r.code || ""} ${(r.error || "").slice(0, 380)}`);
for (const [ilk, son] of [["v2.5.5", "guncel"], ["v2.5.6", "guncel"], ["guncel", "guncel"], ["v2.5.4", "guncel"]]) for (const tur of ["B1", "Y2"]) {
  const yer = klasor(); let D = await dosyaAc("2026-11-05", { ...S(ilk), yer }); D.tik(); console.log(`== ${ilk} → ${son} ${tur}`);
  const C = await D.cari("Davalık"); await D.kayit(C, "debt", 500, "2026-11-05"); D.gun("2026-11-10"); const f = await D.fatura(C, "2026-11-10", { net: 1000, qty: 100 });
  D.gun("2026-11-20"); const line = (await D.oku(`invoices/${f}`)).lines[0].id; await D.yaz("iade", "invoices", { kind: "sale_return", accountId: C, originalId: f, issueDate: "2026-11-20", lines: [{ originLineId: line, name: "Hizmet", qty: 40, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
  D.gun("2026-12-10"); const did = (await D.supheli(C, 500, "2026-12-10")).record.id;
  D.gun("2027-01-14"); let r = await td(D, C, 800, "2027-01-14", { invoiceId: f }); say("14.01 faturaya 800", r); if (r.status !== 200) { r = await td(D, C, 600, "2027-01-14", { invoiceId: f }); say("  600", r); r = await td(D, C, 200, "2027-01-14"); say("  200 faturasız", r); }
  const degersiz = async (n, d) => { const r = await D.dene(`accounts/${C}/doubtful/${did}/write-off`, { amount: String(n), date: d }); say(`Değersiz ${n} (${d})`, r); return r; };
  if (tur === "B1") { D.gun("2027-01-15"); await D.kayit(C, "debt", 1000, "2027-01-15"); D.gun("2027-01-20"); await D.kilit("2026-12-31"); D.gun("2027-01-22"); say("faturasız 300", await td(D, C, 300, "2027-01-22")); D.gun("2027-01-25"); await degersiz(200, "2027-01-21"); }
  else { D.gun("2027-01-16"); await degersiz(100, "2027-01-16"); D.gun("2027-01-20"); await D.kilit("2026-12-31"); D.gun("2027-01-22"); await degersiz(100, "2027-01-22"); D.gun("2027-01-24"); const son1 = D.satirlar("SELECT id FROM account_entries WHERE source='doubtful' ORDER BY rowid")[0]; if (son1) say("ilk Değersiz sil", await D.dene(`accounts/${C}/doubtful/${did}/write-offs/${son1.id}`, undefined, "del")); }
  console.log("   " + await tut(D, C));
  if (ilk !== son) { await D.close(); D = await dosyaAc("2027-01-26", { ...S(son), yer }); D.tik(); console.log("   2.5.7'de açıldı: " + await tut(D, C)); } else D.gun("2027-01-26");
  for (const [n, d] of [[50, "2027-01-20"], [100, "2027-01-21"], [100, "2027-01-26"]]) { say(`büyüten? faturasız ${n} (${d})`, await td(D, C, n, d)); console.log("     " + await tut(D, C)); }
  await D.close(); removeTestDir(yer.root);
}
process.exit(0);
