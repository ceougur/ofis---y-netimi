// Mahsup Et'in ≤K belgesi K'de netleşmiş / kapanmış (bağ '' + arşiv başvurusu): devir ya da Yenile Mutabakat'ta durur mu; devirli = devirsiz mi? KOK=<ağaç> [FIX=<fixtures>] [H=MH1,…] node mh.mjs
const K = process.env.KOK; const T = p => import(`${K}/test/${p}`);
const { boot } = await T("banka-210-ortak.mjs"); const { takas } = await T("fixtures/devir-d4b2-ortak.mjs"); const { liveOf } = await T("fixtures/devir-d4c1-ortak.mjs"); const { read, yenileBaslat, bitir } = await T("fixtures/d4c2-yenile-ortak.mjs");
const { acik, islemler, saat } = await import(`${process.env.FIX || `${K}/test/fixtures`}/para-254-ortak.mjs`);
const satis = { fiyat: 400 }, alis = { fiyat: 150, kind: "purchase" };
const temel = async (p, s, o, ters = false) => { s.gun("2026-11-20"); o.C = await p.cari(`Cari ${o.ad}`); o.s1 = await p.fatura(o.C, "2026-11-20", 1, acik, ters ? { fiyat: 400, kind: "purchase" } : satis); s.gun("2026-12-10"); };
const ocak = async (p, s, o, ters = false) => { s.gun("2027-01-03"); o.s2 = await p.fatura(o.C, "2027-01-03", 1, acik, ters ? { fiyat: 300, kind: "purchase" } : { fiyat: 300 }); await p.kilit("2026-12-31"); };
const H = {
  MH1: async (p, s, o) => { await temel(p, s, o); o.a1 = await p.fatura(o.C, "2026-12-10", 1, acik, alis); await ocak(p, s, o); await p.mahsup(o.s2.id, "invoice", o.a1.id, 150, "2027-01-03"); },
  MH2: async (p, s, o) => { await temel(p, s, o); o.a1 = await p.fatura(o.C, "2026-12-10", 1, acik, alis); await ocak(p, s, o); await p.mahsup(o.a1.id, "invoice", o.s2.id, 150, "2027-01-03"); },
  MH3: async (p, s, o) => { await temel(p, s, o); o.e = (await p.kayit(o.C, "credit", 150, "2026-12-10")).entryId; await ocak(p, s, o); await p.mahsup(o.s2.id, "entry", o.e, 150, "2027-01-03"); },
  MH4: async (p, s, o) => { await temel(p, s, o, true); o.a1 = await p.fatura(o.C, "2026-12-10", 1, acik, { fiyat: 150 }); await ocak(p, s, o, true); await p.mahsup(o.s2.id, "invoice", o.a1.id, 150, "2027-01-03"); },
  MH5: async (p, s, o) => { await temel(p, s, o); o.a1 = await p.fatura(o.C, "2026-12-10", 1, acik, { fiyat: 600, kind: "purchase" }); await ocak(p, s, o); await p.mahsup(o.s2.id, "invoice", o.a1.id, 300, "2027-01-03"); },
};
const durum = async (p, side, o) => { const r = await p.oku(o.C), af = await p.ok("af", side.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`))); return `bak ${r.bakiye / 100} gec ${r.gecikmis} açık ${JSON.stringify(af.rows.map(x => [x[2], x[5], x[6]]))}`; };
for (const h of (process.env.H || Object.keys(H).join(",")).split(",")) for (const devret of [false, true]) {
  const s = saat("2026-01-02"), side = await boot({ now: s.now }), o = { ad: h };
  try {
    const company = (await side.api.post("/api/companies", { name: "MH" })).data.company.id, p = islemler(side.api, company); await H[h](p, s, o); s.gun("2027-01-05"); let ek = "";
    if (devret) {
      const { job } = await takas(side.api, { company }); ek = ` · devir ${job.state} ${job.state === "done" ? "" : JSON.stringify(job.nedenler || job).slice(0, 420)}`;
      if (job.state === "done") { ek += ` bağ ${JSON.stringify(read(liveOf(side, company), "SELECT invoice_id AS a, counter_id AS b FROM invoice_offsets").map(r => [r.a, r.b].map(x => x.replace(/(invoice|aentry)-[0-9a-f-]+/, "$1"))))}`;
        const once = await (s.gun("2027-02-05"), durum(p, side, o)); s.gun("2027-02-06"); const b = await bitir(side.api, await yenileBaslat(side.api, company)); ek += ` · Yenile ${b.state} ${b.state === "done" ? "" : JSON.stringify(b.nedenler).slice(0, 300)} ${once === await durum(p, side, o) ? "aynı" : "FARKLI"}`; }
    }
    s.gun("2027-02-07"); let mut = "temiz"; try { await p.mutabakat("son"); } catch (e) { mut = e.message.slice(0, 200); }
    const secili = await p.ok("mahsup listesi", side.api.get(p.w(`invoices/${o.s2.id}/offsets`)));
    console.log(`${h} ${devret ? "devirli " : "devirsiz"} ${await durum(p, side, o)} mut ${mut} · fatura penceresi: ${secili.offsets.map(x => `${x.label} ${x.amount}`)}${ek}`);
  } catch (e) { console.log(`${h} devret ${devret} HATA ${e.message.slice(0, 400)}`); } finally { await side.server.close(); }
}
