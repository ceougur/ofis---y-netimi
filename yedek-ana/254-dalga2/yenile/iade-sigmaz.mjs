// D2 ikinci bakış (dk-yenile B1 / B2 yeniden üretimi): yeni yılda iadesi olan fatura oturumda iptal / düzenleme / iade. Uydurma veri; beklenen = devirsiz dosyanın davranışı.
import { T, ac, cariYaz, duzeltmeOturumu, mizan } from "./ortak-y.mjs";
const bos = { cash: [], cheques: [], endorse: [] };
const TUR = {
  taksitli: { rest: T(2, "2027-01-15") }, acik: { rest: "open", vade: "2027-01-15" }, borcKarti: { rest: "open", vade: "2026-12-01", kart: true },
};
async function kur(ad, tur) {
  const d = await ac("2026-01-02"); await d.sirket(ad); d.gun("2026-12-01"); await d.ok("kasa açılışı", "post", "cash/opening", { amount: "5000", date: "2026-12-01" });
  const C = await d.cari(`Cari ${ad}`), g = TUR[tur];
  const f = tur === "taksitli" ? await d.fatura(C, "2026-12-01", 10, 100, T(2, "2027-01-15")) : await d.fatura(C, "2026-12-01", 10, 100, { vade: g.vade });
  if (g.kart) { d.gun("2026-12-02"); await d.kart(C, "2026-12-02", 1000, 2, "2027-01-15"); }
  return { d, C, f };
}
const duzenle = (ok, f, C, adet, tur, ek = {}) => ok("düzenle", "post", `invoices/${f.id}/edit`, { kind: "sale", accountId: C, issueDate: "2026-12-01", ...(tur === "taksitli" ? {} : { dueDate: TUR[tur].vade }), lines: [{ name: "Hizmet", qty: adet, unitPrice: 100, discountRate: 0, vatRate: 0 }], payment: { ...bos, ...(tur === "taksitli" ? T(2, "2027-01-15") : { rest: "open" }) }, force: true, ...ek });
const IS = {
  iptal: { o: (s, f) => s.iptal(f.id), d: (d, f) => d.ok("iptal", "post", `invoices/${f.id}/cancel`, { reason: "düzeltme", force: true, cashForce: true, stockForce: true }) },
  "10→2": { o: (s, f, C, t) => duzenle(s.ok, f, C, 2, t), d: (d, f, C, t) => duzenle(d.ok, f, C, 2, t) },
  "10→5": { o: (s, f, C, t) => duzenle(s.ok, f, C, 5, t), d: (d, f, C, t) => duzenle(d.ok, f, C, 5, t) },
  "iade 8": { o: (s, f) => s.iade(f, "2026-12-30", 8), d: (d, f) => d.iade(f, "2026-12-30", 8) },
  "iade 7": { o: (s, f) => s.iade(f, "2026-12-30", 7), d: (d, f) => d.iade(f, "2026-12-30", 7) },
};
const [turler, isler] = [(process.env.TUR || "taksitli,acik,borcKarti").split(","), (process.env.IS || Object.keys(IS).join(",")).split(",")];
for (const tur of turler) await Promise.all(isler.map(async is => {
  const cikti = [];
  try {
    const { d, C, f } = await kur(`${tur} ${is}`, tur); d.gun("2027-01-04");
    d.gun("2027-01-08"); await d.devir(); await d.iade({ ...f, arsiv: `arsiv:2026:${f.id}` }, "2027-01-08", 3);
    const once = await cariYaz(d, C); const s = await duzeltmeOturumu(d); let b;
    try { await IS[is].o(s, f, C, tur); b = await s.bitir(); if (b.durum !== "done") await s.vazgec().catch(() => {}); } catch (e) { b = { durum: "RET", metin: String(e.message).slice(0, 200) }; await s.vazgec().catch(() => {}); }
    const sonra = await cariYaz(d, C), mut = await d.mutabakat(); await d.kapat();
    cikti.push(`yeni yıl iadesi 3 · oturumda ${is} → Bitir ${b.durum} ${b.kod || ""} ${process.env.METIN ? b.metin : (b.n || []).map(n => n.neOldu).join(" || ").slice(0, 330) || b.metin || ""}`, `   önce ${once} · sonra ${sonra} · Mutabakat ${mut}`);
  } catch (e) { cikti.push(`HATA ${String(e.message).slice(0, 300)}`); }
  try {
    const { d, C, f } = await kur(`${tur} ${is} d`, tur); d.gun("2027-01-08"); await d.iade(f, "2027-01-08", 3); let r = "200";
    try { await IS[is].d(d, f, C, tur); } catch (e) { r = String(e.message).slice(0, 260); }
    cikti.push(`   devirsiz: ${r} → ${await cariYaz(d, C)}`); await d.kapat();
  } catch (e) { cikti.push(`DEVİRSİZ HATA ${String(e.message).slice(0, 300)}`); }
  console.log(`== ${tur}: ${cikti.join("\n")}`);
}));
process.exit(0);
