// 2.5.6 soru 1 (26.12.2026, ana oturum): Kasım / Aralık satış 400 + alış 150; yıl açık, kilitli ve devirli hâlde Açık Faturalar ile gecikmiş. node kilitli.mjs <program kopyası> acik,kilitli,devirli
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.argv[2];
const { startTestServer, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
for (const hal of (process.argv[3]||"acik,kilitli,devirli").split(",")) { const devirli = hal === "devirli", kilitli = hal !== "acik";
  const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "ky-"));
  const dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  let srv = await startTestServer({ ...dirs, now: { time: "2026-12-05", fixed: true } });
  let cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  const ok = async (m, url, body) => { const r = m === "get" ? await cl.get(url) : await cl[m](url, body); if (r.status >= 300) throw new Error(`${url} ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return r.data?.data ?? r.data; };
  const c = (await ok("post", "/api/workspace/accounts", { name: "Komşu Ticaret", type: "customer" })).id;
  const L = (t) => [{ name: "Hizmet", qty: 1, unitPrice: String(t), vatRate: 0, exemptionCode: "351" }];
  await ok("post", "/api/workspace/invoices", { kind: "sale", accountId: c, issueDate: "2026-12-05", lines: L(400), payment: { cash: [], rest: "open", dueDate: "2026-12-20" }, force: true });
  srv.clock.set("2026-12-10");
  await ok("post", "/api/workspace/invoices", { kind: "purchase", scenario: "expense_purchase", accountId: c, number: "A-1", issueDate: "2026-12-10", lines: L(150), payment: { cash: [], rest: "open", dueDate: "2027-03-31" }, force: true });
  if (kilitli) { srv.clock.set("2027-01-02"); await ok("put", "/api/admin/period-lock", { lockedUntil: "2026-12-31", force: true }); }
  if (devirli) {
    srv.clock.set("2027-01-04");
    const o = await ok("post", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
    let j; for (let i = 0; i < 900; i += 1) { j = await ok("get", `/api/admin/devir/preview/${o.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
    const u = await ok("post", "/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak", previewId: o.id });
    for (let i = 0; i < 1500; i += 1) { j = await ok("get", `/api/admin/devir/uygula/${u.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
    await srv.app.close(); srv = await startTestServer({ ...dirs, now: { time: "2027-01-12", fixed: true } }); cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  }
  srv.clock.set("2027-01-12");
  const goster = async ad => { const a = await ok("get", `/api/workspace/accounts/${c}`), af = await ok("get", "/api/workspace/report-center/acik-faturalar"); console.log(hal, "|", ad, "| bakiye", a.totals.balance, "gecikmiş", a.totals.overdueDebt, "| Açık Faturalar", JSON.stringify(af.rows)); };
  await goster("yalnız Aralık kayıtları");
  const s2 = await ok("post", "/api/workspace/invoices", { kind: "sale", accountId: c, issueDate: "2027-01-10", lines: L(300), payment: { cash: [], rest: "open", dueDate: "2027-01-30" }, force: true });
  await goster("Ocak satışı 300");
  await srv.app.close(); rmSync(kok, { recursive: true, force: true });
}
