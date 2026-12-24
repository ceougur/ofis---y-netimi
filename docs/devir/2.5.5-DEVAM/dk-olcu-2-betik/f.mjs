import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const KOK = process.env.KOK; const I = p => import(path.join(KOK, p));
const { boot } = await I("test/banka-210-ortak.mjs"); const { devret } = await I("test/fixtures/ikiz-255-ortak.mjs"); const { islemler, saat } = await I("test/fixtures/para-254-ortak.mjs"); const { at } = await I("test/fixtures/devir-d4b2-ortak.mjs");
const s = saat("2026-12-01"); const side = await boot({ now: s.now, maxCompanies: 30, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } }); const api = side.api; let n = 0;
const esle = (gun, ...L) => p => p.ok("esle", api.post(at("/api/admin/ledger/opening-match", p.company), { requestId: `dk-olcu-2-${process.pid}-${String(++n).padStart(6, "0")}`, date: gun, confirm: true, lines: L.map(([account, side, amount]) => ({ account, side, amount })) }));
const ted = t => ["2026-12-01", p => p.ok("ted", api.post(p.w("accounts"), { name: "Eski Tedarikçi", type: "supplier", openingBalance: t, openingKind: "credit", openingDate: "2026-12-01", registeredOn: "2026-12-01" }))];
const kasa = t => ["2026-12-01", p => p.ok("kasa", api.post(p.w("cash/opening"), { amount: t, date: "2026-12-01" }))];
const satis = (g, t) => [g, (p, o) => p.fatura(o.C, g, 1, { rest: "open" }, { fiyat: t, vade: g })];
const gider = (g, t) => [g, p => p.ok("gider", api.post(p.w("cash"), { kind: "out", amount: String(t), method: "cash", date: g, description: "Kira", cashForce: true }))];
const A = "2027-06-11", B = "2027-07-11";
const H = {
  "K1 kâr 100, 590 B5/519 A5, kâr 80 → 570.2026 100, 590 75": [ted("5.000"), satis("2026-12-01", 100000), satis("2027-06-10", 80000), [A, esle(A, ["590", "debit", "5.000"])]],
  "K2 aynısı alacak yönü (590 A5/519 B5) → 570.2026 100, 590 85": [kasa("5.000"), satis("2026-12-01", 100000), satis("2027-06-10", 80000), [A, esle(A, ["590", "credit", "5.000"])]],
  "K3 önce 519 5'i 590'a, sonra müşavir 100'ü 570'e → 570 100, 590 75": [ted("5.000"), satis("2026-12-01", 100000), satis("2027-06-10", 80000), [A, esle(A, ["590", "debit", "5.000"])], [B, esle(B, ["590", "debit", "100.000"], ["570", "credit", "100.000"])]],
  "K4 müşavir 60'ı 570'e → 570 60 + 570.2026 40, 590 80": [satis("2026-12-01", 100000), satis("2027-06-10", 80000), [A, esle(A, ["590", "debit", "60.000"], ["570", "credit", "60.000"])]],
  "K5 zarar 30, 591 B5/519... → 580.2026 30": [kasa("5.000"), gider("2026-12-01", 30000), satis("2027-06-10", 80000), [A, esle(A, ["591", "credit", "5.000"], ["590", "credit", "5.000"], ["590", "debit", "5.000"])]],
  "K6 hiç eşleme yok → 570.2026 100, 590 80": [satis("2026-12-01", 100000), satis("2027-06-10", 80000)],
};
const G = {}; for (const [ad, adim] of Object.entries(H)) { const r = await api.post("/api/companies", { name: ad.slice(0, 2) }); const c = r.data.company.id; const p = islemler(api, c); G[ad] = { c, p, C: await p.cari("Müşteri"), adim, h: "" }; }
const gunler = [...new Set([...Object.values(H).flatMap(a => a.map(x => x[0])), "2027-01-05", "2028-01-05", "2028-01-31"])].sort();
for (const g of gunler) { s.gun(g); for (const [ad, o] of Object.entries(G)) { if (o.h) continue; try { if (g === "2027-01-05") await devret(api, o.c, "2026-12-31"); if (g === "2028-01-05") await devret(api, o.c, "2027-12-31"); for (const [d, f] of o.adim) if (d === g) await f(o.p, o); } catch (e) { o.h = `${g} ${e.message.slice(0, 300)}`; } } }
for (const [ad, o] of Object.entries(G)) { if (o.h) { console.log(ad, "|| DURDU", o.h); continue; }
  const f = path.join(side.app.companies.dirsOf(side.app.companies.get(o.c)).dataDir, "destekofis.sqlite"); const db = new DatabaseSync(f, { readOnly: true });
  const L = db.prepare("SELECT l.account a, COALESCE(l.sub,'') s, SUM(l.debit_minor-l.credit_minor)/100.0 t FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id=v.id WHERE v.date='2028-01-01' AND l.account IN ('570','580','590','591','519') GROUP BY 1,2").all(); db.close();
  const b = await o.p.ok("b", api.get(o.p.w("report-center/bilanco?date=2028-01-31"))).catch(e => e.message.slice(0, 80)); const m = await o.p.ok("m", api.get(o.p.w("ledger/integrity")));
  console.log(ad, "||", L.map(r => `${r.s || r.a}:${r.t}`).join(" "), "| mutabakat", m.ok, "| bilanço farkı", b?.toplamlar?.farkMinor ?? "-"); }
await side.server.close(); process.exit(0);
