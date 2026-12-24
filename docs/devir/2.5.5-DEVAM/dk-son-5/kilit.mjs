import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const T = process.argv[2]; const im = f => import(pathToFileURL(path.join(T, f)).href);
const { boot, must } = await im("test/banka-210-ortak.mjs"); const { saat } = await im("test/fixtures/para-254-ortak.mjs"); const { removeTestDir } = await im("test/helpers.mjs");
const W = "/api/workspace"; const satir = (t, ek = {}) => [{ name: "Mal", qty: t / 10, unitPrice: 10, vatRate: 0, ...ek }];
for (const [ad, ilk, kilit2, bozTur] of [["donmuş satır silinmiş (eksik satır)", "2026-12-31", "2027-01-31", "eksik"]]) {
  const s = saat("2026-10-06"); const kok = mkdtempSync(path.join(tmpdir(), "dk5k-")); const ac = () => boot({ now: s.now, dataDir: path.join(kok, "veri"), backupDir: path.join(kok, "yedek") }); let side = await ac(); let api = side.api;
  const hareket = (C, kind, date, amount, ek = {}) => must(`${kind} ${amount}`, api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(amount), date, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true, ...ek }));
  const { id: C } = await must("cari", api.post(`${W}/accounts`, { name: "Deniz Er", type: "customer", registeredOn: "2026-09-01" })); await hareket(C, "debt", "2026-10-01", 500);
  const { id: F } = await must("f", api.post(`${W}/invoices`, { kind: "sale", accountId: C, issueDate: "2026-10-02", lines: satir(1000), payment: { rest: "open" } })); const { lines: [{ id: L }] } = await must("oku", api.get(`${W}/invoices/${F}`));
  await must("iade", api.post(`${W}/invoices`, { kind: "sale_return", accountId: C, issueDate: "2026-10-05", originalId: F, lines: satir(400, { originLineId: L }), payment: { rest: "open" } }));
  const did = (await must("ş", api.post(`${W}/accounts/${C}/doubtful`, { amount: "500", date: "2026-10-06", reason: "other" }))).record.id;
  const kilit = async g => { const r = await api.put("/api/admin/period-lock", { lockedUntil: g }); if (r.status !== 200) console.log("   kilit", g, r.status, r.data?.error); return r; };
  s.gun("2027-01-14"); await hareket(C, "in", "2027-01-14", 800, { invoiceId: F }); s.gun("2027-01-20"); if (ilk) await kilit(ilk); s.gun("2027-03-05"); await kilit(kilit2); s.gun("2027-03-20");
  await must("çıkar", api.post(`${W}/accounts/${C}/doubtful/${did}/release`, { date: "2027-03-20" })); s.gun("2027-03-22"); await hareket(C, "in", "2027-03-10", 200);
  if (bozTur === "eksik") { const r1 = side.db.prepare("SELECT * FROM ledger_snapshots LIMIT 1").get(); const k = Object.keys(r1).filter(c => r1[c] !== null); console.log("silinen donmuş satır", side.db.prepare(`DELETE FROM ledger_snapshots WHERE ${k.map(c => `${c} = ?`).join(" AND ")}`).run(...k.map(c => r1[c])).changes); }
  const oku = async () => { const r = await must("m", api.get(`${W}/ledger/integrity`)); return [r, r.checks.filter(c => !c.ok)]; };
  let [r, k] = await oku(); console.log(`\n### ${ad} | ok=${r.ok}`); for (const c of k) console.log(`  [${c.code}] ${c.count} ${c.severity} relock=${JSON.stringify(c.relock)} | ${c.hint}`);
  console.log("  ALT BAŞLIK:", (await must("dm", api.get(`${W}/report-center/defter-mutabakati`))).subtitle);
  const rd = k.find(c => c.relock); if (rd) { await kilit(rd.relock.before); await kilit(rd.relock.lock); [r, k] = await oku(); console.log(`  YOL UYGULANDI ok=${r.ok} kalan: ${k.map(c => c.code).join(",") || "yok"}`); }
  await side.server.close(); removeTestDir(kok);
}
console.log("BİTTİ");
