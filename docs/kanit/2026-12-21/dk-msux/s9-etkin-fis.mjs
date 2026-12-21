// (1)(4): GERÇEK 2.4.9→2.5.1 dosyası (depodaki test/fixtures/d4a13-dka611) — etkin Kural Farkı Düzeltme Fişi olan ve yıl sonuna kilitli dosyada devir → oturumda kilit geriye.
import { gunzipSync } from "node:zlib"; import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs"; import path from "node:path"; import { tmpdir } from "node:os";
import { ROOT, boot, K, NOW, istemci, lockOf, liveOf, must, previewOf, read, restart, takas, yenileBaslat, nedenler } from "./ort.mjs";
const kok = mkdtempSync(path.join(tmpdir(), "dk-msux-fis-")); const dataDir = path.join(kok, "data"); mkdirSync(dataDir, { recursive: true });
writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(ROOT, "test/fixtures/d4a13-dka611/v249-251.sqlite.gz"))));
let s = await boot({ dataDir, backupDir: path.join(kok, "backups"), now: NOW }); s.company = "sirket-001"; const w = istemci(s);
await s.app.context.ledger.snapshots.runPending(); console.log("dosyanın kilidi", lockOf(liveOf(s, s.company)));
const KIP = process.argv[2] || "kasim"; const GEC = KIP === "k31" ? "2026-12-20" : "2026-11-15"; const ONCE = KIP === "k31" ? "2026-12-19" : "2026-11-14"; console.log("KİP", KIP);
if (KIP === "k31") { await w.kilit(K); await s.app.context.ledger.snapshots.runPending(); }
const fis = async () => { const v = await must("ön izleme", s.api.get("/api/admin/ledger/rule-diff-correction")); if (v.disabled) return console.log("fiş pasif:", v.reason); const p = await must("fiş", s.api.post("/api/admin/ledger/rule-diff-correction", { requestId: `dk-msux-fis-${Date.now()}`, digest: v.digest, confirm: true })); console.log("fiş", p.voucher.no, p.voucher.date, v.totalMinor); return p.voucher; };
let p = await previewOf(s.api, { company: s.company }); console.log("ön denetim:", p.result.onDenetim.durdurur.map(x => [x.kod, x.neYapmali]));
if (p.result.onDenetim.durdurur.some(x => x.kod === "kural-farki-kilit")) { await w.kilit("2026-12-30"); await fis(); await w.kilit(K); } else if (p.result.onDenetim.durdurur.length) { await fis(); if (lockOf(liveOf(s, s.company)) !== K) await w.kilit(K); }
await s.app.context.ledger.snapshots.runPending(); p = await previewOf(s.api, { company: s.company }); console.log("ön denetim 2:", p.result.onDenetim.durdurur.map(x => x.kod), "kilit", lockOf(liveOf(s, s.company)));
{ const f0 = (await s.api.get("/api/admin/ledger/vouchers?type=rule-diff-correction")).data.vouchers[0]; const r = await s.api.put("/api/admin/period-lock", { lockedUntil: ONCE }); console.log(`DEVİRDEN ÖNCE kilit ${ONCE}:`, r.status, r.data.code, r.data.ileti?.neYapmali, "→ Ters Kaydet devirden önce çalışma yılında açık (POST /api/admin/ledger/vouchers/:id/reverse; fiş", f0?.date, ")"); }
const d = await takas(s.api, { company: s.company }); console.log("devir", d.job.state, nedenler(d.job)); s = await restart(s); s.company = "sirket-001";
const job = await yenileBaslat(s.api, s.company); const c = istemci(s, job);
const cari = read(liveOf(s, s.company), "SELECT id FROM accounts LIMIT 1")[0].id;
const red = await s.api.post(c.u(`/api/workspace/accounts/${cari}/entries`), { kind: "debt", amount: "10", date: GEC, note: "geç", similarOk: true }); console.log(`${GEC} kaydı:`, red.status, red.data.code, "\n  adımlar:", red.data.ileti?.neYapmali);
for (const g of [ONCE]) { const r = await s.api.put(c.u("/api/admin/period-lock"), { lockedUntil: g }); console.log(`oturumda kilit ${g}:`, r.status, r.data.code || "", "\n  başlık:", r.data.ileti?.baslik, "\n  adımlar:", r.data.ileti?.neYapmali, "\n  nereye:", r.data.ileti?.nereye); }
const v = read(liveOf(s, s.company), "SELECT 1 AS x"); const g = await s.api.get(c.u("/api/admin/ledger/vouchers?type=rule-diff-correction")); const f = g.data?.vouchers?.[0]; console.log("oturumda fişler", g.status, g.data?.vouchers?.map(x => [x.no, x.date, x.status]));
if (f) { const r = await s.api.post(c.u(`/api/admin/ledger/vouchers/${f.id}/reverse`), { requestId: "dk-msux-ters-00001", date: f.date }); console.log("adım 1 (Ters Kaydet) oturumda:", r.status, r.data.code, r.data.error); }
{ const r = await s.api.post(c.u("/api/admin/ledger/rule-diff-correction"), { requestId: "dk-msux-yeni-0001", digest: "x", confirm: true }); console.log("Kural Farkı fişi oturumda:", r.status, r.data.code); }
await s.server.app.close(); rmSync(kok, { recursive: true, force: true }); process.exit(0);
