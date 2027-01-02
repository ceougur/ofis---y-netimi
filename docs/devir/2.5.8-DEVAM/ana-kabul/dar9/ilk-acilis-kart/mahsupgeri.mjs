// node mahsupgeri.mjs <AĞAÇ>: mahsuplu satış silinir, arada karşı alışa para bağlanır / iade yazılır, satış geri yüklenir; ikizde silinmez
import { ac, gunOf, islem, yeniCari } from "./ortak.mjs";
const x = await ac(process.argv[2], { gun: "2026-10-01" }); const p = islem(x.api); const W = p.w; x.s.gun("2026-10-10");
const bagla = (o, t) => p.X(x.api.post(W(`accounts/${o.C}/entries`), { kind: "out", amount: String(t), date: "2026-10-10", method: "cash", similarOk: true, cashForce: true, invoiceId: o.al[0].id }));
const iade = async (o, t) => { const d = await p.X(x.api.get(W(`invoices/${o.al[0].id}`))); return p.X(x.api.post(W("invoices"), { kind: "purchase_return", accountId: o.C, originalId: d.id, issueDate: "2026-10-10", lines: [{ originLineId: d.lines[0].id, name: "Hizmet", qty: t / 10, unitPrice: 10, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true, similarOk: true })); };
const ikinciMahsup = async (o, t) => { await p.op.fatura(o, "2026-10-10", { t, v: 60 }); await p.X(x.api.post(W(`invoices/${o.f[1].id}/offsets`), { counterType: "invoice", counterId: o.al[0].id, amount: String(t), date: "2026-10-10" })); };
const H = { "bağlı 800": o => bagla(o, 800), "bağlı 700": o => bagla(o, 700), "iade 800": o => iade(o, 800), "ikinci mahsup 800": o => ikinciMahsup(o, 800), "hiçbir şey": async () => {} };
for (const [ad, ara] of Object.entries(H)) for (const sil of [true, false]) {
  const o = yeniCari(ad, await p.cari(`${ad} ${sil ? "A" : "B"}`, "both"), ad); o.no = `${ad}${sil}`; await p.op.fatura(o, "2026-10-05", { t: 300, v: 40 }); await p.op.alis(o, "2026-10-05", { t: 1000, v: 40 });
  await p.X(x.api.post(W(`invoices/${o.f[0].id}/offsets`), { counterType: "invoice", counterId: o.al[0].id, amount: "300", date: "2026-10-06" }));
  let m = ""; try { if (sil) await p.X(x.api.del(W(`invoices/${o.f[0].id}?force=1&cashForce=1`))); await ara(o); } catch (e) { m = "RED " + e.message.slice(0, 150); } if (sil) m = (await p.geri(o.f[0].id)).message;
  const r = []; for (const id of [o.f[0].id, o.al[0].id]) { const d = await p.X(x.api.get(W(`invoices/${id}`))); r.push(`ödenen ${d.paid} Kalan ${d.open}`); } const c = await p.X(x.api.get(W(`accounts/${o.C}`)));
  console.log(ad.padEnd(18), sil ? "silinip döndü" : "ikiz        ", "satış", r[0], "| alış", r[1], "| bakiye", c.totals.balance, "|", m);
}
console.log("mutabakat", (await p.X(x.api.get(W("ledger/integrity")))).ok); await x.server.close();
