// (D) makbuz + taksit ekstresi: Toplam = Tahsil edilen + Kalan + yazılan öbür tutarlar; + Tahsilat ipucu. KOK = kod ağacı.
import { writeFileSync } from "node:fs";
const R = process.env.KOK, CIK = process.env.CIK || "/root/destek-ortam/dk-devir-2/b";
const { islemler } = await import(`${R}/test/fixtures/fatura-255-ortak.mjs`);
const { boot, pdfText } = await import(`${R}/test/banka-210-ortak.mjs`);
const B = await boot({ now: { time: "2026-11-02T09:00:00", fixed: true } }); const D = islemler(B.app, B.api); const { api, w, ok } = D; let g = 3;
const gun = () => { const x = `2026-11-${String(g++ % 27 + 2).padStart(2, "0")}`; return x; };
const n = t => Number(String(t).replace(/\./g, "").replace(",", ".").replace("−", "-"));
const pdf = async (u, ad) => { const r = await api.raw("GET", w(u)); if (r.status !== 200) return `HTTP ${r.status}`; if (ad) writeFileSync(`${CIK}/${ad}.pdf`, r.buffer); return pdfText(r.buffer).replace(/\s+/g, " "); };
const tut = (t, etiket) => { const m = t.match(new RegExp(`${etiket}:? *(−?-?[\\d.]+,\\d\\d)`, "i")); return m ? n(m[1]) : null; };
async function yaz(ad, id, C) {
  const k = await D.oku(`plans/${id}`); const t = k.totals; const e = [...k.entries].reverse().find(x => x.kind === "in" && !x.opening);
  const ek = await pdf(`plans/${id}/ekstre.pdf`, `${ad}-ekstre`); const mk = e ? await pdf(`plans/${id}/entries/${e.id}/makbuz.pdf`, `${ad}-makbuz`) : "(karttan tahsilat yok)";
  const top = [t.paid, t.remaining, t.returned, t.nettedNote, t.nettedBuy].reduce((a, b) => a + (b || 0), 0);
  const al = s => Object.fromEntries([["toplam", "Toplam borç"], ["tahsil", "Tahsil edilen"], ["kalan", "Kalan borç"], ["iade", "İade / değersiz ile kapanan"], ["alacakyaz", "Alacak Yaz ile kapanan"], ["alis", "Alış ile kapanan"]].map(([a, b]) => [a, tut(s, b)]));
  const m = al(mk); const ms = (m.tahsil || 0) + (m.kalan || 0) + (m.iade || 0) + (m.alacakyaz || 0) + (m.alis || 0);
  console.log(`\n== ${ad}\n  ekran ${JSON.stringify([t.total, t.paid, t.remaining, t.returned, t.nettedNote, t.nettedBuy])} toplam=${t.total} parçalar=${top} ${Math.abs(top - t.total) < .01 ? "TUTAR" : "TUTMAZ"} own=${t.ownPaid}/${t.ownRemaining}\n  makbuz ${JSON.stringify(m)} ${e ? (Math.abs(ms - m.toplam) < .01 ? "TUTAR" : "TUTMAZ " + ms) : ""}\n  ekstre satırları: ${(ek.match(/(İade \/ değersiz|Alacak Yaz|Alış) ile kapanan: [\d.,]+/g) || []).join(" | ") || "yok"}`);
  const odendi = t.remaining <= .005; if (odendi) console.log(`  İPUCU: ${(t.ownRemaining ?? 0) > .005 ? "Kartın kalanı tahsilat dışında kapandı; girilen tutar carinin avansı olur" : "Kart ödendi; girilen tutar avans (fazla tahsilat) olur, kaydederken onay sorulur"}`);
  return t;
}
const ay = (C, t) => D.kayit(C, "credit", t, "2026-11-10"), al = (C, t) => D.fatura(C, "2026-11-11", { kind: "purchase", net: t, kdv: 0 });
const kartTah = (id, t, ek = {}) => D.dene(`plans/${id}/entries`, { kind: "in", amount: String(t), method: "cash", date: "2026-11-20", similarOk: true, cashForce: true, ...ek });
const yeni = async ad => { const C = await D.cari(ad); return [C, await D.kart(C, "2026-11-02", 900, 3, "2026-12-01", false)]; };
const dene = async (ad, f) => { try { await f(); } catch (e) { console.log(`\nHATA ${ad}: ${String(e.message).slice(0, 500)}`); } };
D.gun("2026-11-25");
await dene("D1", async () => { const [C, k] = await yeni("Kağıt Bir"); await ay(C, 100); await al(C, 50); await kartTah(k, 200); await yaz("D1", k, C); });
await dene("D-hepsi", async () => { const [C, k] = await yeni("Kağıt Dört Neden"); const f = await D.urun("Defter", { unitPrice: "100", openingQty: "100", openingCash: false, openingDate: "2026-11-02" }); await D.yaz("iade", `stock/${f}/moves`, { kind: "in", reason: "return", qty: "1", unitPrice: "70", pay: "account", accountId: C, date: "2026-11-12" }); await ay(C, 100); await al(C, 50); await kartTah(k, 200); await D.supheli(C, 100, "2026-11-21"); const { records } = await D.oku(`accounts/${C}/doubtful`); await D.yaz("değersiz", `accounts/${C}/doubtful/${records[0].id}/write-off`, { amount: "30", date: "2026-11-22" }); await yaz("D-hepsi", k, C); });
await dene("D-temiz", async () => { const [C, k] = await yeni("Temiz"); await kartTah(k, 200); await yaz("D-temiz", k, C); });
await dene("D-kapali", async () => { const [C, k] = await yeni("Kapalı"); await ay(C, 100); await kartTah(k, 200); await ok("kapat", api.put(w(`plans/${k}`), { status: "closed", confirm: true, force: true })); await yaz("D-kapali", k, C); });
await dene("T1 Alacak Yaz 900", async () => { const [C, k] = await yeni("İpucu Alacak"); await ay(C, 900); await yaz("T1", k, C); const r = await kartTah(k, 100); console.log(`  + Tahsilat 100 → ${r.status} ${r.code || ""} ${r.error || ""}`); if (r.status >= 400) { const q = await kartTah(k, 100, { advance: true, overpay: true, advanceOk: true }); console.log(`  onayla → ${q.status} ${q.code || ""}`); } console.log(`  bakiye ${(await D.oku(`accounts/${C}`)).totals.balance}`); });
await dene("T2 cariden tahsilat 900", async () => { const [C, k] = await yeni("İpucu Cariden"); await D.kayit(C, "in", 900, "2026-11-12"); await yaz("T2", k, C); const r = await kartTah(k, 100); console.log(`  + Tahsilat 100 → ${r.status} ${r.code || ""} ${r.error || ""}`); console.log(`  bakiye ${(await D.oku(`accounts/${C}`)).totals.balance}`); });
await dene("T3 cariden 600 + Alacak Yaz 300", async () => { const [C, k] = await yeni("İpucu Karma"); await D.kayit(C, "in", 600, "2026-11-12"); await ay(C, 300); await yaz("T3", k, C); });
await dene("T4 taksitli fatura, faturaya tahsilat", async () => { const C = await D.cari("Faturalı"); const f = await D.fatura(C, "2026-11-02", { net: 900, payment: { rest: "installments", installments: { count: 3, firstDue: "2026-12-01", everyMonths: 1 } } }); const k = (await D.oku(`invoices/${f}`)).planId; await D.kayit(C, "in", 900, "2026-11-12"); await yaz("T4", k, C); });
await dene("D-fazla", async () => { const [C, k] = await yeni("Fazla"); await ay(C, 100); await kartTah(k, 850); await yaz("D-fazla", k, C); });
await B.server.close(); process.exit(0);
