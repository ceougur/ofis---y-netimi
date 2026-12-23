// Yeni yılda arşivdeki taksitli faturaya iade; oturumda aynı fatura İPTAL edilir / küçültülür. Stoklu kalemle.
import { ac, devret, kapat, vadeli, oturumAc, vazgec, hal, canli, read, Y, K } from "./ortak.mjs";
const yaz = (...a) => console.log(...a);
const kur = async (p, taksitli) => { const h = { ad: "Stoklu Cari" }; h.C = await p.cari(h.ad);
  h.urun = (await p.ok("ürün", p.api.post(p.w("stock"), { name: "Kalem", unit: "Adet", minQty: "", unitPrice: "", openingQty: "", openingCash: false, openingDate: "" }))).id;
  await p.ok("giriş", p.api.post(p.w(`stock/${h.urun}/moves`), { pay: "none", note: "g", kind: "in", qty: "20", unitPrice: "50", date: "2026-06-01" }));
  h.govde = qty => ({ kind: "sale", accountId: h.C, issueDate: "2026-12-01", lines: [{ itemId: h.urun, name: "Kalem", qty, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: taksitli ? { cheques: [], endorse: [], ...vadeli(2, "2027-01-15") } : { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2026-12-01" }, force: true, cashForce: true, stockForce: true });
  const f = await p.ok("fatura", p.api.post(p.w("invoices"), h.govde(10))); h.f = { id: f.id, line: (await p.ok("f", p.api.get(p.w(`invoices/${f.id}`)))).lines[0].id, kind: "sale", fiyat: 100 }; h.plan = await p.kartOf(h.C); return h; };
const iade = (p, h, gun, qty, ars) => p.ok(`iade ${gun}`, p.api.post(p.w("invoices"), { kind: "sale_return", accountId: h.C, originalId: ars ? `arsiv:2026:${h.f.id}` : h.f.id, issueDate: gun, lines: [{ originLineId: h.f.line, itemId: h.urun, name: "Kalem", qty, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
const stokOf = async (s, h) => { const u = await s.p.ok("s", s.p.api.get(s.p.w(`stock/${h.urun}`))); const q = u.item || u; return q.qty ?? q.quantity ?? q.balance ?? JSON.stringify(q).slice(0, 200); };
const oz = async (s, h) => { const x = await hal(s, [h]); return `cari ${x.cari[h.ad].split("|")[3]} · kart ${x.kart[h.ad].join(" / ").split("|").slice(-2).join(" ") || "yok"} · stok ${await stokOf(s, h)} · mizan ${x.mizan.join(" ")}`; };
const IS = { "iptal": (o, h) => o.iptal(h.f.id), "10 → 2 adet düzenleme": (o, h) => o.ok("düzenle", o.api.post(o.w(`invoices/${h.f.id}/edit`), h.govde(2))), "iade 8": (o, h) => iade(o, h, K, 8, false) };
for (const taksitli of [true, false]) for (const [ad, is] of Object.entries(IS)) {
  const s = await ac(); const h = await kur(s.p, taksitli); await devret(s); await iade(s.p, h, "2027-01-04", 3, true);
  yaz(`== ${taksitli ? "taksitli" : "açık"} · yeni yıl iade 3 + oturumda ${ad}\n   önce : ${await oz(s, h)}`);
  const { job, o } = await oturumAc(s); try { await is(o, h); const d = await Y.bitir(s.api, job); yaz(`   Bitir ${d.state} ${(d.nedenler || []).map(n => n.kod + ": " + n.neOldu).join(" || ").slice(0, 400)}`); if (d.state === "oturum") await vazgec(s, job); } catch (e) { yaz("   RET " + e.message.slice(0, 250)); await vazgec(s, job); }
  let m = "yeşil"; try { await s.p.mutabakat("m"); } catch (e) { m = "KIRMIZI " + e.message.slice(0, 250); }
  yaz(`   sonra: ${await oz(s, h)} · Mutabakat ${m}`);
  const z = await ac(); const g = await kur(z.p, taksitli); await iade(z.p, g, "2027-01-04", 3, false); let r = "200"; try { await is(z.p, g); } catch (e) { r = "RET " + e.message.slice(0, 260); } yaz(`   devirsiz: ${r}`);
  await kapat();
}
