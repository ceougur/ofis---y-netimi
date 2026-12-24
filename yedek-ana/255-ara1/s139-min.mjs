// s139a'nın en küçük hâli: kilitli dönemi 2.4.9 kuralıyla donmuş dosya + açılış kaydı + Kural Farkı Düzeltme Fişi + Yıl Sonu Devri. Kullanım: node s139-min.mjs <program kökü>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const KOK = process.argv[2];
const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
const { startTestServer, ADMIN_PASSWORD, createClient } = await imp("test/helpers.mjs");
const { bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const CESIT = {
  cek: { ad: "açılış çeki", kur: async post => post("/api/workspace/cheques/import", { matrix: [["Yön", "Tür", "Seri No", "Banka", "Keşideci", "Tutar", "Vade", "Tarih"], ["Alınan", "Çek", "A-1", "Akbank", "Müşteri", "3.000,00", "01.03.2027", "01.01.2026"]], headerAt: 0, roles: { 0: "direction", 1: "instrument", 2: "serial", 3: "bank", 4: "drawer", 5: "amount", 6: "due", 7: "issue" }, fileName: "acilis.xlsx", post: false, direction: "in" }) },
  kasa: { ad: "Kasa açılışı", kur: async post => post("/api/workspace/cash/opening", { amount: "3000", date: "2026-01-01" }) },
  cari: { ad: "cari açılışı", kur: async (post, c, ac) => ac("Açılışlı", "3000") },
};
for (const [kod, v] of Object.entries(CESIT)) {
  const kok = mkdtempSync(path.join(process.env.TMPDIR || "/tmp", "s139-"));
  const dirs = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
  const eski = await bootVersion("v2.4.9", { ...dirs, now: { time: "2026-01-01", fixed: true } });
  let cl = createClient(eski.base);
  await cl.login("admin", ADMIN_PASSWORD);
  const post = async (url, body, m = "post") => { const r = await cl[m](url, body); const d = r.data?.data ?? r.data; if (r.status >= 300) throw new Error(`${kod} ${url} ${r.status} ${JSON.stringify(r.data).slice(0, 300)}`); return d; };
  const c = (await post("/api/workspace/accounts", { name: "Müşteri", type: "customer", similarOk: true, force: true })).id;
  await v.kur(post, c, async (name, openingBalance) => post("/api/workspace/accounts", { name, type: "customer", openingBalance, openingKind: "debt", registeredOn: "2026-01-01", similarOk: true, force: true }));
  eski.app.config.now.set("2026-04-10");
  await post(`/api/workspace/accounts/${c}/entries`, { kind: "debt", amount: "10000", date: "2026-04-10", note: "Satış", similarOk: true, force: true });
  eski.app.config.now.set("2026-12-15");
  await post("/api/admin/period-lock", { lockedUntil: "2026-11-30", force: true }, "put");
  await eski.app.close();
  const srv = await startTestServer({ ...dirs, now: { time: "2027-01-05", fixed: true } });
  cl = srv.client(); await cl.login("admin", ADMIN_PASSWORD);
  const get = async url => { const r = await cl.get(url); return r.data?.data ?? r.data; };
  for (let i = 0; i < 200; i += 1) { const k = await get("/api/workspace/ledger/lock"); if (!k.freeze?.pending && !k.freeze?.active) break; await new Promise(r => setTimeout(r, 50)); }
  const fark = await get("/api/admin/ledger/rule-diff-correction");
  console.log(`\n== ${v.ad}: kural farkı satırları`, JSON.stringify((fark.lines || []).map(l => [l.account, l.debit, l.credit])), "kilit", (await get("/api/workspace/ledger/lock")).lockedUntil);
  if ((fark.lines || []).length) { const r = await cl.post("/api/admin/ledger/rule-diff-correction", { requestId: "a".repeat(32), digest: fark.digest, confirm: true }); console.log("fiş", r.status, JSON.stringify(r.data).slice(0, 260)); }
  const on = await cl.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" });
  const oid = (on.data?.data ?? on.data).id; let is;
  for (let i = 0; i < 1200; i += 1) { is = await get(`/api/admin/devir/preview/${oid}`); if (is.state !== "running") break; await new Promise(r => setTimeout(r, 30)); }
  console.log("ön izleme", is.state, "durdurur", (is.result?.onDenetim?.durdurur || []).map(x => x.kod));
  const u = await cl.post("/api/admin/devir/uygula", { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak", previewId: oid });
  if (u.status !== 200) console.log("uygula RED", u.status, JSON.stringify(u.data).slice(0, 300));
  else { const id = (u.data?.data ?? u.data).id; let j; for (let i = 0; i < 2000; i += 1) { j = await get(`/api/admin/devir/uygula/${id}`); if (j.state !== "running") break; await new Promise(r => setTimeout(r, 30)); } console.log("DEVİR", j.state, (j.nedenler || []).map(x => `${x.kod}: ${String(x.metin || x.neOldu || "").slice(0, 330)}`)); }
  await srv.app.close(); rmSync(kok, { recursive: true, force: true });
}
