// S-255-16 ve S-255-17 örnekleri ile Aralık alışının Ocak'ta iptali (devir stok değeri): sayılar sorulmadan önce programda okunur.
import { ac, ret } from "./kabul-ortak.mjs";
const yaz = (ad, v) => console.log(ad + ": " + (typeof v === "string" ? v : JSON.stringify(v)));
const taksit = (x, C) => {
  const p = x.store.get("SELECT id, note FROM plans WHERE account_id = ? AND deleted_at IS NULL", C);
  return { kartNotu: p?.note, taksitler: x.store.all("SELECT due_date AS v, amount AS t, note AS n FROM plan_items WHERE plan_id = ? ORDER BY due_date", p.id).map(r => `${r.v} ${r.t}${r.n ? " (" + r.n + ")" : ""}`).join(" · ") };
};
for (const yeni of [960, 840]) {
  const x = await ac("2026-12-12");
  try {
    const C = await x.cari("Soru Müşterisi");
    const govde = tutar => ({ kind: "sale", scenario: "goods_sale", accountId: C, issueDate: "2026-12-12", issueTime: "10:00", profile: "KAGIT", currency: "TRY", number: "", note: "", lines: [{ name: "Halı", unit: "Adet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2026-12-12", everyMonths: 1 } }, similarOk: true, force: true });
    const r = await x.api.post("/api/workspace/invoices", { ...govde(900), status: "issued" });
    if (r.status >= 300) { yaz("fatura", r); continue; }
    const f = r.body?.id ? r.body : r.body?.invoice || r.data;
    const id = f?.id || x.store.get("SELECT id FROM invoices ORDER BY created_at DESC LIMIT 1").id;
    const no = x.store.get("SELECT number FROM invoices WHERE id = ?", id).number;
    yaz(`${yeni} önce`, taksit(x, C));
    const p = x.store.get("SELECT id FROM plans WHERE account_id = ? AND deleted_at IS NULL", C).id;
    const it = x.store.all("SELECT id, due_date AS v, amount AS t FROM plan_items WHERE plan_id = ? ORDER BY due_date", p)[1];
    const q = await x.api.put(`/api/workspace/plans/${p}/items/${it.id}`, { dueDate: "2027-01-25", amount: it.t, note: "söz verdi" });
    yaz("taksit düzelt", q.status);
    yaz(`${yeni} elle`, taksit(x, C));
    const e = await x.api.post(`/api/workspace/invoices/${id}/edit`, { ...govde(yeni), number: no });
    yaz("düzenle", e.status >= 300 ? e : e.status);
    yaz(`${yeni} sonra`, taksit(x, C));
  } finally { await x.kapat(); }
}
