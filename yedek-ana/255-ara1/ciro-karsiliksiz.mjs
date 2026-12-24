// Geçen yıl alınıp ciro edilmiş çek, devirden SONRA karşılıksız dönüyor. Kullanım: node ciro-karsiliksiz.mjs <program kökü>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.argv[2];
const { startTestServer, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(KOK, "test/helpers.mjs")).href);
for (const devirli of [false, true]) for (const tur of ["cheque", "note"]) {
  const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "ck-"));
  const dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  let srv = await startTestServer({ ...dirs, now: { time: "2026-02-05", fixed: true } });
  let cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  const is = async (m, url, body) => { const r = m === "get" ? await cl.get(url) : await cl[m](url, body); return { s: r.status, d: r.data?.data ?? r.data }; };
  const ok = async (m, url, body) => { const r = await is(m, url, body); if (r.s >= 300) throw new Error(`${url} ${r.s} ${JSON.stringify(r.d).slice(0, 300)}`); return r.d; };
  const c = (await ok("post", "/api/workspace/accounts", { name: "Müşteri", type: "customer" })).id, t = (await ok("post", "/api/workspace/accounts", { name: "Tedarikçi", type: "supplier" })).id;
  await ok("post", `/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "10000", date: "2026-02-01" });
  await ok("post", `/api/workspace/accounts/${t}/entries`, { kind: "credit", amount: "10000", date: "2026-02-01" });
  const ck = (await ok("post", "/api/workspace/cheques", { direction: "in", instrument: tur, amount: "1400", accountId: c, issueDate: "2026-02-05", dueDate: "2027-01-10", serialNo: "C-1", bank: "Akbank", drawer: "Müşteri" })).id;
  srv.clock.set("2026-02-15");
  await ok("post", `/api/workspace/cheques/${ck}/actions`, { action: "endorse", date: "2026-02-15", accountId: t });
  if (devirli) {
    srv.clock.set("2027-01-04");
    const p = await ok("post", "/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
    let j; for (let i = 0; i < 900; i += 1) { j = await ok("get", `/api/admin/devir/preview/${p.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
    const u = await ok("post", "/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak", previewId: p.id });
    for (let i = 0; i < 1500; i += 1) { j = await ok("get", `/api/admin/devir/uygula/${u.id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 25)); }
    if (j.state !== "done") { console.log("devir", j.state, JSON.stringify(j.nedenler).slice(0, 300)); continue; }
    await srv.app.close(); srv = await startTestServer({ ...dirs, now: { time: "2027-01-12", fixed: true } }); cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  }
  srv.clock.set("2027-01-12");
  const r = await is("post", `/api/workspace/cheques/${ck}/actions`, { action: "bounce", date: "2027-01-12" });
  const bal = async id => (await ok("get", `/api/workspace/accounts/${id}`)).totals.balance;
  const led = await ok("get", "/api/workspace/ledger?to=2027-01-31");
  const m = Object.fromEntries((led.trial?.accounts || []).filter(a => ["101", "121", "120", "320"].includes(a.code)).map(a => [a.code, a.balance]));
  const mt = await ok("get", "/api/workspace/ledger/integrity");
  console.log(devirli ? "DEVİRLİ  " : "devirsiz ", tur, "karşılıksız:", r.s, r.s >= 300 ? String(r.d?.error || r.d?.message || "").slice(0, 200) : "", "· müşteri", await bal(c), "· tedarikçi", await bal(t), "· defter", JSON.stringify(m), "· Mutabakat", mt.ok);
  await srv.app.close(); rmSync(kok, { recursive: true, force: true });
}
