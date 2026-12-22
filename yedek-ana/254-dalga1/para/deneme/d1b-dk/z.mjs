// B1 (dk-d1b): 2.5.3 ile devredilmiş dosyada düzeltmesiz Devri Yenile. KOK=<ağaç> [Z=Z1,Z2,…] node z.mjs — her Z ayrı şirket değil ayrı cari; hangisi durduruyor görülsün diye her Z ayrı kurulumda koşar.
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
const K = process.env.KOK; const T = p => import(`${K}/test/${p}`);
const { boot } = await T("banka-210-ortak.mjs"); const { takas } = await T("fixtures/devir-d4b2-ortak.mjs"); const { liveOf } = await T("fixtures/devir-d4c1-ortak.mjs"); const { read, yenileBaslat, bitir } = await T("fixtures/d4c2-yenile-ortak.mjs");
const { bootVersion } = await T("guvenilirlik/surumler.mjs"); const { acik, islemler, saat, taksit } = await import(`${process.env.FIX || `${K}/test/fixtures`}/para-254-ortak.mjs`);
const bagli = { note: "faturaya bağlı" };
const temel = (f2 = [4, 250]) => async (p, s, o) => {
  s.gun("2026-12-01"); o.C = await p.cari("Cari Z"); o.f = await p.fatura(o.C, "2026-12-01", 3, taksit(3)); s.gun("2026-12-10"); await p.kayit(o.C, "in", 900, "2026-12-10");
  s.gun("2026-12-11"); o.f2 = await p.fatura(o.C, "2026-12-11", f2[0], acik, { fiyat: f2[1], vade: "2027-01-20" }); s.gun("2027-01-03"); await p.iade(o.C, o.f, "2027-01-03", 1);
};
const kalem = o => `devir-2026-kalem-inv:${o.f2.id}`;
const H = {
  Z0: { once: temel() },
  Z1: { once: temel(), sonra: (p, o) => p.kayit(o.C, "in", 1000, "2027-01-06", { ...bagli, invoiceId: kalem(o) }) },
  Z2: { once: async (p, s, o) => { await temel()(p, s, o); s.gun("2027-01-04"); await p.kayit(o.C, "in", 1000, "2027-01-04", { ...bagli, invoiceId: o.f2.id }); } },
  Z3: { once: temel(), sonra: async (p, o) => { const a = await p.fatura(o.C, "2027-01-06", 1, acik, { fiyat: 1000, kind: "purchase" }); await p.mahsup(a.id, "entry", kalem(o), 700, "2027-01-06"); } },
  Z9: { once: temel(), sonra: async (p, o) => { const a = await p.fatura(o.C, "2027-01-06", 1, acik, { fiyat: 1000, kind: "purchase" }); await p.mahsup(a.id, "entry", kalem(o), 700, "2027-01-06"); await p.kayit(o.C, "in", 300, "2027-01-06", { ...bagli, invoiceId: kalem(o) }); } },
  Z6: { once: temel([1, 300]), sonra: (p, o) => p.kayit(o.C, "in", 300, "2027-01-06", { ...bagli, invoiceId: kalem(o) }) },
  Z7: { once: temel([1, 200]), sonra: (p, o) => p.kayit(o.C, "in", 200, "2027-01-06", { ...bagli, invoiceId: kalem(o) }) },
  Z8: { once: temel([1, 300]), sonra: async (p, o) => { const a = await p.fatura(o.C, "2027-01-06", 1, acik, { fiyat: 300, kind: "purchase" }); try { await p.mahsup(a.id, "entry", kalem(o), 300, "2027-01-06"); } catch (e) { console.log("Z8 mahsup:", e.message.slice(0, 160)); } } },
};
const durum = async (p, side, company, o) => {
  const r = await p.oku(o.C), af = await p.ok("af", side.api.get(p.w(`report-center/acik-faturalar?account=${o.C}`)));
  return `bak ${r.bakiye / 100} gec ${r.gecikmis} kart ${r.kart} açık ${JSON.stringify(af.rows.map(x => [x[2], x[5], x[6]]))}`;
};
for (const z of (process.env.Z || Object.keys(H).join(",")).split(",")) {
  const kok = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "z-")), dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") }, s = saat("2026-01-02"), o = {};
  let company, dz = "";
  // devirsiz eş: aynı adımlar yeni kodla, devir yok (devir kalemi yerine faturanın kendisi)
  { const side = await boot({ now: s.now }); try { company = (await side.api.post("/api/companies", { name: "Z" })).data.company.id; const p = islemler(side.api, company), q = {}; await H[z].once(p, s, q); s.gun("2027-01-06");
      if (H[z].sonra) await H[z].sonra({ ...p, mahsup: (a, t, k, tutar, g) => p.mahsup(a, "invoice", q.f2.id, tutar, g), kayit: (C, k, t, g, ek) => p.kayit(C, k, t, g, { ...ek, invoiceId: q.f2.id }) }, q);
      s.gun("2027-02-05"); dz = await durum(p, side, company, q); } finally { await side.server.close(); } }
  const s2 = saat("2026-01-02"), eski = await bootVersion("v2.5.3", { ...dizin, now: s2.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  try { const api = await eski.login(); company = (await api.post("/api/companies", { name: "Z" })).data.company.id; await H[z].once(islemler(api, company), s2, o); s2.gun("2027-01-05"); const { job } = await takas(api, { company }); if (job.state !== "done") console.log("devir", JSON.stringify(job).slice(0, 400)); } finally { await eski.close(); }
  const y = saat("2027-01-06"), side = await boot({ ...dizin, now: y.now });
  try {
    const p = islemler(side.api, company); if (H[z].sonra) await H[z].sonra(p, o);
    y.gun("2027-02-05"); const once = await durum(p, side, company, o); y.gun("2027-02-06");
    let son = ""; try { const is = await yenileBaslat(side.api, company), b = await bitir(side.api, is); son = b.state === "done" ? "done" : `${b.state} ${JSON.stringify(b.nedenler || []).slice(0, process.env.UZUN ? 3000 : 700)}`; } catch (e) { son = `HATA ${e.message.slice(0, 500)}`; }
    const sonra = await durum(p, side, company, o); let mut = "temiz"; try { await p.mutabakat("son"); } catch (e) { mut = e.message.slice(0, 300); }
    const kal = read(liveOf(side, company), "SELECT id, amount, kind FROM account_entries WHERE account_id = ? AND devir_run <> '' ORDER BY id", o.C).map(x => `${x.id.replace(/^devir-2026-/, "").replace(/(account|invoice)-[0-9a-f-]+/, "$1").replace(o.f2.id, "f2")}=${x.kind}:${x.amount}`).join(" ");
    const f2k = read(liveOf(side, company), "SELECT amount FROM account_entries WHERE id = ?", kalem(o))[0]?.amount ?? "yok";
    console.log(`${z} yenile: ${son} · mut ${mut} · f2 kalemi ${f2k}\n  devirsiz 05.02 ${dz}\n  önce     05.02 ${once}\n  sonra    06.02 ${sonra}\n  ${kal}`);
  } finally { await side.server.app.close(); rmSync(kok, { recursive: true, force: true }); }
}
