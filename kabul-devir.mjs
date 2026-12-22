// `oh` kabulü 8/… — DEVREDİLMİŞ YENİ YIL (T 8.1; H18; iş emri 3.5 "devredilen yeni yılda iz kalır"). Kesim 31.12.2026, okuma 05.01.2027 (NOW, devir düzeneği). Beklenen, devirsiz eşin ELLE hesabı: devir kişi, neden, tutar ve vadeyi değiştirmez.
import { OFFICE, PNID, SOZ, SUPHELI, TOKEN, URLS, WABA, bitir, borclu, durum, hucre, ileti, kisi, kur, startWa, yukle } from "./ortak-oh.mjs";

const BUGUN_TUTMAZ = ["D01", "D02", "D03", "D04", "D05", "D06", "D07", "D08", "D09"];
const { NOW, basicScenario, takas } = await yukle("test/fixtures/devir-d4b2-ortak.mjs");
const { apiOf } = await yukle("test/banka-210-ortak.mjs");
const ctx = await startWa({ now: NOW, maxCompanies: 2 });
const ana = kur(ctx);
const s = await ana.post("ikinci şirket", "/api/companies", { name: OFFICE, select: false });
const sirket = s.company || s;
const k = kur(ctx, `hofCompany=${encodeURIComponent(sirket.id)}`); k.taban = 5000000;
await k.put("bağlantı", URLS.conn, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }); await k.put("onay", URLS.ack, { ack: true });
await basicScenario(apiOf(ctx.api), sirket.id);
const elle = (c, ...labels) => ({ manual: [{ id: c.id, labels }] });
const P = [
  { no: "D01", ad: "Devir Fatura", ne: "fatura 900, vade 20.11.2026", i: ["20.11.2026", "900,00", "900,00"], kur: c => k.fatura(c, 900, "2026-11-01", "2026-11-20") },
  { no: "D02", ad: "Devir Kart ve Fatura", ne: "taksit 600 (05.12) + fatura 500 (30.11)", i: ["30.11.2026", "1.100,00", "1.100,00"], kur: async c => { await k.taksitliFatura(c, 600, "2026-11-05", 1, "2026-12-05"); await k.fatura(c, 500, "2026-11-10", "2026-11-30"); } },
  { no: "D03", ad: "Devir Borçta Kalsın", ne: "kapatılmış kart 2 × 300", i: ["05.11.2026", "600,00", "600,00"], kur: async c => { const f = await k.taksitliFatura(c, 600, "2026-10-05", 2, "2026-11-05"); await k.put("Kartı Kapat", `/api/workspace/plans/${f.planId || f.plan?.id}`, { status: "closed", closeRemaining: 600 }); } },
  { no: "D04", ad: "Devir Şüpheli", ne: "900'ün 300'ü şüpheli: elle 600 / 05.12, bakiye 900", ek: SUPHELI, i: ["05.12.2026", "600,00", "900,00"], kur: async c => { await k.taksitliFatura(c, 300, "2026-10-05", 1, "2026-11-05"); await k.taksitliFatura(c, 600, "2026-10-06", 1, "2026-12-05"); await k.supheli(c, 300, "2026-12-20"); } },
  { no: "D05", ad: "Devir Söz Yarın", ne: "söz 06.01.2027 sürüyor: elle 700", ek: SOZ, i: ["21.11.2026", "700,00", "700,00"], kur: async c => { await k.taksitliFatura(c, 660, "2026-10-21", 1, "2026-11-21"); await k.borc(c, 40, "2026-11-01", "2026-11-25", "2027-01-06"); } },
  { no: "D06", ad: "Devir Söz Dün", ne: "söz 04.01.2027 geçti: gider 710", i: ["22.11.2026", "710,00", "710,00"], kur: c => k.borc(c, 710, "2026-11-01", "2026-11-22", "2027-01-04") },
  { no: "D07", ad: "Devir Vadesi Ocakta", ne: "vade 04.01.2027 devirden sonra geçti: 800", i: ["04.01.2027", "800,00", "800,00"], kur: c => k.fatura(c, 800, "2026-12-01", "2027-01-04") },
];
let hata = null; let on = null; let izOnce = null; let iz = null; let elleMetin = null; let almis = null;
try {
  for (const x of P) { x.c = await k.cari(x.ad); await x.kur(x.c); }
  // Elle izli iş devirden önce gitti (başka kişi): iz yeni yılda işle birlikte kalır.
  const z = await k.cari("Devir İzli"); await k.taksitliFatura(z, 460, "2026-10-21", 1, "2026-11-21"); await k.borc(z, 40, "2026-11-01", "2026-11-25", "2027-01-20");
  const id = await k.baslatOk(z, elle(z, SOZ)); await ctx.drain(); izOnce = (await k.is(id, z)).manual;
  const a = await k.cari("Devir Almış"); await k.taksitliFatura(a, 300, "2026-11-05", 1, "2026-12-05"); await k.baslatOk(a); await ctx.drain();
  const { job } = await takas(apiOf(ctx.api), { company: sirket.id });
  k.kosul(job.state === "done", `devir bitmedi: ${job.state} ${JSON.stringify(job.nedenler || []).slice(0, 300)}`);
  iz = (await k.is(id, z)).manual;
  almis = [durum(await k.onizle(a), a), k.giden(a).length];
  on = await k.onizle(P.map(x => x.c));
  elleMetin = await k.post("kişi listesi", "/api/workspace/whatsapp/targets", { ids: P.map(x => x.c.id), kind: "statement", preset: "all" });
  if (process.env.TANI) for (const x of P) { const t = (await k.kart(x.c)).totals; console.log(`TANI ${x.no} ${t.overdueDebt} ${t.overdueSince} adet ${t.overdueDebtCount} bakiye ${t.balance} | elle ${x.i.join(" ")}`); }
  await k.baslatOk(P.map(x => x.c), { manual: P.filter(x => x.ek).map(x => ({ id: x.c.id, labels: [x.ek] })) });
  await ctx.drain();
} catch (error) { hata = error; }
for (const x of P) await hucre(x.no, `${x.ad} — ${x.ne}`, async () => { if (hata) throw hata; const p = kisi(on, x.c); return { b: { kutusuz: x.ek || "gider", etiket: x.ek ? [x.ek] : [], ileti: [ileti(x.ad, x.i[0], x.i[1], borclu(x.i[2]))] }, g: { kutusuz: durum(on, x.c), etiket: p.labels || [], ileti: k.giden(x.c) } }; });
await hucre("D08", "Elle izi devredilen yeni yılda işle birlikte kalır (3.5)", async () => { if (hata) throw hata; return { b: [[SOZ], [SOZ]], g: [izOnce, iz] }; });
await hucre("D09", "Elle metin devirli dosyada: 'Vadesi geçen' kalem sayısı ve tutar devirsizle aynı", async () => { if (hata) throw hata; const n = [1, 2, 2, 1, 2, 1, 1]; const t = [900, 1100, 600, 600, 700, 710, 800]; return { b: P.map((x, i) => [x.no, n[i], t[i]]), g: P.map(x => { const h = elleMetin.recipients.find(r => r.id === x.c.id); return [x.no, h.overdue.count, h.overdue.amount]; }) }; });
await hucre("D10", "DEĞİŞMEZ: devirden önce bugün almış kişi devirden sonra 'Daha Önce Gönderildi'", async () => { if (hata) throw hata; return { b: ["Daha Önce Gönderildi", 1], g: almis }; });
await ctx.close();
bitir(BUGUN_TUTMAZ);
