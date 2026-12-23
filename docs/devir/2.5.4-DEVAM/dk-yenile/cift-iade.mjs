// Yeni yılda arşivdeki faturaya iade + oturumda aynı faturaya iade: toplam iade faturayı aşar mı? (devirsiz dosya ikinciyi reddeder mi)
import { ac, devret, kapat, vadeli, oturumAc, vazgec, hal, fark, canli, icTutarlilik, Y, K } from "./ortak.mjs";
const yaz = (...a) => console.log(...a);
const F = async (p, ad) => { const h = { ad }; h.C = await p.cari(ad); h.f = await p.fatura(h.C, "2026-12-01", 10, vadeli(2, "2027-01-15"), { fiyat: 100 }); h.plan = await p.kartOf(h.C); return h; };
const G = async (p, ad) => { const h = { ad }; h.C = await p.cari(ad); h.f = await p.fatura(h.C, "2026-12-01", 10, { cash: [], rest: "open" }, { fiyat: 100, vade: "2026-12-01" }); return h; };
const B = async (p, ad) => { const h = await G(p, ad); h.plan = await p.borcKarti(h.C, "2026-12-02", 1000, 2, "2027-01-15"); return h; };
const oz = async (s, h) => { const x = await hal(s, [h]); return `cari ${x.cari[h.ad].split("|")[3]} · kart ${x.kart[h.ad].join(" / ").split("|").slice(-2).join(" ") || "yok"} · açık ${x.acik.join(",") || "-"} · mizan ${x.mizan.filter(m => /^(120|340|600|610|391|100)/.test(m)).join(" ")}`; };
for (const [tur, kur, ode] of [["taksitli", F, 0], ["taksitli+ödenmiş", F, 1000], ["açık", G, 0], ["açık+ödenmiş", G, 1000], ["borç kartı", B, 0]]) for (const [y, a] of [[6, 8], [3, 3], [4, 6], [5, 6]]) {
  if (process.argv[2] && !tur.startsWith(process.argv[2])) continue;
  const s = await ac(); const h = await kur(s.p, "Çift"); if (ode) await s.p.tahsilat(h.C, ode, "2026-12-20", {}); await devret(s);
  const ars = { ...h.f, arsiv: `arsiv:2026:${h.f.id}` };
  let son = "";
  try { await s.p.iade(h.C, ars, "2027-01-04", y); } catch (e) { son = "yeni yıl iadesi RET " + e.message.slice(0, 160); }
  const once = await oz(s, h);
  const { job, o } = await oturumAc(s); let d;
  try { await o.iade(h.C, h.f, K, a); d = await Y.bitir(s.api, job); son += `Bitir ${d.state} ${(d.nedenler || []).map(n => n.kod + ": " + n.neOldu).join(" || ").slice(0, 330)}`; if (d.state === "oturum") await vazgec(s, job); } catch (e) { son += "oturum iadesi RET " + e.message.slice(0, 200); await vazgec(s, job); }
  let mut = "yeşil"; try { await s.p.mutabakat("m"); } catch (e) { mut = "KIRMIZI " + e.message.slice(0, 200); }
  yaz(`== ${tur}: yeni yıl iade ${y} + oturum iade ${a} (fatura 10)\n   önce : ${once}\n   ${son}\n   sonra: ${await oz(s, h)} · Mutabakat ${mut} ${icTutarlilik(canli(s)).join(";")}`);
  // devirsiz dosya: aynı iki iade aynı sırayla
  const z = await ac(); const g = await kur(z.p, "Çift"); if (ode) await z.p.tahsilat(g.C, ode, "2026-12-20", {});
  let r = ""; try { await z.p.iade(g.C, g.f, "2027-01-04", y); r += "Ocak iadesi 200; "; await z.p.iade(g.C, g.f, K, a); r += "Aralık iadesi 200"; } catch (e) { r += "RET " + e.message.slice(0, 260); }
  yaz(`   devirsiz: ${r} → ${await oz(z, g)}`);
  // ikiz: Aralık iadesi devirden önce, sonra yeni yılda iade
  const q = await ac(); const e = await kur(q.p, "Çift"); if (ode) await q.p.tahsilat(e.C, ode, "2026-12-20", {}); await q.p.iade(e.C, e.f, K, a); await devret(q);
  let r2 = ""; try { await q.p.iade(e.C, { ...e.f, arsiv: `arsiv:2026:${e.f.id}` }, "2027-01-04", y); r2 = "200"; } catch (x) { r2 = "RET " + x.message.slice(0, 220); }
  yaz(`   ikiz (Aralık iadesi devirden önce): Ocak iadesi ${r2} → ${await oz(q, e)}`);
  await kapat();
}
