// S-255-19 adayı: şüpheli müşteride faturanın açığını düpedüz aşan bağlı tahsilat (iade yok, kilit yok / var)
import { ac } from "./kabul-ortak.mjs";
const W = "/api/workspace";
for (const [ad, kilitli, iadeli] of [["iadesiz, kilitsiz", false, false], ["iadesiz, kilitli", true, false], ["iadeli (1000 − 400), kilitsiz", false, true], ["iadeli, kilitli", true, true]]) {
  const x = await ac("2026-10-01"); const C = await x.cari("Şüpheli Müşteri"); const kalem = t => ({ name: "Mal", unit: "Adet", qty: "1", unitPrice: String(t), discountRate: "0", vatRate: "0" });
  const A = await x.fatura("sale", C, "2026-10-01", [kalem(iadeli ? 1000 : 600)]); const aid = (A.invoice || A).id; x.git("2026-10-02"); const B = await x.fatura("sale", C, "2026-10-02", [kalem(500)]), bid = (B.invoice || B).id;
  if (iadeli) { x.git("2026-10-05"); await x.kayit(C, "credit", 400, "2026-10-05", {}); }
  x.git("2026-10-06"); await x.supheli(C, 1100, "2026-10-06"); if (kilitli) { x.git("2027-01-04"); await x.kilit("2026-12-31"); }
  x.git("2027-01-05"); const r = await x.api.post(`${W}/accounts/${C}/entries`, { kind: "in", amount: "800", method: "cash", date: "2027-01-05", cashForce: true, similarOk: true, invoiceId: aid });
  const d = (await x.api.get(`${W}/accounts/${C}`)).data, h = d.account || d.data?.account || d.data || d; const ac_ = async id => { const q = (await x.api.get(`${W}/invoices/${id}`)).data; return (q.data || q).open; };
  console.log(`${ad}: durum ${r.status} ${r.status === 200 ? "" : (r.data.code || "") + " · " + r.data.error} | A açık ${await ac_(aid)} · B açık ${await ac_(bid)} | bakiye ${await x.bakiye(C)} | şüpheli ${JSON.stringify(h.doubtful?.open ?? h.doubtful ?? null).slice(0, 160)}`);
  await x.kapat?.();
}
process.exit(0);
