// s1: K−1 (2025) Aralık'ı MAHSUPSUZ ve 191'i net ALACAK (yalnız alış iadesi) → devir (uyarı) → yeni yılın ilk (Ocak 2027) mahsubu. Devirli ↔ devirsiz.
// Kuşku: vatOpeningResidue (S-P2-ESKI-B = A için) önceki yılın mahsupsuz ayının açılıştaki eksi 191'ini de '2.5.2 artığı' sayıp Ocak'a katar.
import { K, ENV, boot, sides, must, inv, iade, offset, previewMonth, listView, preview, kdvRows, devirliKur, mizan, vatOpen, ozet, kapat, out } from "./ortak.mjs";
const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const res = {};
try {
  for (const es of ["devirsiz", "devirli"]) {
    const side = await boot({ now: SUBAT, env: ENV });
    sides.push(side);
    const api = side.api;
    const c = await must("m", api.post("/api/workspace/accounts", { name: "Müşteri", type: "customer" }));
    const t = await must("t", api.post("/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" }));
    await inv(api, "sale", c.id, "2025-11-10", 100, "Kasım 2025");
    const a0 = await inv(api, "purchase", t.id, "2025-11-12", 50, "A0");
    out(`${es} Kasım 2025 mahsup ödenecek`, (await offset(api, "2025-11")).payableMinor);
    await iade(side, "purchase_return", a0, t.id, "2025-12-15");
    await inv(api, "sale", c.id, "2026-11-10", 1000, "Kasım 2026");
    out(`${es} Kasım 2026 ödenecek`, (await offset(api, "2026-11")).payableMinor);
    await inv(api, "sale", c.id, "2026-12-10", 500, "Aralık 2026");
    out(`${es} Aralık 2026 ödenecek`, (await offset(api, "2026-12")).payableMinor);
    await inv(api, "sale", c.id, "2027-01-03", 200, "Ocak 2027");
    const pv = await preview(api);
    out(`${es} devir ön izleme`, { state: pv.state, durdurur: kdvRows(pv.durdurur), uyarir: kdvRows(pv.uyarir).map(r => ({ kod: r.kod, neOldu: r.neOldu })) });
    let target = api, store = side.store;
    if (es === "devirli") {
      const d = await devirliKur(side, { K, now: SUBAT });
      sides.push(d);
      target = d.api; store = d.store;
      out("devirli vat_openings", vatOpen(store));
    } else await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const p = (await previewMonth(target, "2027-01")).preview;
    out(`${es} Ocak 2027 ön izleme [H, İ, taşınan, ödenecek]`, [p.outMinor, p.inMinor, p.carriedInMinor, p.payableMinor]);
    out(`${es} Ocak ön izleme uyarıları`, p.warnings);
    const o = await offset(target, "2027-01");
    res[es] = { ocak: [o.outMinor, o.inMinor, o.payableMinor], mizan: await mizan(target), liste: await listView(target), ozet: await ozet(target, "2027-01-01", "2027-01-31") };
    out(es, res[es]);
  }
  out("SONUÇ devirli = devirsiz (Ocak fişi)", JSON.stringify(res.devirli.ocak) === JSON.stringify(res.devirsiz.ocak));
} finally { await kapat(); }
