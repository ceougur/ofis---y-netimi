// dk-d1b bulgularının ana oturumda yeniden üretimi: KOK=<ağaç> node m1.mjs — M1/M2 (iade artanı Açık Faturalar'da), N1–N6 (alış faturası + kart). Çıktı: devirsiz ↔ devirli.
const K = process.env.KOK; const T = p => import(`${K}/test/${p}`);
const { boot } = await T("banka-210-ortak.mjs"); const { takas } = await T("fixtures/devir-d4b2-ortak.mjs"); const { liveOf } = await T("fixtures/devir-d4c1-ortak.mjs"); const { read } = await T("fixtures/d4c2-yenile-ortak.mjs");
const { acik, islemler, saat, taksit } = await import(`${process.env.FIX || `${K}/test/fixtures`}/para-254-ortak.mjs`);
const f = (odeme = taksit(3), vade = "") => ["2026-12-01", async (p, o) => { o.f = await p.fatura(o.C, "2026-12-01", 3, odeme, vade ? { vade } : {}); }];
const od = (t, g) => [g, (p, o) => p.kayit(o.C, "in", t, g)], kt = (t, g) => [g, (p, o) => p.karttan(o.C, t, g)], ia = (q, g = "2027-01-03") => [g, (p, o) => p.iade(o.C, o.f, g, q)], D = ["2026-12-11", (p, o) => p.kayit(o.C, "debt", 1000, "2026-12-11")];
const al = ["2026-12-10", async (p, o) => { o.a = await p.fatura(o.C, "2026-12-10", 1, acik, { fiyat: 200, kind: "purchase" }); }];
const H = { M1: [f(), od(600, "2026-12-23"), kt(600, "2026-12-26"), ia(2)], M2: [f(taksit(3, [{ amount: 300, method: "cash" }])), ia(1, "2026-12-18"), od(1200, "2026-12-28"), ia(2, "2027-01-02")], M3: [f(), od(900, "2026-12-28"), ia(2)], M5: [f(acik), od(900, "2026-12-28"), ia(2)],
  M10: [f(), od(400, "2026-12-23"), kt(300, "2026-12-26"), ia(1)], N1: [f(), al, D, ia(2)], N2: [f(), al, D, kt(100, "2026-12-21"), ia(2)], N3: [f(), al, kt(100, "2026-12-21"), ia(2)], N4: [f(), al, D, kt(100, "2026-12-21")], N6: [f(), al, kt(100, "2026-12-21")], V1: [f(), od(300, "2026-12-10"), D, ia(2)] };
const sec = (process.env.H || Object.keys(H).join(",")).split(",");
async function kos(devirli) {
  const s = saat("2026-01-02"), side = await boot({ now: s.now }), S = {};
  try {
    const company = (await side.api.post("/api/companies", { name: "DK" })).data.company.id, p = islemler(side.api, company), O = {};
    for (const h of sec) O[h] = { C: await p.cari(`Cari ${h}`) };
    const isler = sec.flatMap(h => H[h].map(([g, fn], n) => [g, n, h, fn])).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
    for (const [g, , h, fn] of isler) { s.gun(g); try { await fn(p, O[h]); } catch (e) { console.log(h, g, e.message.slice(0, 200)); } }
    s.gun("2027-01-05"); if (devirli) await takas(side.api, { company }); else await p.kilit("2026-12-31");
    s.gun("2027-01-12");
    for (const h of sec) { const r = await p.oku(O[h].C), af = await p.ok("af", side.api.get(p.w(`report-center/acik-faturalar?account=${O[h].C}`))); S[h] = `bak ${r.bakiye / 100} gec ${r.gecikmis} kart ${r.kart} açık ${JSON.stringify(af.rows.map(x => [x[1], x[2], x[6]]))}`; }
    if (devirli && process.env.DOSYA) for (const h of sec) console.log(h, JSON.stringify(read(liveOf(side, company), "SELECT id, kind, amount, due_date AS vade FROM account_entries WHERE account_id = ? AND devir_run <> ''", O[h].C)), JSON.stringify(read(liveOf(side, company), "SELECT src_table AS t, src_id AS id, field AS f, archive_id AS a FROM archive_refs WHERE src_id IN (SELECT id FROM invoices WHERE account_id = ?) OR src_id IN (SELECT id FROM plans WHERE account_id = ?)", O[h].C, O[h].C)));
    await p.mutabakat("son"); return S;
  } finally { await side.server.close(); }
}
const a = await kos(false), b = await kos(true);
for (const h of sec) console.log(`${h} ${a[h] === b[h] ? "AYNI" : "FARKLI"}\n  devirsiz ${a[h]}\n  devirli  ${b[h]}`);
