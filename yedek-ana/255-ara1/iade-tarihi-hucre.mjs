// KS53-1 (kb-5) ve dk-olcu-1 B-1'in çıkış yolu: program ne yapıyor?
import path from "node:path";
const KOK = process.env.KOK; const { bootGO, ACC, must } = await import(path.join(KOK, "test/gider-odemesi-255-ortak.mjs"));
const go = await bootGO();
const acik = async (id, g) => { const r = (await go.api.get(`${ACC}/${id}/open-payable?date=${g}`)).data; return `açık ${r.open} alınan ${r.received}`; };
const faturalar = async ad => (await go.rapor("acik-faturalar")).rows.filter(r => r.join().includes(ad)).map(r => [r[1], r[2], r[6]].join(" "));
// 1) KS53-1
{ const id = await go.cari("KS53 Kişi"); await go.yaz(id, { kind: "in", amount: 10000, date: "2026-09-01" }); const { entryId: p } = await go.odeme(id, 12000, "2026-09-16"); const f = await go.alis(id, 3000, "2026-09-20");
  const on = (await go.api.get(`${ACC}/${id}/open-payable?date=2026-09-16&payment=${p}&amount=12000`)).data; const r = await go.duzelt(id, p, { expense: true, expenseCode: "rent" });
  console.log("KS53-1 sonradan:", JSON.stringify(on), "gider", r.expenseWritten?.amount, "bakiye", await go.bakiye(id), "| fatura", await go.faturaKalan(f.id), "|", await acik(id, "2026-10-01"), "|", await faturalar("KS53 Kişi")); }
{ const id = await go.cari("KS53 Baştan"); await go.yaz(id, { kind: "in", amount: 10000, date: "2026-09-01" }); const g = await go.gider(id, 12000, "2026-09-16"); const f = await go.alis(id, 3000, "2026-09-20");
  console.log("KS53 baştan işaretli:", "gider", g.expenseWritten?.amount, "bakiye", await go.bakiye(id), "| fatura", await go.faturaKalan(f.id), "|", await acik(id, "2026-10-01")); }
// 2) B-1 ve çıkış yolları
const b1 = async ad => { const id = await go.cari(ad); const s = await go.satis(id, 10000, "2026-09-01"); const inv = (await must("fatura", go.api.get(`/api/workspace/invoices/${s.id}`)));
  await must("iade", go.api.post("/api/workspace/invoices", { kind: "sale_return", accountId: id, originalId: s.id, issueDate: "2026-09-05", lines: [{ originLineId: inv.lines[0].id, qty: 1 }], payment: { method: "account" } })); return { id, s }; };
{ const { id } = await b1("B1 Kişi"); await go.yaz(id, { kind: "in", amount: 50000, date: "2026-09-10" }); const g = await go.gider(id, 20000, "2026-09-20"); console.log("B-1:", g.expenseWritten?.amount, await go.bakiye(id), await acik(id, "2026-10-01")); const g2 = await go.gider(id, 20000, "2026-10-20"); console.log("B-1 ikinci ay:", g2.expenseWritten?.amount, await go.bakiye(id)); }
// çıkış A: alınan para tahsilat yerine Alacak Yaz + Kasa? · çıkış B: Alacak Yaz (gider) + işaretsiz ödeme
{ const { id } = await b1("B1 Çıkış"); await go.yaz(id, { kind: "in", amount: 50000, date: "2026-09-10" }); const o = await go.odeme(id, 20000, "2026-09-20"); await go.alacak(id, 20000, "2026-09-20"); console.log("çıkış (Ödeme + Alacak Yaz 20.000):", await go.bakiye(id), await acik(id, "2026-10-01")); }

// T8: satış 10, kısmi iade 4, tahsilat 10 (fazla), 12 işaretli · T10: iade 1, 9 tahsil, 50 alındı, 20 işaretli · örnek 9: satış 10, 6 tahsil, tam iade, 12 işaretli
const cok = async (ad, iade, sira) => { const id = await go.cari(ad); const s = (await must("satış", go.api.post("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: "2026-09-01", pricesIncludeVat: false, lines: [{ name: "Hizmet", qty: 10, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: { method: "account" } })));
  const inv = (await must("fatura", go.api.get(`/api/workspace/invoices/${s.id}`))); const iadeYap = g => must("iade", go.api.post("/api/workspace/invoices", { kind: "sale_return", accountId: id, originalId: s.id, issueDate: g, lines: [{ originLineId: inv.lines[0].id, qty: iade }], payment: { method: "account" } }));
  const out = []; for (const [g, tur, n] of sira) { if (tur === "iade") await iadeYap(g); else if (tur === "in") await go.yaz(id, { kind: "in", amount: n, date: g }); else { const r = await go.gider(id, n, g); out.push(`G ${n}: gider ${r.expenseWritten?.amount} bakiye ${await go.bakiye(id)}`); } } console.log(ad, "·", out.join(" · "), "| satış kalan", await go.faturaKalan(s.id), "|", await acik(id, "2026-11-30")); };
await cok("T8 fazla tahsilat", 4, [["2026-09-05", "iade"], ["2026-09-06", "in", 10000], ["2026-09-20", "G", 12000]]);
await cok("T10 küçük iade + alınan", 1, [["2026-09-05", "iade"], ["2026-09-06", "in", 9000], ["2026-09-08", "in", 50000], ["2026-09-20", "G", 20000], ["2026-10-20", "G", 20000]]);
await cok("Örnek 9", 10, [["2026-09-02", "in", 6000], ["2026-09-05", "iade"], ["2026-09-20", "G", 12000]]);
await cok("Avans sonra satış iade", 10, [["2026-08-20", "in", 50000], ["2026-09-05", "iade"], ["2026-09-20", "G", 20000]]);
process.exit(0);
