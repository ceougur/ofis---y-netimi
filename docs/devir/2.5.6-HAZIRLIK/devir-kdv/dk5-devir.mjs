// Kullanım: node devir.mjs <ağaç> [surum]
import path from "node:path"; import { DatabaseSync } from "node:sqlite"; import { pathToFileURL } from "node:url";
const T = process.argv[2]; const SURUM = process.argv[3] || ""; const YEN = process.argv[4] === "yenile";
const im = f => import(pathToFileURL(path.join(T, f)).href);
const { previewOf } = await im("test/fixtures/devir-d4b1-ortak.mjs"); const { at, waitJob } = await im("test/fixtures/devir-d4b2-ortak.mjs");
const { liveOf } = await im("test/fixtures/devir-d4c1-ortak.mjs"); const { degersiz } = await im("test/fixtures/degersiz-kdv-255-ortak.mjs");
const { bitir, yenileBaslat } = await im("test/fixtures/d4c2-yenile-ortak.mjs");
const { dosyaAc, islemler, klasor } = await im("test/fixtures/fatura-255-ortak.mjs"); const { removeTestDir } = await im("test/helpers.mjs");
const yer = klasor(); let E = await dosyaAc("2026-11-01", { ...(SURUM ? { surum: SURUM } : {}), yer });
E.tik(); const company = (await E.ok("şirket", E.api.post("/api/companies", { name: "DK5", select: false }))).company.id;
const canli = X => liveOf({ server: { app: X.srv.app }, api: X.api }, company);
const dosyasi = X => { const p = degersiz(islemler(X.srv.app, X.api, { adres: u => at(u, company) })); p.satirlar = (sql, ...a) => { const db = new DatabaseSync(canli(X), { readOnly: true }); try { return db.prepare(sql).all(...a); } finally { db.close(); } }; return p; };
let p = dosyasi(E);
async function devret(cutoff) {
  const pr = await previewOf(E.api, { company, cutoff }); if (pr.state !== "done") throw new Error(JSON.stringify(pr.error));
  const s = await E.api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: pr.id });
  if (s.status !== 200) throw new Error(`devir ${s.status} ${JSON.stringify(pr.result?.onDenetim?.durdurur || s.data).slice(0, 1500)}`);
  const j = await waitJob(E.api, s.data.id); if (j.state !== "done") throw new Error(JSON.stringify(j.nedenler || j.error).slice(0, 1500));
}
const G = "2026-11-10", S = "2026-12-01", Y = "2026-12-10"; const o = {}; const kutu = SURUM ? {} : { vatShare: true };
const F = (C, brut, kdv, vade, gun = G) => p.fatura(C, gun, { net: Math.round(brut / (1 + kdv / 100) * 100) / 100, kdv, vade });
const kur = async (ad, borc, kayit) => { p.gun(G); const C = await p.cari(ad); const x = { C, did: [] }; o[ad] = x; x.r = await borc(C, x); p.gun(S); for (const t of kayit) x.did.push(await p.supheliAl(C, t, S)); return x; };
const ode = (C, t, f) => p.kayit(C, "in", t, G, f ? { invoiceId: f } : {});
const AB = async C => { await F(C, 6000, 20, "2026-11-15"); await F(C, 5500, 10, "2026-11-20"); };
const AA = async C => { await F(C, 6000, 20, "2026-11-15"); await F(C, 6000, 20, "2026-11-20"); };
await kur("T1 iki kayıt karışık", AB, [6000, 5500]);
await kur("T2 iki kayıt aynı oran", AA, [6000, 6000]);
await kur("T3 tek kayıt karışık", AB, [11500]);
await kur("C1 ödenmiş %10 fatura + iki %20", async C => { const f = await F(C, 1100, 10, "2026-11-12"); await ode(C, 1100, f); await AA(C); }, [6000, 6000]);
await kur("C3 ilk kayıt tamamen yazılmış", AB, [6000, 5500]);
await kur("C2 çıkarılıp yeniden alınmış tek alacak", AB, [11500]);
await kur("C5 ödenmiş Borç Yaz + iki %20", async C => { await p.kayit(C, "debt", 500, G, { dueDate: G }); await ode(C, 500); await AA(C); }, [6000, 6000]);
await kur("C13 taksitli %20 + açık %20", async C => { await p.taksitliFatura(C, G, "2026-11-15"); await F(C, 6000, 20, "2027-03-20"); }, [6000, 6000]);
await kur("C17 küçük kuruşlu %20 + iki %20", async C => { const f = await p.fatura(C, G, { net: 150.02, kdv: 20, vade: "2026-11-12" }); await ode(C, 180.02, f); await AA(C); }, [6000, 6000]);
await kur("C9 kayıttan sonra doğan erken vadeli", C => F(C, 5500, 10, "2026-12-31"), [5500]);
await kur("C10 araya tahsilat", AB, [11500]);
await kur("C11 iade devirden önce tek", async (C, x) => { x.f = await F(C, 6000, 20, "2026-11-15"); await F(C, 5500, 10, "2026-11-20"); }, [11500]);
await kur("J1 Ocak'ta devirden önce yazılmış", AB, [6000, 5500]);
await kur("R1 çıkar, yeni yılda yeniden al", AB, [6000, 5500]);
await kur("Z1 2027 yazımı, iki devir, aynı oran", AA, [6000, 6000]);
await kur("Z2 tek kayıt üç yıl", AB, [11500]);
await kur("Z3 2026'da kapanmış iki kayıt", AB, [6000, 5500]);
await kur("Z4 iki kayıt, 2026 yazımı, iki devir, aynı oran", AA, [6000, 6000]);
p.gun("2026-12-05"); await F(o["C9 kayıttan sonra doğan erken vadeli"].C, 6000, 20, "2026-12-08", "2026-12-05");
{ const x = o["C2 çıkarılıp yeniden alınmış tek alacak"]; await p.yaz("çıkar", `accounts/${x.C}/doubtful/${x.did[0]}/release`, { date: "2026-12-05" }); x.did[0] = await p.supheliAl(x.C, 11500, "2026-12-05"); }
{ const x = o["C11 iade devirden önce tek"]; const l = (await p.oku(`invoices/${x.f}`)).lines[0]; await p.yaz("iade", "invoices", { kind: "sale_return", accountId: x.C, originalId: x.f, issueDate: "2026-12-05", lines: [{ originLineId: l.id, qty: 0.4, name: l.name, unitPrice: l.unitPrice, vatRate: 20 }], payment: { rest: "open" }, force: true }); }
p.gun(Y);
const W = (ad, i, t, g, k = {}) => p.degersiz(o[ad].C, o[ad].did[i], t, g, k);
for (const [ad, i, t, k] of [["T1 iki kayıt karışık", 1, 5500], ["T2 iki kayıt aynı oran", 1, 6000], ["T3 tek kayıt karışık", 0, 6000, kutu], ["C1 ödenmiş %10 fatura + iki %20", 1, 6000], ["C3 ilk kayıt tamamen yazılmış", 0, 6000, kutu], ["C2 çıkarılıp yeniden alınmış tek alacak", 0, 6000, kutu], ["C5 ödenmiş Borç Yaz + iki %20", 1, 6000], ["C13 taksitli %20 + açık %20", 1, 6000], ["C17 küçük kuruşlu %20 + iki %20", 1, 6000], ["C9 kayıttan sonra doğan erken vadeli", 0, 3000, kutu], ["C10 araya tahsilat", 0, 5500, kutu], ["C11 iade devirden önce tek", 0, 3600, kutu], ["R1 çıkar, yeni yılda yeniden al", 1, 5500], ["Z2 tek kayıt üç yıl", 0, 3000, kutu], ["Z3 2026'da kapanmış iki kayıt", 0, 6000], ["Z3 2026'da kapanmış iki kayıt", 1, 5500], ["Z4 iki kayıt, 2026 yazımı, iki devir, aynı oran", 1, 6000]]) {
  try { await W(ad, i, t, Y, k); } catch (e) { console.log("KURULUM", ad, String(e.message).slice(0, 300)); } }
