// s5 (P2-f, a): aynı veride beş görünüm yan yana — mahsup listesi, ön izleme (GET ?month), KDV Özeti (ay ve yıl), devir ön denetimi, devir planının KDV kalemi (ön izleme işinin sonucu).
// Veri: Ekim 2026 satış 400 + 80, alış 100 + 20 (Ekim mahsubu); Kasım satış 1.000 + 200 (mahsup); Aralık satış 500 + 100, alış 300 + 60 (mahsup); SONRA Ekim alışı iptal (−20) ve
// Aralık alışı iptal (−60); Ocak 2027 satış 200 + 40 ve Ocak mahsubu (azalışlardan SONRA). Elle beklenen (KB2-1 = A, S4 = A): Aralık yeniden: H 100 − İ (0 − 20 − 60) = 180 ödenecek;
// Ocak 40 (Aralık'ın azalışını taşımaz); düşülmemiş azalış 80 (Ekim 20 + Aralık 60).
import { ENV, boot, sides, must, inv, cancel, offset, previewMonth, listView, preview, kdvRows, ozet, kapat, out } from "./ortak.mjs";
try {
  const side = await boot({ now: { time: "2027-02-05T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  const c = await must("m", api.post("/api/workspace/accounts", { name: "Müşteri", type: "customer" }));
  const t = await must("t", api.post("/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" }));
  await inv(api, "sale", c.id, "2026-10-10", 400, "Ekim");
  const ek = await inv(api, "purchase", t.id, "2026-10-11", 100, "Ekim alış");
  await offset(api, "2026-10");
  await inv(api, "sale", c.id, "2026-11-10", 1000, "Kasım");
  await offset(api, "2026-11");
  await inv(api, "sale", c.id, "2026-12-10", 500, "Aralık");
  const ar = await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış");
  await offset(api, "2026-12");
  await cancel(api, ek.id);
  await cancel(api, ar.id);
  await inv(api, "sale", c.id, "2027-01-03", 200, "Ocak");
  const ocak = await offset(api, "2027-01");
  out("Ocak mahsubu [H, İ, taşınan, ödenecek]", [ocak.outMinor, ocak.inMinor, ocak.carriedInMinor, ocak.payableMinor]);
  out("1 liste [ay, H, İ, ödenecek, devreden, durum]", await listView(api));
  for (const m of ["2026-12", "2027-01", "2027-02"]) {
    const p = (await previewMonth(api, m)).preview;
    out(`2 ön izleme ${m} [H, İ, taşınan, ödenecek, devreden] engel / uyarı`, [[p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor, p.carryOutMinor], p.blocks, p.warnings]);
  }
  out("3 KDV Özeti Aralık 2026", await ozet(api, "2026-12-01", "2026-12-31"));
  out("3 KDV Özeti 2026 yılı", await ozet(api, "2026-01-01", "2026-12-31"));
  out("3 KDV Özeti Ocak 2027", await ozet(api, "2027-01-01", "2027-01-31"));
  const pv = await preview(api);
  out("4 devir ön denetimi KDV", kdvRows(pv.durdurur).map(r => ({ ayrinti: r.ayrinti, yeniden: r.yeniden, neOldu: r.neOldu, neYapmali: r.neYapmali })));
  const res = pv.job?.result || {};
  const vatRows = JSON.stringify(res.plan?.vergi || res.plan?.vat || res.vergi || Object.keys(res)).slice(0, 1500);
  out("5 devir planı KDV kalemi (ön izleme sonucu)", vatRows);
} finally { await kapat(); }
