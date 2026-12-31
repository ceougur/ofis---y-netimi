// İş 5: atlanan KDV mahsubu sonradan. node is5.mjs <ağaç>
const [agac] = process.argv.slice(2);
const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`); const { boot } = await import(`${agac}/test/banka-210-ortak.mjs`);
const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { previewOf } = await import(`${agac}/test/fixtures/devir-d4b1-ortak.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const { yenileBaslat, bitir, oturum } = await import(`${agac}/test/fixtures/d4c2-yenile-ortak.mjs`);
async function ac(ilk) {
  const s = saat(ilk); const side = await boot({ log: createLogger("silent"), now: s.now }); const company = (await side.api.post("/api/companies", { name: "Deneme" })).data.company.id; const p = islemler(side.api, company); const C = await p.cari("Müşteri");
  const satis = async (gun, matrah, kdv = 20) => p.ok(`satış ${gun}`, p.api.post(p.w("invoices"), { kind: "sale", accountId: C, issueDate: gun, lines: [{ name: "Hizmet", qty: 1, unitPrice: matrah, discountRate: 0, vatRate: kdv }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  const M = async (ay, w = p.w) => { const r = await p.api.post(w("tax/vat-offset"), { month: ay }); return r.status === 200 ? `YAPILDI (ödenecek ${r.data.offset.payableMinor / 100})` : `${r.status} ${r.data.code}: ${(r.data.blocks || [r.data.error]).join(" // ")}`; };
  const geri = async ay => { const { offsets } = (await p.api.get(p.w("tax/vat-offset"))).data; const x = offsets.find(o => o.month === ay && o.status === "active"); const r = await p.api.post(p.w(`tax/vat-offset/${x.id}/reverse`), {}); return `${r.status}${r.status === 200 ? "" : ` ${r.data.error}`}`; };
  const hesap = async () => `391 ${await p.hesap("391") / 100} · 360 ${await p.hesap("360") / 100}`;
  return { s, side, company, p, C, satis, M, geri, hesap, son: () => side.server.close() };
}
const y = (...x) => console.log(...x);
{ y("\n5) Kasım (alış, 200 devreden) atlandı; Aralık yapıldı ve VERGİSİ ÖDENDİ — 30.01.2027");
  const t = await ac("2026-11-10"); await t.p.ok("alış", t.p.api.post(t.p.w("invoices"), { kind: "purchase", accountId: t.C, number: "AL-1", issueDate: "2026-11-10", lines: [{ name: "Mal", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  t.s.gun("2026-12-10"); await t.satis("2026-12-10", 2000); t.s.gun("2027-01-28"); y("  Aralık:", await t.M("2026-12"));
  const o = await t.p.api.post(t.p.w("tax/payments"), { taxType: "kdv", amount: "400", date: "2027-01-28", method: "cash", way: "cash", cashForce: true, period: "2026-12", month: "2026-12" }); y("  vergi ödemesi 400:", o.status, o.status === 200 ? "" : JSON.stringify(o.data).slice(0, 300)); y("  ", await t.hesap(), "· 191", await t.p.hesap("191") / 100, "· 190", await t.p.hesap("190") / 100);
  y("  Kasım:", await t.M("2026-11")); y("  yol: Aralık geri", await t.geri("2026-12"), "→ Kasım", await t.M("2026-11"), "→ Aralık", await t.M("2026-12"), "→", await t.hesap(), "· 191", await t.p.hesap("191") / 100, "· 190", await t.p.hesap("190") / 100); await t.p.mutabakat("5"); y("  Mutabakat Testi yeşil"); await t.son(); }
{ y("\n6) 2025 Aralık (alış, 200 devreden) atlandı; 2026 devredildi, Ocak 2027 mahsup edildi; sonra Devri Yenile ile 2025 Aralık — 10.02.2027");
  const t = await ac("2025-12-10"); await t.p.ok("alış", t.p.api.post(t.p.w("invoices"), { kind: "purchase", accountId: t.C, number: "AL-1", issueDate: "2025-12-10", lines: [{ name: "Mal", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true }));
  t.s.gun("2026-12-10"); await t.satis("2026-12-10", 2000); t.s.gun("2027-01-05"); y("  Aralık 2026:", await t.M("2026-12")); await devret(t.p.api, t.company); t.s.gun("2027-01-20"); await t.satis("2027-01-20", 700); t.s.gun("2027-02-10"); y("  Ocak 2027:", await t.M("2027-01")); y("  ", await t.hesap(), "· 191", await t.p.hesap("191") / 100);
  const job = await yenileBaslat(t.p.api, t.company); const w = u => oturum(`/api/workspace/${u}`, t.company, job); const x = (await t.p.api.get(w("tax/vat-offset"))).data.offsets.find(r => r.status === "active" && r.month === "2026-12"); y("   oturumda 2026 Aralık geri", (await t.p.api.post(w(`tax/vat-offset/${x.id}/reverse`), {})).status);
  y("   2025 Aralık:", await t.M("2025-12", w), "· 2026 Aralık:", await t.M("2026-12", w)); const b = await bitir(t.p.api, job); y("   Bitir:", b.state, b.state === "done" ? "" : JSON.stringify(b.nedenler).slice(0, 900)); y("  ", await t.hesap(), "· 191", await t.p.hesap("191") / 100, "· 190", await t.p.hesap("190") / 100); await t.p.mutabakat("6"); y("  Mutabakat Testi yeşil"); await t.son(); }
process.exit(0);
