// (C) geçen yılın kârı: iki ve üç devirli diziler. KOK = kod ağacı. HUCRE=ad,ad süzer. UC=1 üçüncü devir.
import path from "node:path"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { DatabaseSync } from "node:sqlite";
const R = process.env.KOK;
const { boot } = await import(`${R}/test/banka-210-ortak.mjs`);
const { islemler, saat } = await import(`${R}/test/fixtures/para-254-ortak.mjs`);
const { previewOf } = await import(`${R}/test/fixtures/devir-d4b1-ortak.mjs`);
const { at, waitJob } = await import(`${R}/test/fixtures/devir-d4b2-ortak.mjs`);
const kok = mkdtempSync(path.join(tmpdir(), "c-")); const s = saat("2026-12-01");
const side = await boot({ dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), maxCompanies: 40, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, now: s.now });
const api = side.api, app = side.app; let n = 0;
const satis = (g, t) => [g, (p, o) => p.fatura(o.C, g, 1, { rest: "open" }, { fiyat: t, vade: g })];
const gider = (g, t) => [g, p => p.ok("gider", api.post(p.w("cash"), { kind: "out", amount: String(t), method: "cash", date: g, description: "Kira", cashForce: true }))];
const kasaAc = (g, t) => [g, p => p.ok("kasa açılışı", api.post(p.w("cash/opening"), { amount: String(t), date: g }))];
const tedAc = (g, t) => [g, async p => p.ok("tedarikçi açılışı", api.post(p.w("accounts"), { name: "Eski Tedarikçi", type: "supplier", openingBalance: String(t), openingKind: "credit", openingDate: g, registeredOn: g }))];
const esle = (g, ...l) => [g, async (p, o) => { o.fis.push((await p.ok("eşle", api.post(at("/api/admin/ledger/opening-match", p.company), { requestId: `c-ist-${process.pid}-${String(++n).padStart(6, "0")}`, date: g, confirm: true, lines: l.map(([account, yon, amount]) => ({ account, side: yon === "B" ? "debit" : "credit", amount: String(amount) })) }))).voucher); }];
const ters = (g, i = 0) => [g, async (p, o) => p.ok("ters", api.post(at(`/api/admin/ledger/vouchers/${o.fis[i].id}/reverse`, p.company), { requestId: `c-ters-${process.pid}-${String(++n).padStart(6, "0")}`, date: g }))];
const A = "2026-12-01", B = "2027-06-10", F = "2027-06-11";
const H = {
  C1: ["570 105.000 | 590 80.000", [kasaAc(A, 5000), satis(A, 100000), satis(B, 80000), esle(F, ["590", "B", 100000], ["570", "A", 105000])]],
  C2: ["570 45.000 + 570.2026 60.000 | 590 80.000", [kasaAc(A, 5000), satis(A, 100000), satis(B, 80000), esle(F, ["590", "B", 40000], ["570", "A", 45000])]],
  C3zarar: ["580 95.000 B | 590 80.000", [kasaAc(A, 5000), gider(A, 100000), satis(B, 80000), esle(F, ["591", "A", 100000], ["580", "B", 95000])]],
  C3ters: ["570.2026 100.000 | 590 80.000", [kasaAc(A, 5000), satis(A, 100000), satis(B, 80000), esle(F, ["590", "B", 100000], ["570", "A", 105000]), ters("2027-06-12")]],
  C3alacak: ["570.2026 100.000 | 590 85.000", [kasaAc(A, 5000), satis(A, 100000), satis(B, 80000), esle(F, ["590", "A", 5000])]],
  K1ikiFis: ["570 103.000 | 590 82.000 (2.000 yılın kârı: S-DKDV-1 = B)", [kasaAc(A, 5000), satis(A, 100000), satis(B, 80000), esle(F, ["590", "A", 2000]), esle("2027-06-12", ["590", "B", 100000], ["570", "A", 103000])]],
  K2borc519: ["S-DKDV-1 = B okunursa 570.2026 100.000 | 590 75.000", [tedAc(A, 5000), satis(A, 100000), satis(B, 80000), esle(F, ["590", "B", 5000])]],
  K3zararYili: ["570 105.000 | 591 30.000 B", [kasaAc(A, 5000), satis(A, 100000), gider(B, 30000), esle(F, ["590", "B", 100000], ["570", "A", 105000])]],
};
const sec = (process.env.HUCRE || Object.keys(H).join()).split(","); const g = {};
for (const no of sec) { const company = (await api.post("/api/companies", { name: no })).data.company.id; g[no] = { company, fis: [], hata: "" }; g[no].p = islemler(api, company); g[no].C = await g[no].p.cari("Müşteri"); }
const dosya = no => path.join(app.companies.dirsOf(app.companies.get(g[no].company)).dataDir, "destekofis.sqlite");
const oku = (f, sql, ...a) => { const db = new DatabaseSync(f, { readOnly: true }); try { return db.prepare(sql).all(...a); } finally { db.close(); } };
const acilis = (no, gun) => oku(dosya(no), "SELECT CASE WHEN COALESCE(l.sub,'')<>'' THEN l.sub ELSE l.account END h, SUM(l.credit_minor-l.debit_minor)/100.0 n FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id=v.id WHERE v.type='opening' AND v.date=? AND v.source LIKE 'devir:%' AND l.account IN ('570','580','590','591') GROUP BY 1 HAVING n<>0 ORDER BY 1", gun).map(r => `${r.h} ${r.n}`).join(" | ");
async function bil(no, gun, ars = "") { const p = g[no].p; const u = p.w(`financial-statements/balance-sheet?date=${gun}`); const o = await p.ok("bilanço", api.get(ars ? `${u}&hofArchive=${ars}` : u)); const k = kod => o.pasif.gruplar.flatMap(x => x.kalemler).find(r => r.kod === kod); const f = kod => `${kod}:${(k(kod)?.tutarMinor || 0) / 100}[${(k(kod)?.hesaplar || []).map(r => `${r.ad} ${r.tutarMinor / 100}`).join("; ")}]`; return `fark=${o.toplamlar.farkMinor} ${["V.D", "V.E", "V.F"].map(f).join(" ")}`; }
async function devret(no, cutoff) { const b = { company: g[no].company, cutoff, option: "borc-alacak" }; const o = await previewOf(api, b); if (o.state !== "done") throw Error(`ön izleme ${JSON.stringify(o.error).slice(0, 500)}`); const r = await api.post("/api/admin/devir/uygula", { ...b, previewId: o.id }); if (r.status !== 200) throw Error(`devir ${r.status} ${JSON.stringify(r.data).slice(0, 600)}`); const j = await waitJob(api, r.data.id); if (j.state !== "done") throw Error(`devir ${JSON.stringify(j.nedenler || j.error).slice(0, 700)}`); }
const D = { "2027-01-05": "2026-12-31", "2028-01-05": "2027-12-31", ...(process.env.UC ? { "2029-01-05": "2028-12-31" } : {}) };
const gunler = [...new Set([...sec.flatMap(no => H[no][1].map(([x]) => x)), ...Object.keys(D), "2027-12-31", "2028-01-31", ...(process.env.UC ? ["2028-06-10"] : [])])].sort();
for (const gun of gunler) { s.gun(gun); for (const no of sec) { const o = g[no]; if (o.hata) continue; try {
  if (D[gun]) await devret(no, D[gun]);
  for (const [x, f] of H[no][1]) if (x === gun) await f(o.p, o);
  if (gun === "2028-06-10") await satis(gun, 50000)[1](o.p, o);
  if (gun === "2027-12-31") o.b27 = await bil(no, gun);
  if (gun === "2028-01-31") { o.b28 = await bil(no, gun); o.a27 = await bil(no, "2027-12-31", "2027"); const m = await o.p.ok("mutabakat", api.get(o.p.w("ledger/integrity"))); o.m = m.ok; }
} catch (e) { o.hata = `${gun}: ${e.message}`; } } }
for (const no of sec) { const o = g[no]; console.log(`\n== ${no}\n  beklenen 2028 açılışı: ${H[no][0]}`); if (o.hata) console.log(`  HATA ${o.hata}`); console.log(`  2028 açılışı: ${acilis(no, "2028-01-01")}\n  Bilanço 31.12.2027: ${o.b27}\n  arşiv 31.12.2027: ${o.a27}\n  Bilanço 31.01.2028: ${o.b28}\n  mutabakat ${o.m}`); if (process.env.UC) console.log(`  2029 açılışı: ${acilis(no, "2029-01-01")}`); }
await app.close?.(); process.exit(0);
