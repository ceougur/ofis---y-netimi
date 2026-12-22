// 2.5.4 D1b hazırlığı (kod YOK; yalnız ölçüm): devirden önce yazılmış yeni yıl iadesi / mahsubu — devirsiz ↔ devirsiz+kilit ↔ devirli. d1-tasarim.md B1–B7 + çürütme (şüpheli) + alış yönü.
// Kullanım: FARK_AGAC=<kod kopyası> KIP=devirsiz|kilitli|devirli TZ=… TMPDIR=… node hucre.mjs <çıktı.json>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const A = process.env.FARK_AGAC, KIP = process.env.KIP, yukle = f => import(pathToFileURL(path.join(A, f)).href);
const { startTestServer, loginAdmin } = await yukle("test/helpers.mjs"); const { apiOf } = await yukle("test/banka-210-ortak.mjs"); const { takas } = await yukle("test/fixtures/devir-d4b2-ortak.mjs");
const W = p => `/api/workspace/${p}`, bos = { cash: [], cheques: [], endorse: [] };
let gun = "2026-01-01", t0 = Date.now(); const setGun = g => { gun = g; t0 = Date.now(); };
const s = await startTestServer({ now: () => new Date(Date.parse(`${gun}T10:00:00+03:00`) + (Date.now() - t0)) }), sonuc = {};
try {
  const api = apiOf(await loginAdmin(s)); let co = "";
  const at = u => (co ? `${u}${u.includes("?") ? "&" : "?"}hofCompany=${co}` : u);
  const ok = async (ad, m, u, b) => { const r = await api[m](at(u), b); if (r.status !== 200) throw new Error(`${ad}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)} ${r.error || ""}`); return r.data; };
  co = (await ok("şirket", "post", "/api/companies", { name: "D1b Şirketi" })).company.id;
  const satir = q => [{ name: "Mal", qty: q, unitPrice: 300, discountRate: 0, vatRate: 0 }];
  const cari = async (h, type = "customer") => (await ok("cari", "post", W("accounts"), { name: `Cari ${h}`, type })).id;
  const belge = async (h, C, kind, g, q, payment, ek = {}) => { const f = await ok(`${h} ${kind}`, "post", W("invoices"), { kind, accountId: C, issueDate: g, ...(kind === "purchase" ? { number: `ALIS-${h}` } : {}), lines: satir(q), payment: { ...bos, ...payment }, ...ek }); const o = await ok("oku", "get", W(`invoices/${f.id}`)); return { id: f.id, line: o.lines[0].id, p: o.planId || o.plan?.id }; };
  const taksit = (n, cash = []) => ({ cash, rest: "installments", installments: { count: n, firstDue: "2027-02-01", everyMonths: 1 } }), acik = { rest: "open" };
  const kayit = (h, C, b) => ok(`${h} ${b.kind}`, "post", W(`accounts/${C}/entries`), { note: h, similarOk: true, method: "cash", ...b, amount: String(b.amount) });
  const iade = (h, L, g, q, kind = "sale_return") => ok(`${h} iade`, "post", W("invoices"), { kind, accountId: L.C, originalId: L.f.id, issueDate: g, lines: [{ originLineId: L.f.line, ...satir(q)[0] }], payment: { ...bos, rest: "open" } });
  // Adım: gün → [hücre, işlev]; ortak: 01.12 belge · 10.12 bağsız ödeme · 11.12 elle borç D
  const H = {}, adim = []; const de = (g, f) => adim.push([g, f]);
  const temel = (h, { f = taksit(3), adet = 3, oede = 300, D = 1000, vade, karttan } = {}) => { H[h] = {}; de("2026-12-01", async () => { const C = await cari(h); H[h] = { C, f: await belge(h, C, "sale", "2026-12-01", adet, f) }; });
    if (oede) de("2026-12-10", async () => karttan ? ok(`${h} karttan`, "post", W(`plans/${H[h].f.p}/entries`), { kind: "in", amount: String(oede), method: "cash", date: "2026-12-10", note: h, similarOk: true }) : kayit(h, H[h].C, { kind: "in", amount: oede, date: "2026-12-10" }));
    if (D) de("2026-12-11", () => kayit(h, H[h].C, { kind: "debt", amount: D, date: "2026-12-11", ...(vade ? { dueDate: vade } : {}) })); };
  const iadeGun = (h, g, q) => de(g, () => iade(h, H[h], g, q));
  temel("V1"); iadeGun("V1", "2027-01-03", 2);
  temel("V2"); iadeGun("V2", "2027-01-03", 1);
  temel("V3", { D: 0 }); iadeGun("V3", "2027-01-03", 2);
  temel("V4", { karttan: true }); iadeGun("V4", "2027-01-03", 2);
  temel("V5", { oede: 0 }); iadeGun("V5", "2027-01-03", 2);
  temel("V6", { vade: "2027-06-01" }); iadeGun("V6", "2027-01-03", 2);
  temel("V7", { oede: 600 }); iadeGun("V7", "2027-01-03", 1);
  temel("V8"); iadeGun("V8", "2026-12-20", 2);
  temel("V9"); iadeGun("V9", "2027-01-10", 2);
  temel("B4", { f: acik }); de("2027-01-04", () => kayit("B4", H.B4.C, { kind: "in", amount: 600, date: "2027-01-04", invoiceId: H.B4.f.id }));   // Kapatılacak Fatura tahsilatı: bugünkü davranış KALIR
  temel("B5", { f: taksit(2, [{ amount: 300, method: "cash" }]), oede: 0 }); iadeGun("B5", "2027-01-03", 3);                                          // peşinli; iade açığı aşar → 300 avans
  temel("B5b", { f: taksit(2, [{ amount: 300, method: "cash" }]), oede: 300 }); iadeGun("B5b", "2027-01-03", 3);
  temel("B6", { f: acik }); de("2026-12-15", async () => { H.B6.a = await belge("B6", H.B6.C, "purchase", "2026-12-15", 1, acik); }); iadeGun("B6", "2027-01-03", 1);  // aynı faturada K sonrası iade + Mahsup Et
  de("2027-01-04", () => ok("B6 mahsup", "post", W(`invoices/${H.B6.f.id}/offsets`), { counterType: "invoice", counterId: H.B6.a.id, amount: "300", date: "2027-01-04" }));
  temel("A1", { f: acik }); iadeGun("A1", "2027-01-03", 2);                                                                                             // taksitsiz fatura + iade (kart yok)
  temel("A2", { f: acik, oede: 600 }); iadeGun("A2", "2027-01-03", 2);
  for (const h of ["S1", "S2"]) { temel(h, h === "S2" ? { f: acik } : {}); de("2026-12-15", () => ok(`${h} şüpheli`, "post", W(`accounts/${H[h].C}/doubtful`), { amount: "500", date: "2026-12-15", reason: "other" })); iadeGun(h, "2027-01-03", 2); }
  H.T1 = {}; de("2026-12-01", async () => { const C = await cari("T1", "supplier"); H.T1 = { C, f: await belge("T1", C, "purchase", "2026-12-01", 3, acik) }; });                              // alış yönü
  de("2026-12-10", () => kayit("T1", H.T1.C, { kind: "out", amount: 300, date: "2026-12-10" })); de("2026-12-11", () => kayit("T1", H.T1.C, { kind: "credit", amount: 1000, date: "2026-12-11" }));
  de("2027-01-03", () => iade("T1", H.T1, "2027-01-03", 2, "purchase_return"));
  H.T2 = {}; de("2026-12-01", async () => { const C = await cari("T2", "supplier"); H.T2 = { C, f: await belge("T2", C, "purchase", "2026-12-01", 3, taksit(3)) }; });                          // alış yönü, taksitli
  de("2026-12-10", () => kayit("T2", H.T2.C, { kind: "out", amount: 300, date: "2026-12-10" })); de("2026-12-11", () => kayit("T2", H.T2.C, { kind: "credit", amount: 1000, date: "2026-12-11" }));
  de("2027-01-03", () => iade("T2", H.T2, "2027-01-03", 2, "purchase_return"));
  const gunler = [...new Set(adim.map(a => a[0]))].sort(), hata = {};
  const kos = async g => { setGun(g); for (const [d, f] of adim) if (d === g) try { await f(); } catch (e) { hata[g] = [...(hata[g] || []), String(e.message).slice(0, 260)]; } };
  for (const g of gunler) if (g < "2027-01-05") await kos(g);
  setGun("2027-01-05");
  if (KIP === "devirli") { const r = await takas(api, { company: co }); if (r.job.state !== "done") throw new Error(`devir ${r.job.state} ${JSON.stringify(r.job.nedenler || r.job.error).slice(0, 900)}`); }
  if (KIP === "kilitli") await ok("kilit", "put", "/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
  for (const g of gunler) if (g >= "2027-01-05") await kos(g);
  for (const g of ["2027-01-10", "2027-02-05", "2027-04-05"]) { setGun(g);
    for (const h of Object.keys(H)) { if (!H[h].C) continue; const c = await ok("cari", "get", W(`accounts/${H[h].C}`)); if (process.env.ANAHTAR && h === "V1") console.log(Object.keys(c).join(" "), "| totals", Object.keys(c.totals).join(" "));
      const yon = h[0] === "T" ? "purchase" : "sale", L = await ok("açık", "get", W(`invoices?tab=all&status=issued&pay=open&side=${yon}&account=${H[h].C}&limit=200`));
      if (process.env.ANAHTAR && ["A1", "V1"].includes(h)) console.log(h, g, Object.keys(L).join(" "), JSON.stringify(L.invoices?.[0] || {}).slice(0, 900), "DEVİR", JSON.stringify(L.devirItems || L.devir || null)?.slice(0, 500));
      const k = (c.plans || [])[0], p = k ? await ok("kart", "get", W(`plans/${k.id}`)) : null, t = c.totals;
      (sonuc[h] ??= {})[g.slice(5)] = `bak ${t.balance} gec ${t.overdueDebt ?? ""}/${t.overdueCredit ?? t.overduePayable ?? ""} vade ${t.overdue} açık [${[...(L.invoices || []).map(i => i.openAmount ?? i.remaining ?? i.open ?? i.balance ?? "?"), ...(L.devirItems || []).map(i => `d${i.remaining ?? i.open ?? "?"}`)].join(",")}]${p ? ` kart ${p.totals.total}/${p.totals.paid}/${p.totals.returned ?? 0}/${p.totals.remaining}` : ""}`; } }
  const d = await api.get(at(W("ledger/integrity"))); { const M = d.data?.checks || []; sonuc._mutabakat = `${d.status} ok=${d.data?.ok} denetim ${M.length} kırmızı ${JSON.stringify(M.filter(c => c.ok === false).map(c => c.key || c.id || c.title)).slice(0, 200)}${M.length ? "" : ` ${Object.keys(d.data || {}).join(" ")}`}`; } if (Object.keys(hata).length) sonuc._hata = hata;
} catch (e) { sonuc._dur = String(e.message).slice(0, 900); } finally { await s.close(); }
fs.writeFileSync(process.argv[2], JSON.stringify(sonuc, null, 1)); console.log(KIP, "bitti", Object.keys(sonuc).length, sonuc._dur || "", JSON.stringify(sonuc._hata || {}));