await p.kayit(o["C10 araya tahsilat"].C, "in", 3000, "2026-12-10");
p.gun("2027-01-02"); await p.mahsup("2026-11"); await p.mahsup("2026-12");
p.gun("2027-01-04"); await W("J1 Ocak'ta devirden önce yazılmış", 1, 5500, "2027-01-04");
p.gun("2027-01-05"); await devret("2026-12-31");
if (SURUM) { await E.close(); E = await dosyaAc("2027-01-06", { yer }); }
p = dosyasi(E);
if (YEN) { p.gun("2027-01-10"); const j = await yenileBaslat(E.api, company); const b = await bitir(E.api, j); console.log("Devri Yenile:", b.state, JSON.stringify(b.nedenler || "").slice(0, 500)); p = dosyasi(E); }
const sor = async (ad, i, t, g, bek) => { try { const q = await p.form(o[ad].C, o[ad].did[i], g, String(t)); console.log(`${(q.vatShareMinor === bek ? "DOĞRU " : "FARKLI")} | ${ad} | ${t} → pay ${q.vatShareMinor / 100} (elle ${bek / 100}) | sınır ${q.limitMinor / 100} | ${q.vatShareWhy}${q.vatShareNote ? ` | not: ${q.vatShareNote}` : ""}`); } catch (e) { console.log("HATA", ad, String(e.message).slice(0, 300)); } };
p.gun("2027-02-20"); const N = "2027-02-20";
for (const [ad, i, t, b] of [["T1 iki kayıt karışık", 0, 6000, 100000], ["T2 iki kayıt aynı oran", 0, 6000, 100000], ["T3 tek kayıt karışık", 0, 5500, 50000], ["C1 ödenmiş %10 fatura + iki %20", 0, 6000, 100000], ["C3 ilk kayıt tamamen yazılmış", 1, 5500, 50000], ["C2 çıkarılıp yeniden alınmış tek alacak", 0, 5500, 50000], ["C5 ödenmiş Borç Yaz + iki %20", 0, 6000, 100000], ["C13 taksitli %20 + açık %20", 0, 6000, 100000], ["C17 küçük kuruşlu %20 + iki %20", 0, 6000, 100000], ["C9 kayıttan sonra doğan erken vadeli", 0, 2500, 22727], ["C10 araya tahsilat", 0, 3000, 27273], ["C11 iade devirden önce tek", 0, 5500, 50000], ["J1 Ocak'ta devirden önce yazılmış", 0, 6000, 100000]]) await sor(ad, i, t, N, b);
{ const ad = "R1 çıkar, yeni yılda yeniden al", x = o[ad]; await p.yaz("çıkar", `accounts/${x.C}/doubtful/${x.did[0]}/release`, { date: N }); x.did[0] = await p.supheliAl(x.C, 6000, N); await sor(ad, 0, 6000, N, 100000); }
await p.mutabakat("ilk devir");
if (!YEN) {
  await W("Z1 2027 yazımı, iki devir, aynı oran", 1, 6000, N); await W("Z2 tek kayıt üç yıl", 0, 3000, N, { vatShare: true });
  { const x = o["Z3 2026'da kapanmış iki kayıt"]; await F(x.C, 6000, 20, "2027-02-25", N); p.gun("2027-03-01"); x.did.push(await p.supheliAl(x.C, 6000, "2027-03-01")); }
  p.gun("2028-01-05"); await p.mahsup("2027-02"); await devret("2027-12-31"); p.gun("2028-02-21"); const M = "2028-02-21";
  await sor("Z1 2027 yazımı, iki devir, aynı oran", 0, 6000, M, 100000); await sor("Z2 tek kayıt üç yıl", 0, 5500, M, 50000); await sor("Z3 2026'da kapanmış iki kayıt", 2, 6000, M, 100000); await sor("Z4 iki kayıt, 2026 yazımı, iki devir, aynı oran", 0, 6000, M, 100000); await sor("T2 iki kayıt aynı oran", 0, 6000, M, 100000); await sor("T3 tek kayıt karışık", 0, 5500, M, 50000);
  await p.mutabakat("ikinci devir");
}
await E.close(); removeTestDir(yer.root); console.log("BİTTİ");
