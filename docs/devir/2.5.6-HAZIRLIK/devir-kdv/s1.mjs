import { dosyaAc, sirket, dosyasi, devret, sil, q3, klasor } from "./ortak.mjs";
const surum = process.env.SURUM || "";
const kutulu = !surum;
const yer = klasor();
const E = await dosyaAc("2026-12-20", { ...(surum ? { surum } : {}), yer });
const S = {
  "S1 tek kayıt; 6000 kutusuz, 5500 kutulu, ilki silinir": async (p, C) => { await iki(p, C); const d = await p.supheliAl(C, 11500, "2026-12-01"); await p.degersiz(C, d, 6000, "2026-12-10"); const ilk = p.satir(d); await p.degersiz(C, d, 5500, "2026-12-10", K); await p.sil2(C, d, ilk); return [d, 6000]; },
  "S2 iki kayıt; ikincisi kutulu yazılır": async (p, C) => { await iki(p, C); const d = await p.supheliAl(C, 6000, "2026-12-01"); const e = await p.supheliAl(C, 5500, "2026-12-01"); await p.degersiz(C, e, 5500, "2026-12-10", K); return [d, 6000]; },
  "S4 iki kayıt; ikincisi KUTUSUZ yazılır": async (p, C) => { await iki(p, C); const d = await p.supheliAl(C, 6000, "2026-12-01"); const e = await p.supheliAl(C, 5500, "2026-12-01"); await p.degersiz(C, e, 5500, "2026-12-10"); return [d, 6000]; },
  "S5 Borç Yaz 3000 kaydı kutusuz yazılır, fatura kaydı yeni yıla": async (p, C) => { await p.kayit(C, "debt", 3000, "2026-11-02", { dueDate: "2026-12-31" }); const d = await p.supheliAl(C, 3000, "2026-11-05"); await p.fatura(C, "2026-11-10", { net: 8400, kdv: 20, vade: "2026-11-20" }); const e = await p.supheliAl(C, 10080, "2026-12-01"); await p.degersiz(C, d, 3000, "2026-12-10"); return [e, 10080]; },
  "S6 fatura kaydı kutulu yazılır, Borç Yaz kaydı yeni yıla": async (p, C) => { await p.kayit(C, "debt", 3000, "2026-11-02", { dueDate: "2026-12-31" }); const d = await p.supheliAl(C, 3000, "2026-11-05"); await p.fatura(C, "2026-11-10", { net: 8400, kdv: 20, vade: "2026-11-20" }); const e = await p.supheliAl(C, 10080, "2026-12-01"); await p.degersiz(C, e, 10080, "2026-12-10", K); return [d, 3000]; },
  "S7 sıradan: ilki kutulu yazılır": async (p, C) => { await iki(p, C); const d = await p.supheliAl(C, 11500, "2026-12-01"); await p.degersiz(C, d, 6000, "2026-12-10", K); return [d, 5500]; },
};
const K = kutulu ? { vatShare: true } : {};
async function iki(p, C) { await p.fatura(C, "2026-11-10", { net: 5000, kdv: 20, vade: "2026-11-15" }); await p.fatura(C, "2026-11-10", { net: 5000, kdv: 10, vade: "2026-11-20" }); }
const out = {};
const cs = [await sirket(E, "Devirli"), "sirket-001"];
const kayit = {};
for (const [i, c] of cs.entries()) { const p = dosyasi(E, c); kayit[i] = {}; for (const [ad, f] of Object.entries(S)) { const C = await p.cari(ad.slice(0, 2)); kayit[i][ad] = [C, ...await f(p, C)]; } }
E.gun("2027-01-02"); for (const c of cs) { const p = dosyasi(E, c); await p.mahsup("2026-11"); if (kutulu) await p.mahsup("2026-12"); }
E.gun("2027-01-05"); await devret(E, cs[0], "2026-12-31");
let D = E; if (surum) { await E.close(); D = await dosyaAc("2027-01-05", { yer }); }
for (const [i, c] of cs.entries()) { const p = dosyasi(D, c); D.gun("2027-02-20");
  for (const ad of Object.keys(S)) { const [C, did, t] = kayit[i][ad]; const q = await p.form(C, did, "2027-02-20", String(t)); console.log(i ? "  DEVIRSIZ" : `${ad}\n  DEVIRLI `, ad.slice(0, 2), q3(q)); }
  await p.mutabakat("son"); }
await D.close(); sil(D);
