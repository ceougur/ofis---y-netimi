// Devirden SONRA yazılmış iadenin başvurusu Devri Yenile'den sonra iki satır mı oluyor; kartın tutulan payı iki kez mi sayılıyor? KOK=<ağaç> [FIX=<fixtures>] node cift.mjs
const K = process.env.KOK; const T = p => import(`${K}/test/${p}`);
const { boot } = await T("banka-210-ortak.mjs"); const { takas } = await T("fixtures/devir-d4b2-ortak.mjs"); const { liveOf } = await T("fixtures/devir-d4c1-ortak.mjs"); const { read, yenileBaslat, bitir } = await T("fixtures/d4c2-yenile-ortak.mjs");
const { acik, islemler, saat, taksit } = await import(`${process.env.FIX || `${K}/test/fixtures`}/para-254-ortak.mjs`);
const H = { C1: taksit(3), C2: acik };
const s = saat("2026-01-02"), side = await boot({ now: s.now }), O = {};
try {
  const company = (await side.api.post("/api/companies", { name: "Çift" })).data.company.id, p = islemler(side.api, company);
  s.gun("2026-12-01"); for (const h in H) { const o = O[h] = { C: await p.cari(`Cari ${h}`) }; o.f = await p.fatura(o.C, "2026-12-01", 3, H[h]); }
  s.gun("2027-01-05"); const { job } = await takas(side.api, { company }); console.log("devir", job.state);
  s.gun("2027-01-06"); for (const h in H) { const o = O[h]; o.f.arsiv = `arsiv:2026:${o.f.id}`; await p.iade(o.C, o.f, "2027-01-06", 1); }
  const durum = async ad => {
    for (const h in H) {
      const o = O[h], r = await p.oku(o.C), liste = await p.ok("liste", side.api.get(p.w(`accounts?limit=50`))), satir = (liste.accounts || liste.items || liste.rows || []).find(x => x.id === o.C) || {};
      const refs = read(liveOf(side, company), "SELECT r.id, r.devir_run AS run FROM archive_refs r JOIN invoices i ON i.id = r.src_id WHERE r.src_table = 'invoices' AND i.account_id = ?", o.C);
      const kart = (await p.ok("cari", side.api.get(p.w(`accounts/${o.C}`)))).plans?.[0]; let t = "";
      if (kart) { const x = (await p.ok("kart", side.api.get(p.w(`plans/${kart.id}`)))); t = ` kart ${JSON.stringify({ rem: x.totals.remaining, own: x.totals.ownRemaining, held: x.totals.held, listedeki: kart.remaining ?? kart.totals?.remaining })}`; o.kart = kart.id; }
      console.log(`${ad} ${h} bak ${r.bakiye / 100} gec ${r.gecikmis} kart ${r.kart}${t} · başvuru ${refs.length} · liste ${JSON.stringify(Object.fromEntries(Object.entries(satir).filter(([k, v]) => typeof v === "number" && v)))}`);
    }
  };
  s.gun("2027-02-05"); await durum("önce ");
  const b = await bitir(side.api, await yenileBaslat(side.api, company)); console.log("yenile", b.state, b.state === "done" ? "" : JSON.stringify(b.nedenler).slice(0, 400));
  await durum("sonra");
  // Kartın sınırı: kalan 600 → 700'lük taksit tahsilatı reddedilmeli, 600 kabul
  for (const tutar of [700, 600]) { const r = await side.api.post(p.w(`plans/${O.C1.kart}/entries`), { kind: "in", amount: String(tutar), method: "cash", date: "2027-02-05", similarOk: true, cashForce: true }); console.log("karttan", tutar, r.status, String(r.data?.error || "").slice(0, 200)); }
  await durum("tahs.");
} finally { await side.server.close(); }
