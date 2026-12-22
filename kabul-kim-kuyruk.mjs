// `oh` kabulü 2/… — KUYRUKTAYKEN DURUM DEĞİŞİRSE ve KAÇ KEZ (T 4, 5; H13, H14, E12, S-C5C-5/6, S7-b, 4.3). "Taksitli" kişiler bugünkü programda da kuyruğa girer: hücre yalnız yeni elemeyi / tutarı ölçer.
import { DK, GUN, SAAT, SOZ, SUPHELI, TEDARIKCI, YOK, atlandi, bitir, borclu, durum, hucre, ileti, kur, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["Q01", "Q02", "Q03", "Q04", "Q05", "Q09", "Q10", "Q11", "Q12", "Q14", "Q15"];
const ctx = await startWa({ now: SAAT });
const k = kur(ctx);
// Taksitli kişi: 800 = 2 × 400 (05.09, 05.10) → gecikmiş 800 / 05.09; söz verilebilsin diye 100'lük gecikmiş Borç Yaz (25.09) → toplam 900.
const taksitli = async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 800, "2026-08-05", 2, "2026-09-05"); await k.borc(c, 100, "2026-09-01", "2026-09-25"); return c; };
const faturali = async ad => { const c = await k.cari(ad); await k.fatura(c, 900, "2026-09-01", "2026-09-20"); return c; };

// Her satır: kişi kuyruğa alınır → işçi çalışmadan olay → işçi. b = beklenen { iş, ileti }.
const A = [
  ["Q01", "fatura 900 kuyrukta, 250 ödendi → 650 (5.2)", faturali, c => k.tahsil(c, 250), c => ({ iş: "accepted", ileti: [ileti(c.ad, "20.09.2026", "650,00", borclu("650,00"))] })],
  ["Q02", "taksit 400 + 400 + borç 100 kuyrukta, 400 ödendi → 500 / 25.09 (en eski AÇIK kalem borç kaydı)", taksitli, c => k.tahsil(c, 400), c => ({ iş: "accepted", ileti: [ileti(c.ad, "25.09.2026", "500,00", borclu("500,00"))] })],
  ["Q03", "kuyruktayken söz verildi → Atlandı (S-C5C-5)", taksitli, c => k.sozVer(c, "2026-11-10"), () => ({ iş: ["skipped", SOZ], ileti: [] })],
  ["Q04", "kuyruktayken türü Tedarikçi oldu → Atlandı (S-C5C-6)", taksitli, c => k.duzelt(c, { type: "supplier" }), () => ({ iş: ["skipped", TEDARIKCI], ileti: [] })],
  ["Q05", "kuyruktayken şüpheli açıldı → Atlandı (S7-b)", taksitli, c => k.supheli(c, 150), () => ({ iş: ["skipped", SUPHELI], ileti: [] })],
  ["Q06", "DEĞİŞMEZ: kuyruktayken hepsi ödendi → Atlandı — Gecikmiş Borç Yok (5.1)", async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 300, "2026-08-05", 1, "2026-09-05"); return c; }, c => k.tahsil(c, 300), () => ({ iş: ["skipped", YOK], ileti: [] })],
  ["Q07", "DEĞİŞMEZ: kuyruktayken pasif yapıldı (5.6)", taksitli, c => k.duzelt(c, { status: "passive" }), () => ({ iş: ["skipped", "Pasif Cari"], ileti: [] })],
  ["Q08", "DEĞİŞMEZ: kuyruktayken 'istemiyor' işaretlendi (5.6)", taksitli, c => k.duzelt(c, { waOptOut: true }), () => ({ iş: ["skipped", "WhatsApp Mesajı İstemiyor"], ileti: [] })],
  ["Q09", "kuyruktayken yeni fatura kalemi gecikti (130, 10.09) → 430 / 05.09", async ad => { const c = await k.cari(ad); await k.taksitliFatura(c, 300, "2026-08-05", 1, "2026-09-05"); return c; }, c => k.borc(c, 130, "2026-09-01", "2026-09-10"), c => ({ iş: "accepted", ileti: [ileti(c.ad, "05.09.2026", "430,00", borclu("430,00"))] })],
  ["Q10", "kuyruktayken şüpheli açıldı ve aynı gün çıkarıldı → gider 900 (4.3)", taksitli, async c => { const d = await k.supheli(c, 150); await k.supheliEylem(c, d, "release", {}); }, c => ({ iş: "accepted", ileti: [ileti(c.ad, "05.09.2026", "900,00", borclu("900,00"))] })],
];
for (const [no, ad, ac, olay, b] of A) await hucre(no, ad, async () => {
  const c = await ac(`Kuyruk ${no}`);
  const id = await k.baslatOk(c);
  await olay(c);
  await ctx.drain();
  const j = await k.is(id, c);
  return { b: b(c), g: { iş: j.state === "accepted" ? "accepted" : atlandi(j), ileti: k.giden(c) } };
});

