// S7-B1 — 4. soru (KULLANICIYA ETKİSİ): sınıfın veri kopyası verilen kod ağacıyla ÜRETİM KİPİNDE (moneyStrict / gateVerify kapalı, eski kapı yolları kapalı — ders 14) açılır; gerçek
// isteklerle: Mutabakat Testi (yanıt kodu, başarısız denetimler, yönetim ekranının kırmızı / sarı cümlesinin kuralı — client/assets/admin.js loadIntegrity), Genel Bakış, integrity_log
// (taban / tarama = zil olayı), iki yazım (ilgisiz Kasa + aynı cariye tahsilat; kapı yolu app.integrity.stats()), Dönem Kilidi kaldır / yeniden koy, yedek, devir ön izlemesi (K verilirse).
// Kullanım: node etki.mjs --kod <ağaç> --veri <veri klasörü> --ad <etiket> [--now ISO (durağan)] [--k GGGG-AA-GG] --disari <json>
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const arg = name => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : "";
};
const ROOT = arg("--kod");
const VERI = arg("--veri");
const AD = arg("--ad");
const NOW = arg("--now");
const K = arg("--k");
const OUT = arg("--disari");
const { startTestServer, loginAdmin } = await import(pathToFileURL(path.join(ROOT, "test", "helpers.mjs")).href);
const root = mkdtempSync(path.join(tmpdir(), "s7b1-etki-"));
const dataDir = path.join(root, "data");
cpSync(VERI, dataDir, { recursive: true });
const out = { ad: AD, kod: ROOT, tz: process.env.TZ || "", adimlar: [] };
const step = (ad, value) => {
  out.adimlar.push({ ad, ...value });
  console.log(JSON.stringify({ ad, ...value }).slice(0, 600));
};
const unwrap = res => ({ status: res.status, data: res.data && typeof res.data === "object" && "ok" in res.data ? (res.data.ok ? res.data.data : res.data) : res.data });
const server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), moneyStrict: false, gateVerify: false, legacyCasePayments: false, legacyTableTransfer: false, ...(NOW ? { now: { time: NOW, fixed: true } } : {}) });
try {
  await server.app.context.ledger?.snapshots?.runPending?.();
  const client = await loginAdmin(server);
  const api = { get: async url => unwrap(await client.get(url)), post: async (url, body) => unwrap(await client.post(url, body)), put: async (url, body) => unwrap(await client.put(url, body)) };
  const store = server.app.store;
  const logs = () => store.all("SELECT at, action, summary FROM integrity_log ORDER BY at").map(row => `${row.action}: ${row.summary}`);
  const logStart = store.get("SELECT COUNT(*) AS n FROM integrity_log").n;
  const lock = server.app.context.period.lockedUntil();
  step("açılış", { kilit: lock, acilistaYeniGunluk: store.all("SELECT action, summary FROM integrity_log ORDER BY at").slice(0).filter((row, i, all) => i >= 0).slice(-3) });
  // Mutabakat Testi + yönetim ekranının cümle kuralı (admin.js loadIntegrity: notice ve ledger:rule-diff DIŞINDAKİ her başarısız denetim kırmızı 'sapma' cümlesine girer; yalnız
  // legacy ≥ count olanlar sarı 'eski sürümden kalan satır').
  const integ = await api.get("/api/workspace/ledger/integrity");
  const failures = integ.data?.failures || [];
  const red = failures.filter(item => !item.notice && item.code !== "ledger:rule-diff");
  const legacyOnly = item => item.legacy && item.legacy >= item.count;
  step("Mutabakat Testi", {
    status: integ.status,
    failures: failures.map(item => `${item.code}${item.severity ? `[${item.severity}]` : ""}${item.notice ? "[notice]" : ""} count=${item.count ?? ""} gate=${item.gateCount ?? ""} fark=${item.difference ?? ""}`),
    ekranCumlesi: !red.length ? "yeşil / sarı (sapma yok)" : red.every(legacyOnly) ? "sarı: eski sürümden kalan satır" : `KIRMIZI: Mutabakat: ${red.length} denetimde sapma var (${red.map(item => (legacyOnly(item) ? `${item.name} — eski sürümden kalan` : item.name)).join(", ")})`,
    yeniDenetim: failures.find(item => item.code === "party:accounts-at-lock") || null,
    yeniGunluk: store.all("SELECT action, summary FROM integrity_log ORDER BY at").slice(logStart),
  });
  // Genel Bakış (yalnız durum ve Mutabakat / sapma geçen alan var mı)
  const overview = await api.get("/api/workspace/overview");
  const text = JSON.stringify(overview.data || {});
  step("Genel Bakış", { status: overview.status, mutabakatGeciyor: /Mutabakat|sapma|accounts-at-lock|Kilit Günündeki/.test(text) });
  // Yazımlar: ilgisiz Kasa hareketi ve aynı cariye tahsilat (yeni denetimin carisi) — yanıt kodu + kapı yolu
  const party = failures.find(item => item.code === "party:accounts-at-lock")?.sample?.[0] || "";
  const accounts = (await api.get("/api/workspace/accounts?status=all")).data?.accounts || [];
  const target = accounts.find(row => party.includes(` ${row.name}:`)) || accounts[0];
  const today = server.app.context.period.today();
  const w1 = await api.post("/api/workspace/cash", { kind: "in", amount: "15", date: today, description: "S7-B1 ilgisiz yazım" });
  const g1 = server.app.integrity.stats().gate;
  step("yazım 1 (ilgisiz Kasa)", { status: w1.status, hata: w1.status === 200 ? "" : JSON.stringify(w1.data).slice(0, 300), kapi: g1 ? { path: g1.path, reason: g1.reason, rejected: g1.rejected, ms: Math.round(g1.ms) } : null });
  const w2 = target ? await api.post(`/api/workspace/accounts/${target.id}/entries`, { kind: "in", amount: "5", date: today, method: "cash", cashForce: true, similarOk: true }) : { status: "cari yok" };
  const g2 = server.app.integrity.stats().gate;
  step(`yazım 2 (aynı cariye tahsilat: ${target?.name || "-"})`, { status: w2.status, hata: w2.status === 200 ? "" : JSON.stringify(w2.data).slice(0, 300), kapi: g2 ? { path: g2.path, reason: g2.reason, rejected: g2.rejected, ms: Math.round(g2.ms) } : null });
  // Arka plan taraması (zil olayı = integrity.alert; günlük 'scan')
  const before = store.get("SELECT COUNT(*) AS n FROM integrity_log WHERE action = 'scan'").n;
  const published = [];
  const events = server.app.context.events;
  const orig = events?.publish;
  if (orig) events.publish = (type, payload, opts) => (published.push({ type, codes: (payload?.findings || []).map(item => item.code) }), orig.call(events, type, payload, opts));
  const scanned = await server.app.integrity.scanInBackground();
  step("arka plan taraması (yazımlardan sonra)", { bulgular: (scanned?.findings || []).map(item => item.code), yeniScanGunlugu: store.get("SELECT COUNT(*) AS n FROM integrity_log WHERE action = 'scan'").n - before, zil: published.filter(item => item.type === "integrity.alert") });
  // Dönem Kilidi: kaldır → yeniden koy (aynı gün) → Mutabakat Testi
  if (lock) {
    const off = await api.put("/api/admin/period-lock", { lockedUntil: "" });
    await server.app.context.ledger?.snapshots?.runPending?.();
    const on = await api.put("/api/admin/period-lock", { lockedUntil: lock });
    await server.app.context.ledger?.snapshots?.runPending?.();
    const again = await api.get("/api/workspace/ledger/integrity");
    step("Kilidi Kaldır → Yeniden Kilitle (aynı gün) → Mutabakat Testi", { kaldir: off.status, koy: on.status, hata: [off, on].filter(r => r.status !== 200).map(r => JSON.stringify(r.data).slice(0, 300)), failures: (again.data?.failures || []).map(item => `${item.code}${item.severity ? `[${item.severity}]` : ""} fark=${item.difference ?? ""}`), yeniDenetim: (again.data?.failures || []).find(item => item.code === "party:accounts-at-lock")?.sample || null, zil: published.filter(item => item.type === "integrity.alert"), sonGunluk: logs().slice(-2) });
  }
  // Yedek
  const backup = await api.post("/api/admin/backups", {});
  step("yedek", { status: backup.status, hata: backup.status === 200 ? "" : JSON.stringify(backup.data).slice(0, 300) });
  // Devir ön izlemesi (K verilirse)
  if (K) {
    const started = await api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K, option: "borc-alacak" });
    let job = null;
    if (started.status === 200) {
      for (let i = 0; i < 4800; i += 1) {
        job = (await api.get(`/api/admin/devir/preview/${started.data.id}`)).data;
        if (job?.state !== "running") break;
        await new Promise(resolve => setTimeout(resolve, 25));
      }
    }
    const pre = job?.result?.preflight || job?.result?.onDenetim || {};
    step(`devir ön izlemesi (K ${K})`, { baslat: started.status, red: started.status === 200 ? "" : JSON.stringify(started.data).slice(0, 400), durum: job?.state, durdurur: (pre.durdurur || []).map(item => ({ kod: item.kod, baslik: item.baslik, neOldu: item.neOldu, neden: item.neden, neYapmali: item.neYapmali })), uyarir: (pre.uyarir || pre.uyarilar || []).map(item => ({ kod: item.kod, baslik: item.baslik, neOldu: item.neOldu })), hata: job?.error ? JSON.stringify(job.error).slice(0, 600) : "" });
  }
} catch (error) {
  step("HATA", { message: String(error?.stack || error).slice(0, 1200) });
  process.exitCode = 1;
} finally {
  await server.close();
  if (OUT) {
    mkdirSync(path.dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify(out, null, 1));
  }
}
