// S-255-37 = A: alınan para türleri (nakit, çek, POS), sonradan işaretleme, alacak yaz karışık. KOK=<ağaç>
import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const R = process.env.KOK; const { startTestServer, loginAdmin, removeTestDir } = await import(pathToFileURL(path.join(R, "test/helpers.mjs")).href);
const root = mkdtempSync(path.join(tmpdir(), "al2-")); const srv = await startTestServer({ dataDir: path.join(root, "d"), backupDir: path.join(root, "b"), now: { time: "2026-12-10T12:00:00", fixed: true } });
const un = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
try {
  const c = await loginAdmin(srv); const g = async u => un(await c.get(u)); const p = async (u, b) => { const r = await c.post(u, b); return { s: r.status, d: un(r) }; };
  await p("/api/workspace/cash/opening", { amount: "900000", date: "2026-01-01" });
  const ac = async (ad, type = "other") => (await p("/api/workspace/accounts", { name: ad, type, registeredOn: "2026-01-01", similarOk: true })).d.id;
  const e = async (id, b) => p(`/api/workspace/accounts/${id}/entries`, { method: "cash", cashForce: true, similarOk: true, ...b });
  const bak = async id => (await g(`/api/workspace/accounts/${id}`)).totals.balance;
  { const id = await ac("Nakit Ortak"); await e(id, { kind: "in", amount: "50000", date: "2026-11-01" }); console.log("open-payable", JSON.stringify(await g(`/api/workspace/accounts/${id}/open-payable?date=2026-11-05`)));
    const r = await e(id, { kind: "out", amount: "20000", date: "2026-11-05", expense: true, expenseCode: "salary" }); console.log("nakit, işaretli", JSON.stringify(r.d.expenseWritten), await bak(id));
    const u = await e(id, { kind: "out", amount: "20000", date: "2026-11-06" }); console.log("işaretsiz", await bak(id));
    const w = await c.put(`/api/workspace/accounts/${id}/entries/${u.d.entryId}`, { cashForce: true, expense: true, expenseCode: "salary" }); console.log("sonradan işaretlenince", w.status, JSON.stringify(un(w).expenseWritten), await bak(id)); }
  { const id = await ac("Çek Veren Ortak"); const ck = await p("/api/workspace/cheques", { direction: "in", instrument: "cheque", serialNo: "A1", bank: "Akbank", amount: "50000", issueDate: "2026-11-01", dueDate: "2026-12-30", accountId: id }); const k = await g(`/api/workspace/accounts/${id}`);
    console.log("çek", ck.s, "ledger", JSON.stringify((k.ledger || []).map(l => ({ kind: l.kind, origin: l.origin, credit: l.credit, debit: l.debit })).slice(0, 3)), "entries", (k.entries || []).length); const r = await e(id, { kind: "out", amount: "20000", date: "2026-11-05", expense: true, expenseCode: "salary" }); console.log("çek, işaretli", JSON.stringify(r.d.expenseWritten), await bak(id)); }
  { const id = await ac("Karışık"); await e(id, { kind: "in", amount: "50000", date: "2026-10-01" }); await e(id, { kind: "credit", amount: "3000", date: "2026-11-01" }); const r = await e(id, { kind: "out", amount: "12000", date: "2026-11-05", expense: true, expenseCode: "rent" }); console.log("alacak yaz + alınan, işaretli", JSON.stringify(r.d.expenseWritten), await bak(id));
    const i2 = await ac("Karışık 2"); await e(i2, { kind: "in", amount: "50000", date: "2026-10-01" }); await e(i2, { kind: "credit", amount: "3000", date: "2026-11-01" }); const u = await e(i2, { kind: "out", amount: "12000", date: "2026-11-05" }); const w = await c.put(`/api/workspace/accounts/${i2}/entries/${u.d.entryId}`, { cashForce: true, expense: true, expenseCode: "rent" }); console.log("sonradan işaretli", JSON.stringify(un(w).expenseWritten), await bak(i2)); }
} finally { await srv.close(); removeTestDir(root); }
