// dk-p2c: dk-p2 betiğinin (8a7212582:docs/kanit/2026-12-13/dk-p2/s3-yil-siniri.mjs) AYNEN kopyası; yalnız ortak dosyanın adı değişti (ortak-dkp2.mjs).
// s3 (a, b, f): yıl sınırı senaryoları gerçek programda — ön izleme (KDV satırları), liste 'Mahsuptan Sonra Değişti', iletinin adımlarını YAZILDIĞI GİBİ izle, ikinci ön izleme,
// devirli ↔ devirsiz (Ocak 2027 mahsubu + mizan). SENARYO ortam değişkeni: ekim | ekim-aralik | aralikyok | aralikyok-kilit
import { K, ENV, boot, sides, must, inv, cancel, offset, offsetRaw, previewMonth, listView, reverse, preview, kdvRows, devirliKur, mizan, vatOpen, kapat, out } from "./ortak-dkp2.mjs";
const SUBAT = { time: "2027-02-05T10:00:00+03:00", fixed: true };
const SEN = process.env.SENARYO;
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const monthsIn = t => [...String(t).matchAll(new RegExp(`(${MONTHS.join("|")}) (\\d{4})`, "g"))].map(m => `${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, "0")}`);
async function izle(api, row) {
  const log = [];
  for (const step of row.neYapmali) {
    if (/Ön İzleme'yi yeniden başlatın/.test(step)) continue;
    const lock = step.match(/alanına (\d{2})\.(\d{2})\.(\d{4}) yazıp/);
    if (lock) { await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: `${lock[3]}-${lock[2]}-${lock[1]}`, force: true })); log.push(`kilit ${lock[3]}-${lock[2]}-${lock[1]}`); continue; }
    if (/^Sonraki ay.* mahsubu yapılmış \(/.test(step)) { for (const m of monthsIn(step.replace(/;.*$/, "")).sort().reverse()) { await reverse(api, m); log.push(`geri ${m}`); } continue; }
    if (/Geri Al'ı seçin/.test(step)) { for (const m of monthsIn(step.replace(/^.*mahsup listesinde /, "")).sort().reverse()) { await reverse(api, m); log.push(`geri ${m}`); } continue; }
    if (/mahsup edin/.test(step)) { for (const m of monthsIn(step.replace(/\(.*$/, ""))) { const r = await offsetRaw(api, m); log.push(`mahsup ${m} → ${r.status} ${r.status === 200 ? JSON.stringify([r.data.offset.outMinor, r.data.offset.inMinor, r.data.offset.payableMinor, r.data.offset.carryOutMinor, (r.data.offset.lines || []).filter(l => l.account === "191").map(l => [l.debitMinor, l.creditMinor, l.period || ""])]) : JSON.stringify(r.data).slice(0, 300)}`); } continue; }
    log.push(`TANINMAYAN ADIM: ${step}`);
  }
  return log;
}
const res = {};
try {
  for (const es of ["devirli", "devirsiz"]) {
    const side = await boot({ now: SUBAT, env: ENV });
    sides.push(side);
    const api = side.api;
    const c = await must("m", api.post("/api/workspace/accounts", { name: "Müşteri", type: "customer" }));
    const t = await must("t", api.post("/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" }));
    const ids = {};
    if (SEN.startsWith("aralikyok")) {
      // K−1 (2025) Aralık artığı: 2025-12 satış 100 + 20, alış A00 50 + 10, Aralık 2025 mahsubu; 2026 mahsuplarından sonra A00 iptal. Aralık 2026 HAREKETSİZ, mahsupsuz.
      await inv(api, "sale", c.id, "2025-12-10", 100, "F0");
      ids.a00 = (await inv(api, "purchase", t.id, "2025-12-11", 50, "A00")).id;
      await offset(api, "2025-12");
      await inv(api, "sale", c.id, "2026-11-10", 1000, "F1");
      await inv(api, "purchase", t.id, "2026-11-12", 200, "A1");
      await offset(api, "2026-11");
      if (SEN === "aralikyok-kilit") await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2025-12-31", force: true }));
      await cancel(api, ids.a00);
      if (SEN === "aralikyok-kilit") out(`${es} kilit sonrası A00 iptal`, "yapıldı");
    } else {
      await inv(api, "sale", c.id, "2026-10-10", 400, "Ekim");
      ids.ekimAlis = (await inv(api, "purchase", t.id, "2026-10-11", 100, "Ekim alış")).id; // KDV 20
      await offset(api, "2026-10");
      await inv(api, "sale", c.id, "2026-11-10", 1000, "Kasım");
      await offset(api, "2026-11");
      await inv(api, "sale", c.id, "2026-12-10", 500, "Aralık");
      ids.aralikAlis = (await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık alış")).id; // KDV 60
      await offset(api, "2026-12");
      await cancel(api, ids.ekimAlis);
      if (SEN === "ekim-aralik") await cancel(api, ids.aralikAlis);
      if (SEN === "ekim-kilit") await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    }
    await inv(api, "sale", c.id, "2027-01-03", 200, "Ocak");
    out(`${es} liste önce`, await listView(api));
    const p1 = await preview(api);
    const k1 = kdvRows(p1.durdurur);
    out(`${es} ön izleme 1 durdurur`, k1);
    out(`${es} ön izleme 1 uyarır`, kdvRows(p1.uyarir).map(r => [r.kod, r.neOldu]));
    for (const row of k1) out(`${es} adımlar`, await izle(api, row));
    out(`${es} liste adımlardan sonra`, await listView(api));
    const p2 = await preview(api);
    out(`${es} ön izleme 2 durdurur`, kdvRows(p2.durdurur).map(r => [r.kod, r.ayrinti, r.neOldu]));
    let target = api;
    if (es === "devirli") {
      if (p2.durdurur.length) { out("devirli", "devir durdu — devirli eş yok"); res[es] = null; continue; }
      const d = await devirliKur(side, { K, now: SUBAT });
      sides.push(d); target = d.api;
      out("devirli vat_openings", vatOpen(d.store));
      out("devirli yeni yıl KDV penceresi oncekiYilMahsupsuz", (await must("pencere", d.api.get("/api/workspace/tax/vat-offset"))).oncekiYilMahsupsuz);
    } else await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
    const o = await offset(target, "2027-01");
    res[es] = { ocak: [o.outMinor, o.inMinor, o.payableMinor, o.carryOutMinor], mizan: await mizan(target) };
    out(es, res[es]);
  }
  out("SONUÇ devirli = devirsiz", JSON.stringify(res.devirli) === JSON.stringify(res.devirsiz));
} finally { await kapat(); }
