// kapsayan-dene.mjs <ağaç> — kapsayan Mevcut Borç kartı kurguları: kartın toplamı, kendi kalanı, görünen Kalan'ı, formun sınırı, iade belgesinin alanları
import { mkdtempSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
import path from "node:path";
const tree = process.argv[2];
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(tree, "test/guvenilirlik/surumler.mjs")));
const NOW = { time: "2027-02-15T10:00:00+03:00", fixed: true };
const root = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "kapsayan-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: NOW, integrityScan: false });
const ok = async (label, p) => { const r = await p; if (!(r.status >= 200 && r.status < 300)) throw new Error(`${label}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data; };
const bekle = () => new Promise(r => setTimeout(r, 15));
const kurgular = {
  "peşin; borç 1.000 = kart 1.000": { pesin: true, borc: 1000, kart: 1000 },
  "peşin; borç 2.000 (vade 01.06) > kart 1.000": { pesin: true, borc: 2000, vade: "2027-06-01", kart: 1000 },
  "önce kapanmış; borç 1.000 = kart 1.000": { once: 900, borc: 1000, kart: 1000 },
  "önce kapanmış; borç 2.000 (vade 01.06) > kart 1.000": { once: 900, borc: 2000, vade: "2027-06-01", kart: 1000 },
  "içinde; fatura 900 = kart 900": { kart: 900 },
  "içinde; fatura 900 + borç 2.000 (vade 01.06), kart 1.000": { borc: 2000, vade: "2027-06-01", kart: 1000 },
};
try {
  const api = await a.login();
  const ids = {};
  for (const [ad, k] of Object.entries(kurgular)) {
    const C = (await ok("cari", api.post("/api/workspace/accounts", { name: ad, type: "customer", registeredOn: "2026-09-01" }))).id;
    const f = await ok("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: k.pesin ? [{ amount: 900, method: "cash" }] : [], cheques: [], endorse: [], rest: "open" }, force: true, cashForce: true }));
    const line = f.lines?.[0]?.id || (await ok("oku", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
    if (k.once) await ok("önce", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "in", amount: String(k.once), method: "cash", date: "2026-12-03", cashForce: true, similarOk: true }));
    if (k.borc) await ok("borç", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "debt", amount: String(k.borc), date: "2026-12-04", ...(k.vade ? { dueDate: k.vade } : {}) }));
    const p = await ok("kart", api.post("/api/workspace/plans", { name: ad, registeredOn: "2026-12-05", total: String(k.kart), accountId: C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    ids[ad] = { C, F: f.id, line, P: p.id ?? p.plan?.id };
  }
  await bekle(); await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true })); await bekle();
  for (const [ad, x] of Object.entries(ids)) {
    const r = await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: x.C, originalId: x.F, issueDate: "2027-01-10", lines: [{ originLineId: x.line, qty: 1 }], payment: {}, force: true, cashForce: true }));
    x.R = r.id;
  }
  const db = new DatabaseSync(path.join(root, "data", "..", "data", (await import("node:fs")).readdirSync(path.join(root, "data")).find(n => /\.(db|sqlite)$/.test(n)) || "x"), { readOnly: true });
  for (const [ad, x] of Object.entries(ids)) {
    const t = (await ok("pencere", api.get(`/api/workspace/plans/${x.P}`))).totals;
    const c = (await ok("cari", api.get(`/api/workspace/accounts/${x.C}`))).totals;
    const j = JSON.parse(db.prepare("SELECT payment_json AS j FROM invoices WHERE id = ?").get(x.R).j || "{}");
    const denemeler = [];
    for (const tutar of ["1000,01", "950", ]) {
      const r = await api.post(`/api/workspace/plans/${x.P}/entries`, { kind: "in", amount: tutar, method: "cash", date: "2027-02-10", cashForce: true });
      denemeler.push(`${tutar} → ${r.status < 300 ? "kabul" : r.data?.code || r.status}`);
    }
    console.log(`${ad}: bakiye ${c.balance}; kart toplam ${t.total}, kendi kalan ${t.ownRemaining}, görünen Kalan ${t.queueRemaining}, formun sınırı ${t.collectLeft}; iade keptCovers ${JSON.stringify(j.keptCovers)} coverCuts ${JSON.stringify(j.coverCuts)}; ${denemeler.join(", ")}`);
  }
  db.close();
} finally {
  await a.close();
  rmSync(root, { recursive: true, force: true });
}
