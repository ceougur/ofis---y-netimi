// (b) Güncellemeden sonra 2.5.3'te (t253-p1f-aday2) kartsız faturaya taksit kartı açılabiliyor mu? v2.5.2 verisi (a1: kartsız fatura + kilit altında iade) → a ile açılır →
// kilit kaldırılır → faturayı Düzenle ile taksitli yapma denemesi (kilitliyken ve kilitsizken). Yanıt kodu + gövde + faturanın kart bağı (ders 3).
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
const ROOTS = { a: "/home/user/ofis---y-netimi/.claude/worktrees/agent-ae25b07562bc51710", t: "/root/destek-ortam/dk-p1g/t" };
const NOW = "2027-02-15T10:00:00+03:00";
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const tmpRoot = process.env.TMPDIR || tmpdir();
mkdirSync(tmpRoot, { recursive: true });
for (const key of ["t", "a"]) {
  const mod = await import(pathToFileURL(path.join(ROOTS[key], "test", "guvenilirlik", "surumler.mjs")).href);
  const root = mkdtempSync(path.join(tmpRoot, `dkp1g-b-${key}-`));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const ac = async (version, run) => {
    const b = await mod.bootVersion(version, { ...dirs, now: NOW, integrityScan: false });
    try { return await run(await b.login(), b.app.store); } finally { await b.close(); }
  };
  try {
    const ids = await ac("v2.5.2", async api => {
      const C = (await api.post("/api/workspace/accounts", { name: "Kartsiz Duzenle", type: "customer", registeredOn: "2026-09-01" })).data.id;
      const f = (await api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true })).data;
      await api.put("/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true });
      await new Promise(r => setTimeout(r, 20));
      const line = (await api.get(`/api/workspace/invoices/${f.id}`)).data.lines[0].id;
      const r = await api.post("/api/workspace/invoices", { kind: "sale_return", accountId: C, originalId: f.id, issueDate: "2027-01-10", lines: [{ originLineId: line, qty: 1 }], payment: {}, force: true, cashForce: true });
      return { C, F: f.id, R: r.data.id, iade: r.status };
    });
    await ac(mod.CURRENT, async (api, store) => {
      const body = { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } }, force: true, cashForce: true };
      const kilitli = await api.post(`/api/workspace/invoices/${ids.F}/edit`, body);
      await api.put("/api/admin/period-lock", { lockedUntil: "", force: true });
      await new Promise(r => setTimeout(r, 20));
      const kilitsiz = await api.post(`/api/workspace/invoices/${ids.F}/edit`, body);
      const plan = await api.post("/api/workspace/plans", { name: "Elle", registeredOn: "2026-12-01", total: "600", accountId: ids.C, mode: "auto", count: "2", firstDue: "2027-02-01", invoiceId: ids.F });
      console.log(`[${key}] iade ${ids.iade}; Düzenle (kilitli): ${kilitli.status} ${JSON.stringify(kilitli.data).slice(0, 220)}`);
      console.log(`[${key}] Düzenle (kilit kaldırıldı): ${kilitsiz.status} ${JSON.stringify(kilitsiz.data).slice(0, 220)}`);
      console.log(`[${key}] kart açma (invoiceId ile): ${plan.status} ${JSON.stringify(plan.data).slice(0, 220)}`);
      console.log(`[${key}] faturanın kart bağı: '${store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", ids.F).p || ""}'; iade ödeme: ${store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", ids.R).j}`);
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}
