// D4a TUR 6 devirsiz eşdeğerlik + hız (TUR 5'in olc-esdeger.mjs'inden; bu turun değiştirdiği okuma yolları eklendi — KDV Özeti, stok raporları, Cari Listesi, Vade Takip,
// cari kartları, Cari Bazında / Taksit Tahsilatları): bu turun değiştirdiği okuma yollarının yanıtı (zaman alanları hariç sha256) ve süresi (ms; her yol 1 soğuk + 3 sıcak).
// Yollar: Ana Defter (tam / 2026), Mutabakat, türetme (süzgeçsiz / 40 cari / 40 evrak), Şüpheli Alacaklar raporu, şüpheli kaydı olan carilerin kartı + şüpheli listesi,
// evrak listesi + 40 evrak kartı, Banka Genel Bakış, Hesabı Atanmamış Eski Hareketler, 519 beklenen (ledger-opening). Olay döngüsü en çok (perf_hooks).
// Kullanım: OLCUM_PAROLA=… node olc-esdeger.mjs <kod kökü> <veri kopyası> <şimdi> <çıktı.json>
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const [root, dir, nowText, out] = process.argv.slice(2);
const PASS = process.env.OLCUM_PAROLA;
const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
const { createApp } = await imp("server/app.mjs");
const { createClient } = await imp("test/helpers.mjs");
const { registerLedgerRoutes } = await imp("server/routes/ledger.mjs");
const { createRouter } = await imp("server/lib/router.mjs");
const { createPeriod } = await imp("server/lib/period.mjs");
const { createClock } = await imp("server/lib/clock.mjs");
const openStart = performance.now();
const app = createApp({
  dataDir: path.join(dir, "data"), backupDir: path.join(dir, "backups"), logLevel: "silent", scheduleBackups: false,
  env: { HUKUK_ADMIN_PASSWORD: PASS, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "0123456789abcdef0123456789abcdef" },
  startLicenseTimers: false, integrityScan: false, analysisWorker: false, now: nowText, moneyStrict: false,
});
const { port } = await app.listen(0, "127.0.0.1");
const acilisMs = Math.round(performance.now() - openStart); // açılış (göçler dahil — temiz-100k şema 45: eski kod 46–59, yeni kod 46–63)
const client = createClient(`http://127.0.0.1:${port}`);
if ((await client.login("admin", PASS)).status !== 200) throw new Error("giriş");
const TIME = new Set(["durationMs", "ms", "at", "checkedAt", "generatedAt", "elapsedMs", "startedAt", "finishedAt", "log"]);
const strip = value => (Array.isArray(value) ? value.map(strip) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k]) => !TIME.has(k)).map(([k, v]) => [k, strip(v)])) : value);
const digest = value => {
  const text = JSON.stringify(strip(value));
  return { sha: createHash("sha256").update(text).digest("hex").slice(0, 16), bytes: text.length };
};
const result = { acilisMs, load: (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim(), yollar: {} };
const loop = monitorEventLoopDelay({ resolution: 5 });
const timed = async (label, fn, reps = 4) => {
  const times = [];
  let last;
  loop.reset();
  loop.enable();
  for (let i = 0; i < reps; i += 1) {
    const t0 = performance.now();
    last = await fn();
    times.push(Math.round(performance.now() - t0));
  }
  loop.disable();
  result.yollar[label] = { ...last, soguk: times[0], sicakMedyan: [...times.slice(1)].sort((a, b) => a - b)[Math.floor((times.length - 1) / 2)] ?? times[0], donguEnCokMs: Math.round(loop.max / 1e6) };
};
const get = url => async () => {
  const res = await client.get(url);
  return { status: res.status, ...digest(res.data) };
};
const many = urls => async () => {
  const parts = [];
  for (const url of urls) {
    const res = await client.get(url);
    parts.push([res.status, strip(res.data)]);
  }
  return { adet: urls.length, ...digest(parts) };
};
const store = app.store;
await timed("Ana Defter (tam)", get("/api/workspace/ledger"), 3);
await timed("Ana Defter (2026)", get("/api/workspace/ledger?from=2026-01-01&to=2026-12-31"), 3);
await timed("Mutabakat", get("/api/workspace/ledger/integrity"), 3);
await timed("Şüpheli Alacaklar Raporu (tümü)", get("/api/workspace/doubtful?status=all"));
await timed("Şüpheli Alacaklar Raporu (açık)", get("/api/workspace/doubtful"));
const dparties = store.all("SELECT DISTINCT account_id AS id FROM doubtful_receivables ORDER BY account_id LIMIT 40").map(row => row.id);
await timed("şüpheli carilerin kartı", many(dparties.map(id => `/api/workspace/accounts/${id}`)));
await timed("şüpheli carilerin şüpheli listesi", many(dparties.map(id => `/api/workspace/accounts/${id}/doubtful`)));
await timed("Evrak Listesi", get("/api/workspace/cheques"));
const cheques = store.all("SELECT id FROM cheques WHERE deleted_at IS NULL ORDER BY (invoice_id <> '') DESC, rowid LIMIT 40").map(row => row.id);
await timed("40 evrak kartı (faturalı önce)", many(cheques.map(id => `/api/workspace/cheques/${id}`)));
const rc = (id, q = "") => get(`/api/workspace/report-center/${id}${q}`);
for (const [ad, id] of [["KDV Özeti", "kdv-ozeti"], ["Stok Durumu", "stok-durumu"], ["Stok Hareketleri", "stok-hareketleri"], ["Stok Özet", "stok-ozet"], ["Cari Bazında Tahsilat", "cari-tahsilat"], ["Taksit Tahsilatları", "taksit-tahsilatlari"]]) {
  await timed(`${ad} (2026)`, rc(id, "?from=2026-01-01&to=2026-12-31"), 3);
  await timed(`${ad} (tümü)`, rc(id, "?from=2000-01-01&to=2099-12-31"), 3);
}
await timed("Cari Listesi", get("/api/workspace/accounts"), 3);
await timed("Vade Takip", get("/api/workspace/dues"), 3);
const cparties = store.all("SELECT id FROM accounts WHERE deleted_at IS NULL ORDER BY rowid LIMIT 40").map(row => row.id);
await timed("40 cari kartı", many(cparties.map(id => `/api/workspace/accounts/${id}`)));
await timed("Banka Genel Bakış", get("/api/workspace/bank/summary"));
await timed("Hesabı Atanmamış Eski Hareketler", get("/api/workspace/bank/legacy"));
const now = createClock({ time: nowText, fixed: true });
const ledger = registerLedgerRoutes(createRouter(), { store, now, auth: null, audit: () => {}, events: null, period: createPeriod({ store, now }), integrity: () => null, money: null, config: {}, log: { info() {}, warn() {}, error() {} } });
await timed("türetme (süzgeçsiz)", async () => digest(ledger.build()), 3);
const parties = store.all("SELECT id FROM accounts WHERE deleted_at IS NULL ORDER BY rowid LIMIT 40").map(row => row.id);
await timed("türetme (süzgeç: 40 cari)", async () => digest(ledger.build({ parties })));
await timed("türetme (süzgeç: 40 evrak)", async () => digest(ledger.build({ cheques })));
await timed("türetme (süzgeç: şüpheli carileri)", async () => digest(ledger.build({ parties: dparties })));
try {
  const lo = await imp("server/lib/ledger-opening.mjs");
  const fn = lo.openingCounterpart || lo.openingCounterpartMinor || lo.expectedOpeningMinor;
  if (fn) await timed("519 beklenen (ledger-opening)", async () => digest(fn(store)));
} catch (error) {
  result.yollar["519 beklenen (ledger-opening)"] = { hata: String(error.message).slice(0, 200) };
}
result.loadEnd = (await import("node:fs")).readFileSync("/proc/loadavg", "utf8").trim();
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result));
await app.close();
