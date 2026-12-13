// s4 (e): Sırayla Mahsup Et yıl sınırında (K−1 artığı 2026 mahsuplarından ÖNCE girilmiş — s202e4 düzeni) + iki eşzamanlı tek ay isteği (çift fiş var mı — veri tabanından).
import { ENV, boot, sides, must, inv, cancel, offset, offsetRaw, listView, reverse, kapat, out } from "./ortak.mjs";
try {
  const side = await boot({ now: { time: "2027-01-10T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  const c = await must("m", api.post("/api/workspace/accounts", { name: "Müşteri", type: "customer" }));
  const t = await must("t", api.post("/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" }));
  await inv(api, "sale", c.id, "2025-12-10", 100, "F0");
  const a00 = await inv(api, "purchase", t.id, "2025-12-11", 50, "A00");
  await offset(api, "2025-12");
  await cancel(api, a00.id);
  await inv(api, "sale", c.id, "2026-11-10", 1000, "F1");
  await inv(api, "purchase", t.id, "2026-11-12", 200, "A1");
  await inv(api, "sale", c.id, "2026-12-05", 500, "F2");
  await inv(api, "purchase", t.id, "2026-12-06", 300, "A2");
  const plan = await must("sırayla plan", api.get("/api/workspace/tax/vat-offset/sequential?year=2026"));
  out("sırayla plan aylar", plan.aylar || plan);
  const r = await must("sırayla", api.post("/api/workspace/tax/vat-offset/sequential", { year: 2026 }));
  out("sırayla yapılan [ay, ödenecek]", (r.yapilan || []).map(x => [x.month || x.ay, x.payableMinor ?? x.odenecekMinor]));
  out("sırayla durdu", r.durdu);
  out("liste", await listView(api));
  const dec = (r.offsets || []).find(o => o.month === "2026-12" && o.status === "active");
  out("Aralık 2026 fişi 191 satırları [B, A, dönem]", (dec?.lines || []).filter(l => l.account === "191").map(l => [l.debitMinor, l.creditMinor, l.period || ""]));
  // eşzamanlı: Aralık 2026'yı Geri Al, sonra iki istek aynı anda
  await reverse(api, "2026-12");
  const [x, y] = await Promise.all([offsetRaw(api, "2026-12"), offsetRaw(api, "2026-12")]);
  out("eşzamanlı iki istek durum", [x.status, y.status, y.status === 200 ? "" : JSON.stringify(y.data).slice(0, 200), x.status === 200 ? "" : JSON.stringify(x.data).slice(0, 200)]);
  out("veri tabanı etkin Aralık 2026 fişi adedi", side.store.get("SELECT COUNT(*) AS n FROM vat_offsets WHERE month = '2026-12' AND status = 'active'").n);
} finally { await kapat(); }
