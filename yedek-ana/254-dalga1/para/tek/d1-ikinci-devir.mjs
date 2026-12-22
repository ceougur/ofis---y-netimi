// İkinci devirden sonra eski sürümün satırı dosyada neden duruyor? (v2.5.3 devri → bugünkü sürümle 2027 devri)
import { mkdtempSync } from "node:fs"; import path from "node:path";
const R = process.env.KOK; const f = p => import(path.join(R, "test", p));
const { boot } = await f("banka-210-ortak.mjs");
const { previewOf } = await f("fixtures/devir-d4b1-ortak.mjs"); const { waitJob } = await f("fixtures/devir-d4b2-ortak.mjs"); const { liveOf } = await f("fixtures/devir-d4c1-ortak.mjs");
const { acik, islemler, saat } = await f("fixtures/para-254-ortak.mjs"); const { bootVersion } = await f("guvenilirlik/surumler.mjs");
const kok = mkdtempSync(path.join(process.env.TMPDIR, "ikinci-")); const dizin = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups") };
const devret = async (api, company, cutoff) => { const pr = await previewOf(api, { company, cutoff }); const st = await api.post("/api/admin/devir/uygula", { company, cutoff, option: "borc-alacak", previewId: pr.id }); const job = await waitJob(api, st.data.id); console.log(cutoff, st.status, job.state, JSON.stringify(job.nedenler || "").slice(0, 300)); return pr.result.plan; };
const s = saat("2026-01-02"); const eski = await bootVersion(process.env.SURUM || "v2.5.3", { ...dizin, now: s.now, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
let C;
try { const api = await eski.login(); const p = islemler(api, "sirket-001"); C = await p.cari("N1"); s.gun("2026-06-01"); await p.fatura(C, "2026-06-01", 36, acik, { fiyat: 100, vade: "2026-07-01" }); s.gun("2026-06-15"); await p.fatura(C, "2026-06-15", 24, acik, { fiyat: 100, vade: "2026-08-01" }); s.gun("2026-12-20"); await p.supheli(C, 6000, "2026-12-20"); s.gun("2027-01-05"); await devret(api, "sirket-001", "2026-12-31"); } finally { await eski.close(); }
const y = saat("2027-01-06"); const side = await boot({ ...dizin, now: y.now });
const dok = () => { for (const r of rd(liveOf(side, "sirket-001"), "SELECT id, kind, amount, date, due_date AS vade, devir_run AS run, note FROM account_entries ORDER BY rowid")) console.log("  ", JSON.stringify(r)); };
const { read: rd } = await f("fixtures/d4c2-yenile-ortak.mjs");
try { console.log("— ilk devirden sonra"); dok(); y.gun("2028-01-05"); const plan = await devret(side.api, "sirket-001", "2027-12-31"); console.log(JSON.stringify(plan.newYear.supheli).slice(0, 900)); console.log("— ikinci devirden sonra"); dok(); console.log("yol", liveOf(side, "sirket-001")); const { execSync } = await import("node:child_process"); console.log(execSync(`cd ${kok} && find . -name "*.sqlite*" -printf "%p %s %TT\\n" | sort | cut -c1-150`).toString()); console.log(JSON.stringify((await side.api.get("/api/workspace/ledger/lock?company=sirket-001")).data).slice(0,500)); console.log(JSON.stringify((await side.api.get("/api/companies")).data).slice(0,600)); } finally { await side.server.close(); }
