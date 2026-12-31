process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const R = process.argv[2]; const { dosyaAc } = await import(`${R}/test/fixtures/fatura-255-ortak.mjs`); const J = JSON.stringify;
const miz = async (D, on) => { const m = await D.mizan(on); return ["120", "600", "610", "391", "191", "190", "360"].filter(k => m[k]).map(k => `${k}=${m[k]}`).join(" "); };
for (const hal of ["iptal aynı gün", "iptal 1 gün önce mahsuptan önce", "iade faturası aynı gün", "yeni satış aynı gün", "sonradan geri tarihli satış"]) {
  const D = await dosyaAc("2026-11-10"); const C = await D.cari("Ahmet Yılmaz"); const f = await D.fatura(C, "2026-11-10", { net: 5000, kdv: 20 }); await D.fatura(C, "2026-11-10", { net: 3000, kdv: 20 });
  D.gun("2026-11-30"); if (hal.includes("önce")) await D.iptal(f); await D.mahsup("2026-11");
  let red = ""; if (hal === "iptal aynı gün") { const r = await D.iptalDene(f); red = r.status + " " + (r.error || ""); }
  if (hal === "iade faturası aynı gün") { const l = (await D.oku(`invoices/${f}`)).lines[0].id; const r = await D.dene("invoices", { kind: "sale_return", accountId: C, originalId: f, issueDate: "2026-11-30", lines: [{ originLineId: l, name: "Hizmet", qty: 1, unitPrice: 5000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }); red = r.status + " " + (r.error || ""); }
  if (hal === "yeni satış aynı gün") { const r = await D.dene("invoices", { kind: "sale", accountId: C, issueDate: "2026-11-30", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }); red = r.status + " " + (r.error || ""); }
  if (hal === "sonradan geri tarihli satış") { D.gun("2026-12-03"); const r = await D.dene("invoices", { kind: "sale", accountId: C, issueDate: "2026-11-29", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" } }); red = r.status + " " + (r.error || ""); }
  D.gun("2026-12-15"); await D.fatura(C, "2026-12-15", { net: 10000, kdv: 20 }); D.gun("2026-12-31");
  console.log("=====", hal, "| yanıt", red, "| 30.11", await miz(D, "2026-11-30"));
  const k = await D.kdv("2026-11-01", "2026-11-30"); console.log("  Kasım özet", J(k.ham.summary));
  const y = await D.kdv("2026-11-01", "2026-12-31"); console.log("  Kas–Ara özet", J(y.ham.summary));
  const p = await D.oku("tax/vat-offset?month=2026-12"); console.log("  Aralık ön izleme", J({ h: p.preview.outMinor, i: p.preview.inMinor, od: p.preview.payableMinor, uyari: p.preview.warnings, engel: p.preview.blocks }), "| Kasım fişi stale", p.offsets?.[0]?.stale);
  await D.mahsup("2026-12"); console.log("  Aralık mahsubundan sonra 31.12", await miz(D, "2026-12-31")); const s = await D.oku("ledger/integrity"); console.log("  Mutabakat", s.ok); await D.close();
}
process.exit(0);