await hucre("Q11", "Sözle atlanan kişi ALMAMIŞ sayılır: aynı gün söz silinince yeni gönderimde gider (4.3)", async () => {
  const c = await taksitli("Kuyruk Q11");
  const id = await k.baslatOk(c); await k.sozVer(c, "2026-11-10"); await ctx.drain();
  const ilk = atlandi(await k.is(id, c));
  await k.sozVer(c, "");
  const p = durum(await k.onizle(c), c);
  if (p === "gider") { await k.baslatOk(c); await ctx.drain(); }
  return { b: [["skipped", SOZ], "gider", [ileti(c.ad, "05.09.2026", "900,00", borclu("900,00"))]], g: [ilk, p, k.giden(c)] };
});
await hucre("Q12", "Duraklat → söz verildi → Devam Et: aynı denetim (5.3)", async () => {
  const c = await taksitli("Kuyruk Q12"); const id = await k.baslatOk(c);
  await k.ham(`/api/workspace/whatsapp/batches/${id}/pause`, {}); await k.sozVer(c, "2026-11-10");
  const r = await k.ham(`/api/workspace/whatsapp/batches/${id}/resume`, {}); await ctx.drain();
  return { b: [200, ["skipped", SOZ], []], g: [r.status, atlandi(await k.is(id, c)), k.giden(c)] };
});
await hucre("Q13", "DEĞİŞMEZ: süren iş varken ikinci gönderim 'Zaten Kuyrukta'", async () => {
  const c = await taksitli("Kuyruk Q13"); await k.baslatOk(c);
  const p = durum(await k.onizle(c), c); const r = await k.baslat(c); await ctx.drain();
  return { b: ["Zaten Kuyrukta", 400, 1], g: [p, r.status, k.giden(c).length] };
});
await hucre("Q14", "Gönderim anında gecikmiş alanı okunamadı → 'Atlandı — Gecikmiş Borç Okunamadı' (3.1)", async () => {
  const s = ctx.server.app.context.accounts; k.kosul(typeof s?.detail === "function", "cari servisinde detail yok");
  const c = await taksitli("Kuyruk Q14"); const d = await taksitli("Kuyruk Q14 Eşi"); const id = await k.baslatOk([c, d]);
  const eski = { detail: s.detail, waFacts: s.waFacts };
  const boz = f => (...r) => { const a = f(...r); if (a?.id !== c.id) return a; const { overdueDebt, overdueSince, overdueDebtCount, ...t } = a.totals; return { ...a, totals: t }; };
  s.detail = boz(eski.detail); s.waFacts = boz(eski.waFacts);
  try { await ctx.drain(); } finally { Object.assign(s, eski); }
  return { b: [["skipped", "Gecikmiş Borç Okunamadı"], [], 1], g: [atlandi(await k.is(id, c)), k.giden(c), k.giden(d).length] };
});
// ---- Günler (saat ilerler; bu yüzden sonda)
await hucre("Q15", "Sabah 800+100 gitti; öğlen 400'lük fatura gecikti: aynı gün 'Daha Önce Gönderildi', ertesi gün 1.300 (4.1, H14)", async () => {
  const c = await taksitli("Kuyruk Q15"); await k.baslatOk(c); await ctx.drain();
  ctx.clock.advance(180 * DK); await k.fatura(c, 400, "2026-09-10", "2026-10-15");
  const ayni = durum(await k.onizle(c), c); const r = await k.baslat(c); await ctx.drain();
  ctx.clock.advance(GUN); const erte = durum(await k.onizle(c), c);
  if (erte === "gider") { await k.baslatOk(c); await ctx.drain(); }
  return { b: ["Daha Önce Gönderildi", 400, "gider", ["900,00 TL", "1.300,00 TL"]], g: [ayni, r.status, erte, k.giden(c).map(p => p[3])] };
});
await hucre("Q16", "DEĞİŞMEZ: saat bir gün geri alınırsa o güne ikinci hatırlatma yok (E12)", async () => {
  const c = await k.cari("Kuyruk Q16"); await k.taksitliFatura(c, 300, "2026-08-05", 1, "2026-09-05");
  await k.baslatOk(c); await ctx.drain(); ctx.clock.advance(GUN); ctx.clock.advance(-GUN);
  return { b: ["Daha Önce Gönderildi", 1], g: [durum(await k.onizle(c), c), k.giden(c).length] };
});
await ctx.close();
bitir(BUGUN_TUTMAZ);
