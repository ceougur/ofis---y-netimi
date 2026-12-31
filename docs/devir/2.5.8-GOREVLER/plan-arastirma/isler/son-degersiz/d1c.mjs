// D1c: sade günlük örnek (A çıkarılmış, B'nin vadesi Şubat): Gecikmiş; çare denemeleri; eski sürümler; devirli.
const agac = process.argv[2];
const { dosyaAc } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`); const { degersiz } = await import(`${agac}/test/fixtures/degersiz-kdv-255-ortak.mjs`); const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
for (const [surum, care] of [["v2.5.4", ""], ["v2.5.5", ""], ["guncel", ""], ["guncel", "B'nin vadesi öne"], ["guncel", "tahsilat A seçilerek"], ["guncel", "tahsilat faturasız 1.200"], ["guncel", "yalnız A değersiz değil, B değersiz SONRA A çıkar yerine A normal"]]) {
  const D = degersiz(await dosyaAc("2026-11-10", surum === "guncel" ? {} : { surum })); D.tik(); const C = await D.cari("Mehmet Bey"); const a = await D.fatura(C, "2026-11-10", { net: 1200, vade: "2026-11-15" }), b = await D.fatura(C, "2026-11-10", { net: 1100, vade: "2027-02-15" });
  D.gun("2026-12-01"); const d1 = await D.supheliAl(C, 1200, "2026-12-01"), d2 = await D.supheliAl(C, 1100, "2026-12-01"); D.gun("2026-12-10"); await D.degersiz(C, d2, 1100, "2026-12-10"); D.gun("2026-12-15"); await D.yaz("çıkar", `accounts/${C}/doubtful/${d1}/release`, { date: "2026-12-15" }); D.gun("2026-12-20");
  const oku = async () => { const t = (await D.oku(`accounts/${C}`)).totals; return `A ${(await D.acik(a))[0]} B ${(await D.acik(b))[0]} bakiye ${t.balance} gecikmiş ${t.overdueDebt} hatırlatma ${t.reminderDebt ?? "-"}`; };
  console.log(surum, care, "|", await oku()); let r;
  if (care.startsWith("B'nin")) { const e = D.bodies.get(b); r = await D.dene(`invoices/${b}/edit`, { ...e, payment: { ...e.payment, dueDate: "2026-11-15" } }); } if (care.startsWith("tahsilat")) r = await D.dene(`accounts/${C}/entries`, { kind: "in", amount: "1200", date: "2026-12-20", method: "cash", note: "t", similarOk: true, cashForce: true, ...(care.includes("A seç") ? { invoiceId: a } : {}) });
  if (r) console.log("    ", r.status, (r.error || "").slice(0, 300), "→", await oku()); await D.close(); removeTestDir(D.yer.root);
}
process.exit(0);
