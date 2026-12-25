// §2.2: netleşmiş caride Ocak'ta kaleme bağlı 4.000 tahsilat / 3.000 Mahsup Et; devirsiz ↔ devirli. node x22.mjs <kök>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const KOK = process.argv[2]; const al = f => import(pathToFileURL(path.join(KOK, f)).href);
const { boot } = await al("test/banka-210-ortak.mjs"); const { previewOf } = await al("test/fixtures/devir-d4b1-ortak.mjs"); const { waitJob } = await al("test/fixtures/devir-d4b2-ortak.mjs"); const { islemler, saat } = await al("test/fixtures/para-254-ortak.mjs");
const acik = { rest: "open" };
const H = {
  tahsilat4000: async (p, o) => { const f = (await p.secici(o.C))[0]; return p.kayit(o.C, "in", 4000, "2027-01-12", { invoiceId: f.id }); },
  tahsilat2500: async (p, o) => { const f = (await p.secici(o.C))[0]; return p.kayit(o.C, "in", 2500, "2027-01-12", { invoiceId: f.id }); },
  mahsup3000: async (p, o) => { const a = await p.fatura(o.C, "2027-01-12", 1, acik, { fiyat: 3000, kind: "purchase", vade: "2027-02-12" }); const f = (await p.secici(o.C))[0]; return p.mahsup(a.id, f.id.startsWith("devir-") ? "entry" : "invoice", f.id, 3000, "2027-01-12"); },
};
const kok = mkdtempSync(path.join(process.env.TMPDIR, "x22-")); const s = saat("2026-12-01");
const side = await boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 20, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, now: s.now }); const { api } = side;
for (const d of [false, true]) for (const n of Object.keys(H)) {
  s.gun("2026-12-10"); const co = (await api.post("/api/companies", { name: `${n}${d}` })).data.company.id; const p = islemler(api, co), o = {}; o.C = await p.cari(`Cari ${n}`);
  await p.fatura(o.C, "2026-12-05", 1, acik, { fiyat: 4000, vade: "2026-12-20" }); await p.fatura(o.C, "2026-12-10", 1, acik, { fiyat: 1500, kind: "purchase", vade: "2027-03-31" });
  s.gun("2027-01-05");
  if (d) { const g = { company: co, cutoff: "2026-12-31", option: "borc-alacak" }; const on = await previewOf(api, g); const b = await api.post("/api/admin/devir/uygula", { ...g, previewId: on.id }); const is = await waitJob(api, b.data.id); if (is.state !== "done") console.log("DEVİR", JSON.stringify(is.nedenler).slice(0, 300)); }
  s.gun("2027-01-12"); let y = "kabul"; try { await H[n](p, o); } catch (e) { y = String(e.message).slice(0, 260); }
  const r = await p.ok("af", api.get(p.w(`report-center/acik-faturalar?account=${o.C}`))); const t = await p.oku(o.C); let m = "yeşil"; try { await p.mutabakat(n); } catch (e) { m = String(e.message).slice(0, 300); }
  console.log(`${d ? "DEVİRLİ " : "devirsiz"} ${n}: ${y} | bakiye ${t.bakiye / 100} gecikmiş ${t.gecikmis} | ${r.rows.map(x => `${x[r.headers.indexOf("Taraf")]} ${x[r.headers.indexOf("Kalan")]}`).join(" · ") || "-"} | ${m}`);
}
await side.server.app.close(); rmSync(kok, { recursive: true, force: true });
