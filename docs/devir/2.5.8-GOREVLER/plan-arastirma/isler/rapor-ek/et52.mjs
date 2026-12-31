process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const agac = process.argv[2]; const { boot, must } = await import(`${agac}/test/banka-210-ortak.mjs`); const { createUser } = await import(`${agac}/test/helpers.mjs`); const { createLogger } = await import(`${agac}/server/lib/logger.mjs`);
const { devret } = await import(`${agac}/test/fixtures/ikiz-255-ortak.mjs`); const { islemler, saat } = await import(`${agac}/test/fixtures/para-254-ortak.mjs`);
const s = saat("2026-11-01"); const side = await boot({ log: createLogger("silent"), now: s.now }); const api = side.api;
const c2 = (await api.post("/api/companies", { name: "İkinci" })).data.company.id;
const av = await createUser(side.server, api, { username: "avukat1", role: "avukat" }), mu = await createUser(side.server, api, { username: "muhasebe1", role: "muhasebe" }), bos = await createUser(side.server, api, { username: "bos1", role: "personel" });
const users = (await must("yetki", api.get("/api/companies/access"))).users; const id = u => users.find(x => x.username === u).id;
for (const [u, l] of [["avukat1", ["001", c2]], ["muhasebe1", ["001", c2]], ["bos1", []]]) { const comps = (await must("ş", api.get("/api/companies/access"))).companies; await must(u, api.put(`/api/companies/access/${id(u)}`, { companies: l.map(x => (x === "001" ? comps[0].id : x)) })); }
const g = async (ad, a, url) => { const r = await a.get(url); console.log(ad.padEnd(52), r.status, JSON.stringify(r.data).slice(0, 170)); };
await g("bütün şirket kutuları boş kişi, cari listesi", bos, "/api/workspace/accounts?limit=1");
await g("muhasebeci Birleşik Rapor adresi", mu, "/api/companies/report");
const p = islemler(api, c2); const C = await p.cari("Deneme"); await p.kayit(C, "debt", 100, "2026-11-01"); s.gun("2027-01-05"); await devret(api, c2, "2026-12-31");
await g("devirden sonra avukat: devredilen yılın son günü", av, `/api/workspace/ledger/lock?hofCompany=${c2}`); await g("devirden sonra yönetici", api, `/api/workspace/ledger/lock?hofCompany=${c2}`);
process.exit(0);
