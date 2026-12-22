// D1b denemesinin ikinci hücre takımı (yalnız ölçüm; KOK = kod kökü, KIP = devirsiz | kilitli | devirli): devirden önce yazılmış Ocak iadesinin zor hâlleri. Çıktı: argv[2] JSON.
import fs from "node:fs"; import { ac, say } from "../ortak.mjs";
const KIP = process.env.KIP, T3 = { rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } }, S = {}, hata = {};
const d = await ac("2026-01-02"); await d.sirket("Deneme"); const O = {}, adim = []; const de = (g, h, f) => adim.push([g, h, f]);
const kur = (h, { oede = 300, D = 1000, bagli = false } = {}) => { O[h] = {}; de("2026-12-01", h, async o => { o.C = await d.cari(`Cari ${h}`); o.f = await d.fatura(o.C, "2026-12-01", 3, 300, T3); });
  if (oede) de("2026-12-10", h, o => d.kayit(o.C, "in", oede, "2026-12-10", bagli ? { invoiceId: o.f.id } : {})); if (D) de("2026-12-11", h, o => d.kayit(o.C, "debt", D, "2026-12-11")); };
const iade = (h, g, q, k = "r") => de(g, h, async o => { o[k] = await d.iade(o.f, g, q); });
kur("W1"); iade("W1", "2027-01-03", 1); iade("W1", "2027-01-04", 1, "r2");
kur("W2"); iade("W2", "2026-12-20", 1); iade("W2", "2027-01-03", 1, "r2");
kur("W3"); iade("W3", "2027-01-03", 2); de("2027-01-07", "W3", o => d.ok("iade iptal", "post", `invoices/${o.r.id}/cancel`, { reason: "Deneme", force: true, cashForce: true }));
kur("W4", { bagli: true }); iade("W4", "2027-01-03", 2);
kur("W5"); iade("W5", "2027-01-03", 2); de("2027-01-04", "W5", o => d.kayit(o.C, "in", 100, "2027-01-04"));
kur("W6"); iade("W6", "2027-01-03", 3);
kur("W8"); iade("W8", "2027-01-03", 2); iade("W8", "2027-01-10", 1, "r2");
kur("W9"); de("2026-12-05", "W9", async o => { o.f1 = o.f; o.f = await d.fatura(o.C, "2026-12-05", 3, 300, T3); }); iade("W9", "2027-01-03", 2);
kur("W11"); iade("W11", "2027-01-03", 1); de("2027-01-04", "W11", async o => { const k = (await d.cariOku(o.C)).plans[0].id, r = await d.karttan(k, 100, "2027-01-04"); if (r.status > 299) throw new Error(`karttan ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`); });
kur("W12"); de("2027-01-02", "W12", o => d.kayit(o.C, "in", 200, "2027-01-02", { invoiceId: o.f.id })); iade("W12", "2027-01-03", 1);
kur("W13", { oede: 0 }); de("2026-12-15", "W13", o => d.kayit(o.C, "in", 1200, "2026-12-15")); iade("W13", "2027-01-03", 2);
kur("W14"); iade("W14", "2027-01-03", 2); de("2027-01-08", "W14", o => d.kayit(o.C, "in", 400, "2027-01-08"));
kur("W15"); iade("W15", "2027-01-03", 1); de("2027-01-08", "W15", async o => { const k = (await d.cariOku(o.C)).plans[0].id, r = await d.karttan(k, 150, "2027-01-08"); if (r.status > 299) throw new Error(`karttan ${r.status} ${JSON.stringify(r.data).slice(0, 160)}`); });
kur("W16", { D: 0 }); de("2026-12-11", "W16", async o => { o.g = await d.fatura(o.C, "2026-12-11", 4, 250, { vade: "2027-01-20" }); }); iade("W16", "2027-01-03", 2);
kur("W17", { D: 0, oede: 0 }); de("2026-12-11", "W17", async o => { o.g = await d.fatura(o.C, "2026-12-11", 4, 250, { vade: "2027-01-20" }); }); de("2026-12-15", "W17", o => d.kayit(o.C, "in", 900, "2026-12-15")); iade("W17", "2027-01-03", 1);
const kos = async g => { d.gun(g); for (const [x, h, f] of adim) if (x === g) try { await f(O[h]); } catch (e) { (hata[h] ??= []).push(`${g} ${String(e.message).slice(0, 220)}`); } };
const gunler = [...new Set(adim.map(a => a[0]))].sort();
try {
  // KILIT_ONCE=1: Dönem Kilidi 31.12.2026, Ocak iadelerinden ÖNCE (02.01) konur → iadeler kilit VARKEN yazılmış olur (iki kipte de).
  for (const g of gunler) { if (process.env.KILIT_ONCE && g >= "2027-01-02" && !S._kilit) { d.gun("2027-01-02"); await d.kilit("2026-12-31"); S._kilit = "02.01"; } if (g < "2027-01-05") await kos(g); }
  if (process.env.KILIT_KALK) await d.kilit(""); // iadeler kilit VARKEN yazıldı, kilit devirden önce kaldırıldı
  d.gun("2027-01-05"); if (KIP === "devirli") await d.devir(); if (KIP === "kilitli") await d.kilit("2026-12-31");
  for (const g of gunler) if (g >= "2027-01-05") await kos(g);
  for (const g of ["2027-01-12", "2027-02-05", "2027-05-05"]) { d.gun(g); for (const h in O) { const c = await d.cariOku(O[h].C), t = c.totals, K = []; for (const p of c.plans || []) { const x = await d.kartOku(p.id); K.push(`${x.totals.total}/${x.totals.paid}/${x.totals.returned ?? 0}/${x.totals.remaining}{${x.items.map(i => `${i.dueDate.slice(5)}:${say(i.remaining)}`).join(" ")}}`); }
    const af = (await d.acikFaturalar(O[h].C)).satir.map(r => `${r.gun === undefined ? "" : ""}${r.kalan}`).join("+"), se = (await d.secici(O[h].C)).map(r => r.kalan).join("+");
    (S[h] ??= {})[g.slice(5)] = `bak ${t.balance} gec ${t.overdueDebt} vade ${t.overdue} | kart ${K.join(" , ") || "yok"} | açık ${af || "-"} | seçici ${se || "-"}`; } }
  S._mut = await d.mutabakat();
} catch (e) { S._dur = String(e.message).slice(0, 700); } finally { await d.kapat(); }
if (Object.keys(hata).length) S._hata = hata; fs.writeFileSync(process.argv[2], JSON.stringify(S, null, 1)); console.log(KIP, "bitti", Object.keys(S).length, S._mut || "", S._dur || "", JSON.stringify(hata));
