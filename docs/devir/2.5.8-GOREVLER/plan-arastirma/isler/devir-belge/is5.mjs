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
{ y("\n1) Kasım atlandı, Aralık yapıldı (dosya devredilmemiş, kilit yok) — 10.01.2027");
  const t = await ac("2026-11-10"); await t.satis("2026-11-10", 1000); t.s.gun("2026-12-10"); await t.satis("2026-12-10", 2000); t.s.gun("2027-01-10");
  y("  Aralık:", await t.M("2026-12")); y("  sonra Kasım:", await t.M("2026-11")); y("  ", await t.hesap());
  y("  yol: Aralık geri", await t.geri("2026-12"), "→ Kasım", await t.M("2026-11"), "→ Aralık", await t.M("2026-12"), "→", await t.hesap()); await t.son(); }
{ y("\n2) Aralık atlandı, Ocak yapıldı — 10.02.2027; 31.12 kilitsiz, sonra kilitli");
  const t = await ac("2026-12-10"); await t.satis("2026-12-10", 2000); t.s.gun("2027-01-10"); await t.satis("2027-01-10", 500); t.s.gun("2027-02-10");
  y("  Ocak:", await t.M("2027-01")); y("  Aralık:", await t.M("2026-12"));
  const seq = await t.p.api.get(t.p.w("tax/vat-offset/sequential?year=2026")); y("  Sırayla Mahsup Et:", JSON.stringify(seq.data.durdu?.ileti || seq.data.error || seq.data));
  const on = await previewOf(t.p.api, { company: t.company, cutoff: "2026-12-31", option: "borc-alacak" }); y("  devir ön izlemesi:", on.state, JSON.stringify((on.sonuc?.onDenetim?.maddeler || on.result?.preflight || on.error || Object.keys(on))).slice(0, 200));
  const metin = JSON.stringify(on); for (const m of metin.matchAll(/"metin":"([^"]*KDV[^"]*)"/g)) y("    ön denetim:", m[1].slice(0, 700));
  await t.p.kilit("2026-12-31"); y("  kilitli iken Aralık:", await t.M("2026-12")); y("  yol: Ocak geri", await t.geri("2027-01"), "→ Aralık (kilitli)", await t.M("2026-12"));
  await t.p.kilit(""); y("  kilit kalkınca Aralık", await t.M("2026-12"), "→ Ocak", await t.M("2027-01"), "→", await t.hesap()); await t.son(); }
{ y("\n3) 2025 Aralık atlandı; 2026'nın ayları yapıldı, 2026 devredildi — 10.01.2027");
  const t = await ac("2025-12-10"); await t.satis("2025-12-10", 3000); t.s.gun("2026-11-10"); await t.satis("2026-11-10", 1000); t.s.gun("2026-12-10"); await t.satis("2026-12-10", 2000); t.s.gun("2027-01-05");
  y("  Kasım:", await t.M("2026-11"), "Aralık:", await t.M("2026-12")); y("  devirden önce 2025 Aralık:", await t.M("2025-12")); y("  ", await t.hesap());
  await devret(t.p.api, t.company); t.s.gun("2027-01-10"); y("  devirden sonra 2025 Aralık:", await t.M("2025-12")); y("  devirden sonra 2026 Kasım:", await t.M("2026-11")); y("  ", await t.hesap());
  const job = await yenileBaslat(t.p.api, t.company); const w = u => oturum(`/api/workspace/${u}`, t.company, job); y("  Devri Yenile oturumunda 2025 Aralık:", await t.M("2025-12", w));
  const liste = (await t.p.api.get(w("tax/vat-offset"))).data.offsets.filter(x => x.status === "active"); for (const x of liste.sort((a, b) => (a.month < b.month ? 1 : -1))) y("   oturumda geri al", x.month, (await t.p.api.post(w(`tax/vat-offset/${x.id}/reverse`), {})).status);
  y("   2025 Aralık:", await t.M("2025-12", w)); y("   Kasım:", await t.M("2026-11", w)); y("   Aralık:", await t.M("2026-12", w)); const b = await bitir(t.p.api, job); y("   Bitir:", b.state, b.state === "done" ? "" : JSON.stringify(b.nedenler).slice(0, 900)); y("  ", await t.hesap()); await t.son(); }
{ y("\n4) 2026 devredildi; Ocak 2027 atlandı, Şubat yapıldı — 10.03.2027");
  const t = await ac("2026-12-10"); await t.satis("2026-12-10", 2000); t.s.gun("2027-01-05"); await t.M("2026-12"); await devret(t.p.api, t.company); t.s.gun("2027-01-20"); await t.satis("2027-01-20", 700); t.s.gun("2027-02-20"); await t.satis("2027-02-20", 800); t.s.gun("2027-03-10");
  y("  Şubat:", await t.M("2027-02")); y("  Ocak:", await t.M("2027-01")); y("  yol: Şubat geri", await t.geri("2027-02"), "→ Ocak", await t.M("2027-01"), "→ Şubat", await t.M("2027-02"), "→", await t.hesap()); await t.son(); }
process.exit(0);
