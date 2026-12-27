// Aynı kişiye geçen yıl satış 400 ve ondan alış 150 (ikisi de açık, mahsup edilmemiş); devirli ↔ devirsiz. Kullanım: node karsi-yon.mjs <program kökü>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.argv[2], OKU = process.argv[3] || KOK;
const { startTestServer, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href); const O = await import(pathToFileURL(path.join(OKU, "test/helpers.mjs")).href);
for (const devirli of [true]) {
  const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "ky-"));
  const dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  let srv = await startTestServer({ ...dirs, now: { time: "2026-12-05", fixed: true } });
  let cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  const ok = async (m, url, body) => { const r = m === "get" ? await cl.get(url) : await cl[m](url, body); if (r.status >= 300) throw new Error(`${url} ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
  const c = (await ok("post", "/api/workspace/accounts", { name: "Komşu Ticaret", type: "customer" })).id;
  const L = (t) => [{ name: "Hizmet", qty: 1, unitPrice: String(t), vatRate: 0, exemptionCode: "351" }];
  await ok("post", "/api/workspace/invoices", { kind: "sale", accountId: c, issueDate: "2026-12-05", lines: L(4000), payment: { cash: [], rest: "open", dueDate: "2026-12-20" }, force: true });
  srv.clock.set("2026-12-10");
  await ok("post", "/api/workspace/invoices", { kind: "purchase", scenario: "expense_purchase", accountId: c, number: "A-1", issueDate: "2026-12-10", lines: L(1500), payment: { cash: [], rest: "open", dueDate: "2027-03-31" }, force: true });
  if (devirli) {
    srv.clock.set("2027-01-04");
    const o = await ok("post", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
    let j; for (let i = 0; i < 900; i += 1) { j = await ok("get", `/api/admin/devir/preview/${o.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
    const u = await ok("post", "/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak", previewId: o.id });
    for (let i = 0; i < 1500; i += 1) { j = await ok("get", `/api/admin/devir/uygula/${u.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
    await srv.app.close(); srv = await O.startTestServer({ ...dirs, now: { time: "2027-01-12", fixed: true } }); cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  }
  srv.clock.set("2027-01-12");
  if (process.argv[4]) await ok("post", `/api/workspace/accounts/${c}/entries`, { kind: "in", amount: process.argv[4], method: "cash", date: "2027-01-12" }).catch(e => console.log("tahsilat", e.message.slice(0, 200)));
  const a = await ok("get", `/api/workspace/accounts/${c}`), af = await ok("get", "/api/workspace/report-center/acik-faturalar"), ya = await ok("get", "/api/workspace/report-center/yaslandirma").catch(e => ({ rows: [e.message.slice(0, 120)] }));
  console.log(devirli ? "DEVİRLİ " : "devirsiz", "bakiye", a.totals.balance, "gecikmiş", a.totals.overdueDebt); console.log("   Açık Faturalar", JSON.stringify(af.headers), JSON.stringify(af.rows), JSON.stringify(af.footer), JSON.stringify(af.summary)); { const db = new (await import("node:sqlite")).DatabaseSync(srv.app.config.dbPath, { readOnly: true }); console.log("   satır", JSON.stringify(db.prepare("SELECT id, kind, amount FROM account_entries").all().map(r => [r.id.slice(0, 40), r.kind, r.amount])), "geçmiş", JSON.stringify(db.prepare("SELECT substr(data,1,instr(data,'|')) h FROM devir_history").all())); db.close(); } console.log("   ekstre", JSON.stringify((a.ledger || []).map(l => [l.date, l.label, l.note, l.debit, l.credit])));
  await srv.app.close(); rmSync(kok, { recursive: true, force: true });
}
