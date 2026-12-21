// (5)+(1): 2.4.9 → 2.5.1 gerçek dosyası (001), etkin Kural Farkı Düzeltme Fişi. MOD: ileti (çalışma yılı iletileri + oturum iletileri dökümü) | bitir (kilit fişin gününe → düzelt → K → Bitir) | kahin (aynı adımlar devirden önce)
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { K, NOW, AGAC, boot, restart, takas, must, yenileBaslat, bitir, donmus, raporlar, acilislar, liveOf, arsivOf, kapat, servers, ROOT, read, nedenMetni } from "./ortak.mjs";
const { previewOf } = await import(`${AGAC}/test/fixtures/devir-d4b1-ortak.mjs`);
const mod = process.argv[2];
const kok = mkdtempSync(path.join(process.env.TMPDIR, "fis-")); const dataDir = path.join(kok, "data"); mkdirSync(dataDir, { recursive: true });
writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(AGAC, "test/fixtures/d4a13-dka611/v249-251.sqlite.gz"))));
let s = null; const izle = n => { servers.push(n.server); s = Object.assign(n, { company: ROOT }); };
const dondur = () => s.server.app.context.ledger.snapshots.runPending();
const kilitle = async g => { const r = await s.api.put("/api/admin/period-lock", { lockedUntil: g }); await dondur(); return r; };
const D = "/api/admin/ledger/rule-diff-correction"; let n = 0; const rid = () => `dk-msuxb-${process.pid}-${String(n += 1).padStart(6, "0")}`;
const fisYaz = async () => { const v = await must("kf", s.api.get(D)); if (v.disabled) return { hata: v.reason }; return (await must("fiş", s.api.post(D, { requestId: rid(), digest: v.digest, confirm: true }))).voucher; };
izle(await boot({ dataDir, backupDir: path.join(kok, "backups"), now: NOW })); await dondur();
await kilitle(K); await kilitle("2026-12-30"); const fis = await fisYaz(); await kilitle(K);
const cari = read(liveOf(s), "SELECT id FROM accounts ORDER BY rowid LIMIT 1")[0].id;
const sil = v => JSON.stringify(v, (k, x) => (/^(id|digest|requestId)$/.test(k) ? undefined : x), 1);
if (mod === "ileti") {
  const out = {};
  for (const g of ["2026-12-29", "2026-12-19", "2026-06-30", ""]) out[`put ${g}`] = await (async () => { const r = await s.api.put("/api/admin/period-lock", { lockedUntil: g }); return { status: r.status, data: r.data }; })();
  out.lock = (await s.api.get("/api/workspace/ledger/lock")).data;
  out.kural = (await s.api.get(D)).data;
  out.denetim = (await previewOf(s.api, { company: ROOT })).result.onDenetim;
  writeFileSync(process.env.CIKTI, sil(out)); console.log("çalışma yılı döküm bayt", sil(out).length, "fiş", fis.date);
}
const DUZ = [["2026-12-30"], K];
const isle = async (u) => {
  const w = async (l, q) => { const r = await q; console.log("  ", l, r.status, r.status === 200 ? (r.data.freeze ? JSON.stringify(r.data.freeze.pending) : "") : r.data.error); return r; };
  await w("kilit 30.12", s.api.put(u("/api/admin/period-lock"), { lockedUntil: "2026-12-30" }));
  await w("31.12 borç 10", s.api.post(u(`/api/workspace/accounts/${cari}/entries`), { kind: "debt", amount: "10", date: K, note: "Geç gelen", similarOk: true }));
  await w("kilit K", s.api.put(u("/api/admin/period-lock"), { lockedUntil: K }));
};
if (mod === "kahin") { await isle(p => p); await dondur(); }
if (mod !== "ileti") {
  const d = await takas(s.api, { company: ROOT }); console.log("devir", d.job.state, nedenMetni(d.job).slice(0, 500)); izle(await restart(s));
}
if (mod === "bitir") {
  const job = await yenileBaslat(s.api, ROOT);
  const u = p => `${p}?hofCompany=${ROOT}&hofArchive=2026&yenile=${job.id}`;
  const goster = async g => { const r = await s.api.put(u("/api/admin/period-lock"), { lockedUntil: g }); console.log(`--- oturum PUT '${g}' → ${r.status} ${r.data.code || r.data.lockedUntil}\n${r.data.error || ""}\n  enErken ${r.data.enErken} adimlar ${JSON.stringify((r.data.adimlar || []).map(a => a.tur + (a.gun || "")))} nereye ${JSON.stringify(r.data.ileti?.nereye)}`); };
  await goster("2026-12-19"); await goster("2026-12-29"); await goster("");
  await goster("2026-12-30"); await goster("2026-12-19"); await goster("");
  await isle(u);
  const lk = (await s.api.get(u("/api/workspace/ledger/lock"))).data; console.log("oturum kilit görünümü", JSON.stringify(lk.unlock), lk.lockedUntil, lk.frozenThrough);
  const r = await bitir(s.api, job); console.log("Bitir", r.state, nedenMetni(r).slice(0, 900)); izle(await restart(s));
}
if (mod !== "ileti") {
  const q = (e = "") => p => `${p}${e ? `${p.includes("?") ? "&" : "?"}${e}` : ""}`;
  const out = { acilis: acilislar(liveOf(s)), arsiv: donmus(arsivOf(s)).satir, arsivRap: await raporlar(s.api, q("hofArchive=2026"), ["2026-12-30", K]), yeni: await raporlar(s.api, q(), ["2027-01-05"]) };
  writeFileSync(process.env.CIKTI, sil(out)); console.log("mutabakat yeni", JSON.stringify(out.yeni.mutabakat), "arşiv", JSON.stringify(out.arsivRap.mutabakat));
}
await kapat(); process.exit(0);
