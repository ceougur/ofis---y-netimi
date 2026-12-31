// D4: davalık + alış + bağlı tahsilat + SONRADAN kilit; D5: tohum 704 dizisi elle. Her sürüm kendi gerçek koduyla.
const agac = process.argv[2];
const { dosyaAc, kurus } = await import(`${agac}/test/fixtures/fatura-255-ortak.mjs`);
const { removeTestDir } = await import(`${agac}/test/helpers.mjs`);
const tut = async (D, C) => { const t = (await D.oku(`accounts/${C}`)).totals; const m = await D.mizan(); let mut = "ok"; try { await D.mutabakat(""); } catch (e) { mut = "KIRMIZI " + e.message.slice(0, 200); } return `bakiye ${t.balance} şüpheli ${t.doubtfulQueue} gecikmiş ${t.overdueDebt} hatırlatma ${t.reminderDebt ?? "-"} · 120 ${m["120"] || 0} 128 ${m["128"] || 0} · mutabakat ${mut}`; };
const td = async (D, C, n, d, ek = {}) => { const r = await D.dene(`accounts/${C}/entries`, { kind: "in", amount: String(n), date: d, method: "cash", note: "t", similarOk: true, cashForce: true, ...ek }); return r; };
for (const surum of ["v2.5.4", "v2.5.5", "v2.5.6", "guncel"]) {
  const ac = gun => dosyaAc(gun, surum === "guncel" ? {} : { surum });
  const bitir = async D => { await D.close(); removeTestDir(D.yer.root); };
  if (process.argv[3] !== "5") for (const [ad, alis, sira] of [["alış 8.000, tahsilat → kilit", 8000, "tk"], ["alış 8.000, kilit → tahsilat", 8000, "kt"], ["alış 8.000, kilit yok", 8000, "yok"], ["alış yok, tahsilat → kilit", 0, "tk"], ["alış 8.000, faturasız tahsilat → kilit", 8000, "bağsız"]]) {
    const D = await ac("2026-11-05"); D.tik(); const C = await D.cari("Ahmet Bey", "both"); const f = await D.fatura(C, "2026-11-05", { net: 5000 });
    if (alis) { D.gun("2026-11-10"); await D.fatura(C, "2026-11-10", { kind: "purchase", net: alis }); }
    D.gun("2026-11-20"); await D.fatura(C, "2026-11-20", { net: 12000, vade: "2027-02-10" }); D.gun("2026-12-10"); const s = await D.dene(`accounts/${C}/doubtful`, { amount: "5000", date: "2026-12-10", reason: "other" }); if (s.status !== 200) console.log("ŞÜPHELİ", s.status, s.error);
    const al = async g => { const r = await td(D, C, 5000, g, sira === "bağsız" ? {} : { invoiceId: f }); if (r.status !== 200) console.log("  tahsilat", r.status, r.error); };
    if (sira === "kt") { D.gun("2027-01-02"); await D.kilit("2026-12-31"); D.gun("2027-01-05"); await al("2027-01-05"); } else { D.gun("2027-01-02"); await al("2027-01-02"); }
    const once = await tut(D, C); D.gun("2027-01-05"); if (sira === "tk" || sira === "bağsız") await D.kilit("2026-12-31"); D.gun("2027-02-20");
    console.log(`${surum} D4 ${ad}\n   önce ${once}\n   sonra ${await tut(D, C)}`); await bitir(D);
  }
  if (process.argv[3] !== "4") for (const kilitli of [true, false]) {
    const D = await ac("2026-10-04"); D.tik(); const C = await D.cari("Müşteri"); const f = await D.fatura(C, "2026-10-04", { net: 550, qty: 55 });
    D.gun("2026-10-08"); const line = (await D.oku(`invoices/${f}`)).lines[0].id;
    await D.yaz("iade", "invoices", { kind: "sale_return", accountId: C, originalId: f, issueDate: "2026-10-05", lines: [{ originLineId: line, name: "Hizmet", qty: 28, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true });
    D.gun("2026-10-18"); await D.supheli(C, 270, "2026-10-18"); D.gun("2026-10-20"); if (kilitli) await D.kilit("2026-10-10");
    const iz = []; const yaz = async (n, d, gun) => { D.gun(gun); const r = await td(D, C, n, d, { invoiceId: f }); iz.push(`${d} ${n} → ${r.status} ${r.code || ""} ${(r.error || "").slice(0, 420)}`); return r.status; };
    await yaz(270, "2026-10-21", "2026-10-26"); await yaz(50, "2026-10-26", "2026-11-01"); iz.push(await tut(D, C)); await yaz(450, "2026-10-12", "2026-11-06"); iz.push(await tut(D, C)); await yaz(450, "2026-11-06", "2026-11-06"); iz.push(await tut(D, C));
    console.log(`${surum} D5 ${kilitli ? "kilitli 10.10" : "kilitsiz"}\n   ${iz.join("\n   ")}`); await bitir(D);
  }
}
process.exit(0);
