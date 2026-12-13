// s6 (f, P2-f): devir bir yıl GEÇ yapılıyor (bugün 05.02.2028, K 31.12.2026; dosyada 2027 de var, Aralık 2027 mahsubu yapılmış). Aralık 2026 alışı Aralık 2026 VE Aralık 2027 mahsuplarından
// SONRA iptal. Liste (closingYear = bugünün yılı − 1) ile devir ön denetimi (K) aynı mahsubu mu 'yeniden yapılacak' diyor?
import { ENV, boot, sides, must, inv, cancel, offset, listView, preview, kdvRows, kapat, out } from "./ortak.mjs";
try {
  const side = await boot({ now: { time: "2028-02-05T10:00:00+03:00", fixed: true }, env: ENV });
  sides.push(side);
  const api = side.api;
  const c = await must("m", api.post("/api/workspace/accounts", { name: "Müşteri", type: "customer" }));
  const t = await must("t", api.post("/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" }));
  await inv(api, "sale", c.id, "2026-12-10", 500, "Aralık 2026");
  const a = await inv(api, "purchase", t.id, "2026-12-11", 300, "Aralık 2026 alış");
  await offset(api, "2026-12");
  await inv(api, "sale", c.id, "2027-12-10", 100, "Aralık 2027", 20, { payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2028-03-31" } });
  await offset(api, "2027-12");
  await cancel(api, a.id);
  out("liste [ay, H, İ, ödenecek, devreden, durum]", await listView(api));
  const pv = await preview(api, "2026-12-31");
  out("devir (K 2026) ön izleme", { state: pv.state, kdv: kdvRows(pv.durdurur).map(r => ({ ayrinti: r.ayrinti, yeniden: r.yeniden, neOldu: r.neOldu, neYapmali: r.neYapmali })), diger: pv.durdurur.filter(r => !/kdv/.test(r.kod)).map(r => r.kod) });
} finally { await kapat(); }
