// (5) iki etkin düzeltme fişi (31.10 ve 30.12'yi düzelten): oturum / çalışma yılı ret iletileri, programın kendi kilit rehberinden (gerçek dosya, ikinci fiş programın fiş hizmetiyle).
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { K, NOW, AGAC, boot, must, kapat, servers } from "./ortak.mjs";
const { createLockGuide } = await import(`${AGAC}/server/lib/lock-guide.mjs`);
const kok = mkdtempSync(path.join(process.env.TMPDIR, "iki-")); const dataDir = path.join(kok, "data"); mkdirSync(dataDir, { recursive: true });
writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(AGAC, "test/fixtures/d4a13-dka611/v249-251.sqlite.gz"))));
const s = await boot({ dataDir, backupDir: path.join(kok, "b"), now: NOW }); servers.push(s.server);
const L = s.server.app.context.ledger; const kilit = async g => { await must("k", s.api.put("/api/admin/period-lock", { lockedUntil: g })); await L.snapshots.runPending(); };
await kilit("2026-10-31");
const u = { id: "admin", display_name: "Admin" };
const KF = "/api/admin/ledger/rule-diff-correction"; const v = await must("kf", s.api.get(KF)); const satir = (v.lines || []);
console.log("31.10 kilidinde kural farkı satırı", satir.length, v.reason);
if (!v.disabled) await must("fiş A", s.api.post(KF, { requestId: "dk-msuxb-iki-000001", digest: v.digest, confirm: true }));
else L.vouchers.post(u, { type: "rule-diff-correction", journalClass: "normal", date: "2026-11-01", description: "A", source: "rule-diff", requestKey: "dk:iki:1", lines: [{ account: "689", debit: 100, credit: 0 }, { account: "679", debit: 0, credit: 100 }] });
await kilit("2026-12-30"); const w = await must("kf", s.api.get(KF)); console.log("30.12", w.disabled, w.reason);
if (!w.disabled) await must("fiş B", s.api.post(KF, { requestId: "dk-msuxb-iki-000002", digest: w.digest, confirm: true }));
else L.vouchers.post(u, { type: "rule-diff-correction", journalClass: "normal", date: K, description: "B", source: "rule-diff", requestKey: "dk:iki:2", lines: v.lines.map(l => ({ account: l.account, sub: l.sub || "", debit: l.debit, credit: l.credit })) });
await kilit(K);
for (const previous of [K, "2026-12-30"]) for (const t of ["2026-11-15", "2026-10-15", ""]) { if (t && t >= previous) continue; const g = createLockGuide({ store: s.store, previous, oturum: true }).unlock(t); console.log(`--- kilit ${previous} → '${t}':`, g ? `${g.fisler.length} fiş, enErken ${g.enErken}\n${g.metin}` : "serbest"); }
await kapat(); process.exit(0);
