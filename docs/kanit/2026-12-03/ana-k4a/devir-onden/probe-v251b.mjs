// Ana oturum sondası (2) — 2.5.1 kullanıcısının olası durumu: v2.5.1'in GERÇEK kodu etkin Kural Farkı Düzeltme Fişi varken kilidi fişin DÜZELTTİĞİ günün ÖNCESİNE
// alırsa (2.5.1 bunu reddediyor mu?) yeni kod o veriyi açınca ne görür: kilit kartı, defterin 1–5 sınıfı farkı (baştan − karma; kilit4a testindeki tanım), devir ön izlemesi.
// MODE=eski (ROOT = v2.5.1) veriyi VERI'de bırakır; MODE=yeni (ROOT = sınama ağacı) VERI'nin kopyasını açar. Yalnız API + veri tabanı okuması.
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const { ROOT, MODE, VERI } = process.env;
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { CURRENT, bootVersion } = await imp("test/guvenilirlik/surumler.mjs");
const { readFixture, unpackFixture } = await imp("test/guvenilirlik/fikstur.mjs");
const NAME = "surum-2.4.9-s127";
const CORRECTION = "/api/admin/ledger/rule-diff-correction";
let seq = 0;
const rid = () => `ana-v251b-${MODE}-${process.pid}-${String(++seq).padStart(6, "0")}`;
const meta = readFixture(NAME);
const out = (...a) => console.log(...a);
let dataDir;
let backupDir;
if (MODE === "eski") {
  if (existsSync(VERI)) throw new Error(`VERI zaten var: ${VERI}`);
  const fixture = unpackFixture(NAME, { root: VERI });
  ({ dataDir, backupDir } = fixture);
} else {
  dataDir = path.join(VERI, "data");
  backupDir = path.join(VERI, "backups");
}
const server = await bootVersion(CURRENT, { dataDir, backupDir, maxCompanies: 10, now: { time: meta.now, fixed: true }, integrityScan: false });
const app = server.app;
await app.ledger.snapshots.runPending();
const api = await server.login();
const lockOf = () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "";
const active = () => app.store.all("SELECT v.id, v.year || '-' || v.no AS no, v.date FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id) ORDER BY v.date");
const codeOf = res => res.data?.code ?? res.data?.error?.code ?? "";
const short = value => JSON.stringify(value).slice(0, 360);
const lock = async value => {
  const res = await api.put("/api/admin/period-lock", { lockedUntil: value, force: true });
  await app.ledger.snapshots.runPending();
  out(`  PUT kilit ${value || "(kaldır)"}: ${res.status} ${codeOf(res)} → kilit ${lockOf() || "-"}${res.status >= 400 ? ` · ${short(res.data)}` : ""}`);
  return res;
};
const class15 = entries => {
  const m = new Map();
  for (const entry of entries) for (const line of entry.lines) if (/^[1-5]/.test(line.account)) m.set(line.account, (m.get(line.account) || 0) + line.debit - line.credit);
  return m;
};
const gap = () => {
  const karma = class15(app.ledger.book({}));
  const fresh = class15(app.ledger.build().filter(entry => !String(entry.id).startsWith("voucher")));
  const o = {};
  for (const key of new Set([...karma.keys(), ...fresh.keys()])) { const v = (fresh.get(key) || 0) - (karma.get(key) || 0); if (v) o[key] = v; }
  return o;
};
out(`MOD ${MODE} · kod ${ROOT} · TZ ${process.env.TZ || "-"} · kilit (başta) ${lockOf() || "-"} · etkin fiş ${JSON.stringify(active().map(row => `${row.no} ${row.date}`))}`);
if (MODE === "eski") {
  const view = (await api.get(CORRECTION)).data;
  const posted = await api.post(CORRECTION, { requestId: rid(), digest: view.digest, confirm: true });
  out(`1) [2.5.1] fiş: ${posted.status} · ${posted.data?.voucher?.date} · tutar ${view.totalMinor}`);
  out(`   [2.5.1] defter 1–5 farkı (fişten sonra): ${JSON.stringify(gap())}`);
  out("2) [2.5.1] kilidi fişin düzelttiği günün (31.12.2025) ÖNCESİNE al: 30.11.2025");
  await lock("2025-11-30");
  out(`   [2.5.1] defter 1–5 farkı: ${JSON.stringify(gap())} · etkin fiş ${JSON.stringify(active().map(row => `${row.no} ${row.date}`))}`);
  const view2 = (await api.get(CORRECTION)).data;
  out(`   [2.5.1] Kural Farkı ön izleme: disabled ${view2.disabled} ${view2.code || ""} · tarih ${view2.date} · tutar ${view2.totalMinor}`);
  await server.close().catch(() => {});
  out("bitti (veri bırakıldı)");
} else {
  out(`3) [yeni] defter 1–5 farkı (2.5.1'den gelen veri): ${JSON.stringify(gap())}`);
  const card = (await api.get("/api/workspace/ledger/lock")).data;
  out(`   [yeni] kilit kartı: kilit ${card.lockedUntil} · unlock ${short(card.unlock)}`);
  const view = (await api.get(CORRECTION)).data;
  out(`   [yeni] Kural Farkı ön izleme: disabled ${view.disabled} ${view.code || ""} · tarih ${view.date} · tutar ${view.totalMinor} · ${String(view.reason || "").slice(0, 200)}`);
  const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: "2025-12-31" });
  let job = null;
  for (let i = 0; started.status === 200 && i < 2400; i += 1) {
    job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
    if (job.state !== "running") break;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  const stop = job?.result?.onDenetim?.durdurur || [];
  out(`4) [yeni] devir ön izlemesi: ${started.status} · durum ${job?.state} · durdurur: ${stop.map(row => row.kod).join(", ") || "(yok)"}`);
  for (const row of stop.filter(item => String(item.kod).startsWith("kural-farki"))) {
    out(`    [${row.kod}] ${row.neOldu}`);
    (row.neYapmali || []).forEach((step, index) => out(`      adım ${index + 1}: ${step}`));
  }
  out("5) [yeni] kilidi yeniden fişin düzelttiği güne (31.12.2025) al");
  await lock("2025-12-31");
  out(`   [yeni] defter 1–5 farkı: ${JSON.stringify(gap())}`);
  await server.close().catch(() => {});
  out("bitti");
}
