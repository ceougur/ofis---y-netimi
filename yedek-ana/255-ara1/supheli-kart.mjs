// Tamamı şüpheliye alınmış borcun taksit kartı: devirden önce ve sonra ekranın okuduğu sayılar aynı mı? KOK=<ağaç>
import path from "node:path"; import { pathToFileURL } from "node:url"; import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os";
const R = process.env.KOK; const { startTestServer, loginAdmin, removeTestDir } = await import(pathToFileURL(path.join(R, "test/helpers.mjs")).href);
const root = mkdtempSync(path.join(tmpdir(), "sk-")); const srv = await startTestServer({ dataDir: path.join(root, "d"), backupDir: path.join(root, "b"), now: { time: "2027-01-10T12:00:00", fixed: true } });
const un = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);
try {
  const c = await loginAdmin(srv); const g = async u => un(await c.get(u)); const p = async (u, b) => { const r = await c.post(u, b); return { s: r.status, d: un(r) }; };
  const id = (await p("/api/workspace/accounts", { name: "Davalık Müşteri", type: "customer", registeredOn: "2026-01-01" })).d.id;
  const f = await p("/api/workspace/invoices", { kind: "sale", accountId: id, issueDate: "2026-03-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: "1000", vatRate: 20 }], payment: { rest: "installments", installments: { count: 1, firstDue: "2026-05-01", everyMonths: 1 } }, force: true });
  const s = await p(`/api/workspace/accounts/${id}/doubtful`, { amount: "1200", date: "2026-06-01", reason: "other", note: "Dava" });
  const oku = async () => { const k = await g(`/api/workspace/accounts/${id}`); const l = await g("/api/workspace/plans?status=all").catch(() => null); const kart = (l?.plans || l?.items || l || []).filter?.(x => x.accountId === id || /Davalık/.test(x.name || "")) || []; const pl = kart[0] ? await g(`/api/workspace/plans/${kart[0].id}`) : null;
    return { bakiye: k.balance ?? k.account?.balance, gecikmis: k.overdue ?? k.account?.overdue, supheli: k.doubtful?.open ?? k.account?.doubtfulOpen, kart: pl ? { kalan: pl.totals?.remaining, durum: pl.status, taksit: (pl.items || []).map(i => [i.dueDate, i.amount, i.remaining ?? i.left, i.status]) } : null }; };
  console.log("satış", f.s, "şüpheli", s.s); console.log("DEVİRDEN ÖNCE", JSON.stringify(await oku()));
  const uc = await g("/api/workspace/devir").catch(() => null); console.log("devir uçları:", JSON.stringify(uc).slice(0, 200));
} finally { await srv.close(); removeTestDir(root); }
