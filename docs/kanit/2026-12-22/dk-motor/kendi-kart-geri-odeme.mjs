// KAPSAM DIŞI (farktan önce de vardı — k8Left bu farkta değişmedi): tamamı tahsil edilmiş kendi kartı → kilit varken iade 300 → karttan 600 geri ödeme. Motor (k8Left) ↔ program.
import { mkdtempSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os"; import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { CURRENT, bootVersion } = await import(pathToFileURL(path.resolve("test/guvenilirlik/surumler.mjs")).href);
const { k8Left } = await import(pathToFileURL(path.resolve("test/mutabakat/motor.mjs")).href);
const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "kg-"));
const a = await bootVersion(CURRENT, { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups"), now: "2027-02-15T07:00:00+03:00", integrityScan: false });
const api = await a.login();
const ok = async (n, pr) => { const r = await pr; if (r.status > 299) throw new Error(`${n}: ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); await new Promise(x => setTimeout(x, 8)); return r.data?.data ?? r.data; };
try {
  const C = (await ok("cari", api.post("/api/workspace/accounts", { name: "KG", type: "customer", registeredOn: "2026-09-01" }))).id;
  const f = await ok("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true }));
  const fd = await ok("f", api.get(`/api/workspace/invoices/${f.id}`)); const K = f.planId || f.plan?.id || fd.planId;
  const hareket = (kind, t, g) => api.post(`/api/workspace/plans/${K}/entries`, { kind, amount: String(t), method: "bank", date: g, similarOk: true, cashForce: true, negativeOk: true });
  await ok("tahsilat", hareket("in", 900, "2026-12-10"));
  await ok("kilit", api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }));
  await ok("iade", api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-20", lines: [{ originLineId: fd.lines[0].id, qty: 1 }], payment: {}, force: true, cashForce: true }));
  await ok("geri ödeme", hareket("out", 600, "2027-01-25"));
  const t = (await ok("p", api.get(`/api/workspace/plans/${K}`))).totals; const b = (await ok("c", api.get(`/api/workspace/accounts/${C}`))).totals.balance;
  const own = k8Left({ invoiceId: "F", total: t.total * 100, paid: t.ownPaid * 100 }, [{ kind: "sale_return", status: "issued", originalId: "F", tryPayable: 30000, lockKept: true, cashRows: [] }]) / 100;
  const r = await hareket("in", 500, "2027-02-01");
  console.log(`toplam ${t.total} ödenen ${t.ownPaid} · bakiye ${b} · program SINIR ${t.collectLeft ?? t.ownRemaining} görünen ${t.queueRemaining} · motor sınırı ${own} · 500 → program ${r.status} ${r.data?.code || r.code || ""}, motor ${500 > own ? "plan-overpay" : "kabul"} bekler`);
} finally { await a.close(); rmSync(root, { recursive: true, force: true }); }
process.exit(0);
