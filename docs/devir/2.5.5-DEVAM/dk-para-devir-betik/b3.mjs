import * as x from "./ortak.mjs";
const { kes, sorgu, liveOf, islemler } = x;
const ik = await import(`file://${x.YENI}/test/fixtures/ikiz-255-ortak.mjs`);
const { fatura, parcaliFatura, taksitliFatura, taksite, tahsilat, faturaya, iade, cek, karsiliksiz, dagit, once, elle, taksitVadesi } = ik;
const side0 = async s => x.boot({ log: x.log, now: s.now });
export async function sirket(ad, H, { devirli = true, sonra }) {
  const s = x.saat("2026-09-01"); const side = await side0(s); const api = side.api;
  try {
    const company = (await api.post("/api/companies", { name: "Dene" })).data.company.id;
    const p = islemler(api, company); const dosya = liveOf(side, company);
    const O = Object.fromEntries(Object.keys(H).map(no => [no, { ad: `Cari ${no}`, k: [], f: [] }]));
    for (const o of Object.values(O)) o.C = await p.cari(o.ad);
    for (const gun of [...new Set([...Object.values(H).flatMap(h => h.map(([g]) => g)), "2027-01-05"])].sort()) {
      s.gun(gun);
      for (const tek of [true, false]) {
        if (!tek && gun === "2027-01-05") { if (devirli) { const is = await x.devret(api, company); if (is.state !== "done") throw new Error("devir " + kes(is, 900)); for (const o of Object.values(O)) for (const f of o.f) f.arsiv = `arsiv:2026:${f.id}`; } else await p.kilit("2026-12-31"); }
        for (const [no, adim] of Object.entries(H)) for (const [g, f, ek] of adim) if (g === gun && Boolean(ek?.once) === tek) try { await f(p, O[no]); } catch (e) { console.log(`  !! ${ad} ${no} ${gun}: ${e.message.slice(0, 300)}`); }
      }
    }
    s.gun("2027-02-20");
    const oz = async () => { const g = await ik.gorunum(p, O, { raporlu: false }); return Object.fromEntries(Object.entries(g).map(([no, r]) => [no, `${r.bakiye / 100} | ${ik.ozet(r)} | AF ${r.acikFaturalar.map(a => `${a.no.slice(-4)}:${a.kalan / 100}`).join(",")}`])); };
    const yenile = async (isler = null) => {
      const job = await x.yenileBaslat(api, company); const o = islemler(api, company, url => x.oturum(url, company, job));
      if (isler) { await o.ok("kilit", api.put(x.oturum("/api/admin/period-lock", company, job), { lockedUntil: "2026-10-31", force: true })); try { await isler(o); } catch (e) { console.log(`  oturum işi reddedildi: ${e.message.slice(0, 500)}`); await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {}); return "red"; } }
      const son = await x.bitir(api, job); const m = son.state === "done" ? "done" : `${son.state}: ${(son.nedenler || []).map(n => n.metin || n.neOldu).join(" || ").slice(0, 1200)}`;
      if (son.state !== "done") await api.post(`/api/admin/devir/yenile/${job.id}/vazgec`, {});
      return m;
    };
    console.log(`\n### ${ad}`); await sonra({ p, O, s, side, api, company, dosya, oz, yenile });
  } catch (e) { console.log(ad, "HATA", e.stack.slice(0, 900)); } finally { await side.server.close(); }
}
if (process.argv[1].endsWith("b3.mjs")) {
const Z1 = [taksitliFatura("01.12", 600, 2, "10.01"), once(iade("03.01", 0, 200)), elle("08.01", (p, o) => p.iptal(o.i[0].id ?? o.i[0]))];
const kartOku = async (p, o) => { const k = await p.ok("kart", p.api.get(p.w(`plans/${o.k[0]}`))); return `toplam ${k.totals.total} ${k.items.map(i => `${i.dueDate}:${i.amount}→${i.remaining}`).join(" ")}`; };
await sirket("S1 oturumda kart düzeltmesi (not)", { Z1 }, { sonra: async ({ yenile, oz, O, p }) => {
  console.log("once", await oz(), await kartOku(p, O.Z1));
  console.log("Yenile:", await yenile(async o => { const k = await o.ok("oku", o.api.get(o.w(`plans/${O.Z1.k[0]}`))); await o.ok("kart düzelt", o.api.put(o.w(`plans/${O.Z1.k[0]}`), { name: "Ayşe Kartı", note: "Aralık notu" })); }));
  console.log("sonra", await oz(), await kartOku(p, O.Z1));
} });
await sirket("S1b oturumda Aralık faturası iptal", { Z1 }, { sonra: async ({ yenile, oz, O }) => { console.log("Yenile:", await yenile(o => o.iptal(O.Z1.f[0].id))); console.log(await oz()); } });
await sirket("S1c oturumda karta Aralık tahsilatı", { Z1 }, { sonra: async ({ yenile, oz, O, p }) => { console.log("Yenile:", await yenile(o => o.ok("t", o.api.post(o.w(`plans/${O.Z1.k[0]}/entries`), { kind: "in", amount: "100", method: "cash", date: "2026-12-20", similarOk: true, cashForce: true })))); console.log(await oz(), await kartOku(p, O.Z1)); } });
await sirket("S2 boş yenile, sonra bağlı tahsilat ve 2027 devri", { Z1 }, { sonra: async ({ yenile, oz, O, p, s, api, company }) => {
  console.log("secici önce", await p.secici(O.Z1.C)); console.log("Yenile:", await yenile()); console.log("secici sonra", await p.secici(O.Z1.C), await oz(), await kartOku(p, O.Z1));
  s.gun("2027-02-25"); const r = await p.api.post(p.w(`accounts/${O.Z1.C}/entries`), { kind: "in", amount: "600", date: "2027-02-25", method: "cash", similarOk: true, cashForce: true, note: "x" }); console.log("600 tahsilat", r.status, await oz(), await kartOku(p, O.Z1));
  s.gun("2028-01-05"); const is = await x.devret(api, company, 2027); console.log("2027 devri", is.state, kes(is.nedenler, 600), await oz());
} });
await sirket("S2d Z1 ikizi", { Z1 }, { devirli: false, sonra: async ({ oz, O, p }) => { console.log(await oz(), await kartOku(p, O.Z1), "secici", await p.secici(O.Z1.C)); } });
const Z2 = { Z2: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300), dagit("15.01", 0, 2, "01.03")], Z2C: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300), taksitVadesi("15.01", 0, 1, "20.04")], Z2B: [taksitliFatura("01.11", 600, 3, "10.01"), taksite("10.12", 0, 2, 200), iade("12.01", 0, 300)], Z3: [fatura("01.12", 300, "15.01"), cek("20.12", 300, "11.01"), karsiliksiz("12.01", 0)] };
for (const [ad, devirli, yen] of [["S3 ikiz", false, false], ["S3 devirli, yenilenmeden", true, false], ["S3 devirli, boş Yenile'den sonra", true, true]]) await sirket(ad, Z2, { devirli, sonra: async ({ yenile, oz, O, p, s }) => {
  console.log(await oz()); if (yen) console.log("Yenile", await yenile());
  s.gun("2027-02-25");
  for (const no of ["Z2", "Z2C", "Z2B"]) { console.log(no, "iptalden önce", await kartOku(p, O[no])); const r = await p.api.post(p.w(`invoices/${O[no].i[0].id ?? O[no].i[0]}/cancel`), { reason: "x", force: true }); console.log(no, "iptal", r.status, r.status === 200 ? "" : kes(r.data, 300), await kartOku(p, O[no])); }
  console.log(await oz());
} });
process.exit(0);
}
