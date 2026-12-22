// `oh` kabulü 5/… — ELLE (wa.me) METİN (T 3.5; OH-3 = A; iş emri 3.11). Kişi listesi ucunun (whatsapp/targets) ürettiği metin; ekrandaki hazır metin kabul-ekran.mjs'de. Bugün = 03.11.2026.
import { SAAT, bitir, borclu, hucre, ileti, kur, startWa } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["M01", "M02", "M03", "M05", "M06", "M09", "M10", "M11"];
const ctx = await startWa({ now: SAAT });
const k = kur(ctx);
const hedef = async (c, kind = "statement") => { const r = await k.post("kişi listesi", "/api/workspace/whatsapp/targets", { ids: [c.id], kind, preset: "thisYear" }); return r.recipients.find(x => x.id === c.id); };
const satir = h => String(h.statement || "").split(/\r?\n/).filter(l => /^(Vadesi geçen|Sıradaki taksit)/.test(l));
const bak = async c => { const h = await hedef(c); return { overdue: h.overdue, satır: satir(h) }; };
const bek = (n, tutar, yazi, ...ek) => ({ overdue: { count: n, amount: tutar }, satır: [...(n ? [`Vadesi geçen: ${n} kalem, ${yazi} TL`] : []), ...ek] });

await hucre("M01", "Fatura 900 + borç kaydı 500: '2 kalem, 1.400,00 TL'", async () => { const c = await k.cari("Metin M01"); await k.fatura(c, 900, "2026-09-01", "2026-09-20"); await k.borc(c, 500, "2026-09-15", "2026-10-01"); return { b: bek(2, 1400, "1.400,00"), g: await bak(c) }; });
await hucre("M02", "Taksitli 2 × 400: 'taksit' değil 'kalem'; 'Sıradaki taksit' aynen", async () => { const c = await k.cari("Metin M02"); await k.taksitliFatura(c, 800, "2026-08-05", 2, "2026-09-05"); return { b: bek(2, 800, "800,00", "Sıradaki taksit: 05.09.2026 · 400,00 TL"), g: await bak(c) }; });
await hucre("M03", "Taksit 600 (05.10; 05.12 gelmedi) + fatura 500: 2 kalem 1.100; sıradaki taksit kart dağılımından", async () => { const c = await k.cari("Metin M03"); await k.taksitliFatura(c, 600, "2026-09-05", 1, "2026-10-05"); await k.taksitliFatura(c, 700, "2026-09-06", 1, "2026-12-05"); await k.fatura(c, 500, "2026-09-10", "2026-09-30"); return { b: bek(2, 1100, "1.100,00", "Sıradaki taksit: 05.10.2026 · 600,00 TL"), g: await bak(c) }; });
await hucre("M04", "DEĞİŞMEZ: tedarikçiye 'Vadesi geçen' yazılmaz (1.000 avans; OH-3 = A, H17)", async () => { const c = await k.cari("Metin M04", { type: "supplier" }); await k.hareket(c, { kind: "out", amount: 1000, date: "2026-11-02" }); return { b: bek(0, 0), g: await bak(c) }; });
await hucre("M05", "Şüphelide satır YAZILIR, şüpheli hariç: 900'ün 300'ü şüpheli → 1 kalem 600 (OH-3)", async () => { const c = await k.cari("Metin M05"); await k.borc(c, 300, "2026-08-01", "2026-08-05"); await k.borc(c, 600, "2026-08-10", "2026-09-05"); await k.supheli(c, 300); return { b: bek(1, 600, "600,00"), g: await bak(c) }; });
await hucre("M06", "Söz vermiş müşteride satır YAZILIR (OH-3)", async () => { const c = await k.cari("Metin M06"); await k.borc(c, 700, "2026-09-01", "2026-09-21", "2026-11-10"); return { b: bek(1, 700, "700,00"), g: await bak(c) }; });
await hucre("M07", "DEĞİŞMEZ: gecikmişi olmayanda (vade bugün 610) satır yok", async () => { const c = await k.cari("Metin M07"); await k.fatura(c, 610, "2026-10-01", "2026-11-03"); return { b: bek(0, 0), g: await bak(c) }; });
await hucre("M08", "DEĞİŞMEZ: bize alacaklıda satır yok", async () => { const c = await k.cari("Metin M08"); await k.fatura(c, 500, "2026-09-01", "2026-09-20"); await k.hareket(c, { kind: "credit", amount: 650, date: "2026-10-01" }); return { b: bek(0, 0), g: await bak(c) }; });
await hucre("M09", "Kapatılmış kartın borçta kalanı: 2 kalem 600; 'Sıradaki taksit' yok (açık kart yok)", async () => { const c = await k.cari("Metin M09"); const f = await k.taksitliFatura(c, 600, "2026-08-05", 2, "2026-09-05"); await k.put("Kartı Kapat", `/api/workspace/plans/${f.planId || f.plan?.id}`, { status: "closed", closeRemaining: 600 }); return { b: bek(2, 600, "600,00"), g: await bak(c) }; });
await hucre("M10", "Elle ve otomatik AYNI tutar: fatura 900 + borç 500 + taksit 100 → ikisi de 1.500", async () => { const c = await k.cari("Metin M10"); await k.fatura(c, 900, "2026-09-01", "2026-09-20"); await k.borc(c, 500, "2026-09-15", "2026-10-01"); await k.taksitliFatura(c, 100, "2026-09-05", 1, "2026-10-05"); const h = await hedef(c); await k.baslatOk(c); await ctx.drain(); return { b: [1500, 3, [ileti(c.ad, "20.09.2026", "1.500,00", borclu("1.500,00"))]], g: [h.overdue.amount, h.overdue.count, k.giden(c)] }; });
await hucre("M11", "Mesaj türünde {Vadesi Geçen}'in kaynağı aynı sayı: 1 kalem 430", async () => { const c = await k.cari("Metin M11"); await k.fatura(c, 430, "2026-09-01", "2026-09-22"); const h = await hedef(c, "message"); return { b: [{ count: 1, amount: 430 }, ""], g: [h.overdue, h.statement] }; });
await hucre("M12", "DEĞİŞMEZ: elle listede pasif ve 'istemiyor' seçilemez; şüpheli / sözlü seçilebilir", async () => {
  const a = await k.cari("Metin M12 Pasif"); await k.duzelt(a, { status: "passive" }); const b = await k.cari("Metin M12 İstemiyor", { waOptOut: true }); const c = await k.cari("Metin M12 Sözlü"); await k.borc(c, 70, "2026-09-01", "2026-09-21", "2026-11-10");
  const g = []; for (const x of [a, b, c]) { const h = await hedef(x); g.push([h.valid, h.reason || ""]); } return { b: [[false, "Pasif Cari"], [false, "WhatsApp Mesajı İstemiyor"], [true, ""]], g };
});
await hucre("M13", "DEĞİŞMEZ: ekstre metninin öbür satırları aynı (taksitli; bakiye satırı ve dönem)", async () => { const c = await k.cari("Metin M13"); await k.taksitliFatura(c, 300, "2026-08-05", 1, "2026-09-05"); const l = String((await hedef(c)).statement).split("\n"); return { b: ["Sayın Metin M13,", "*Güncel bakiye: 300,00 TL (borcunuz)*", "İyi günler dileriz."], g: [l[0], l.find(x => x.startsWith("*Güncel")), l.at(-1)] }; });
await ctx.close();
bitir(BUGUN_TUTMAZ);
