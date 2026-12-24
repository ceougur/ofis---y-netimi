// Mali tablolar okuma ucu (2.5.0 Ç6-HESAP tur 1; docs/erp/C6-HESAP-TASARIM.md §8). JSON — ekranlar, PDF / Excel ve Rapor Merkezi kaydı Ç6-EKRAN'ın işi.
//   GET /api/workspace/financial-statements/income-statement?from=YYYY-MM-DD&to=YYYY-MM-DD   (ikisi de yoksa Bu Yıl; aynı mali yıl — çapraz yıl 400 gelir-tablosu-tek-yil)
//   GET /api/workspace/financial-statements/balance-sheet?date=YYYY-MM-DD                     (yoksa bugün; tur 2 — Bilanço, asOf)
//   GET /api/workspace/financial-statements/stock-valuation?date=YYYY-MM-DD                   (yoksa bugün)
// Yetki Ana Defter raporlarıyla AYNI: overview.view (Yönetici + Muhasebe; Personel / Avukat 403). Hesap rapor iş parçacığında (salt okunur bağlantı, tek okuma işlemi); veri tabanı yolu yoksa ya
// da açık bir işlemin içindeyse aynı ortak işlev iş parçacığısız. Veri değişmedikçe sonuç saklanır (bağlantının değişiklik sayaçları + bugün + kilit + parametreler; en çok 8).
import { HttpError, ok, text } from "../lib/http.mjs";
import { systemClock } from "../lib/clock.mjs";
import { createReportRunner } from "../lib/report-runner.mjs";
import { presetRange } from "../lib/finance-report.mjs";
import { accountLedgerOf } from "../lib/account-ledger.mjs";
import { balanceColumnsOf, balanceSheetOf, incomeColumnsOf, incomeStatementOf, stockValuationOf } from "../lib/financial-statements.mjs";

const BASE = "/api/workspace/financial-statements";
const ENTRY = new URL("../lib/financial-statements-worker.mjs", import.meta.url);
const CACHE_SIZE = 8;
const TIMEOUT_MS = 10 * 60_000;

export function registerFinancialStatementRoutes(router, { store, auth, ledger, period = null, config = {}, now = systemClock }) {
  const clock = typeof now === "function" ? now : systemClock;
  const today = () => period?.today?.() || clock.today?.() || clock().toISOString().slice(0, 10);
  const cache = new Map();
  // Büyük Defter'in sonucu (bir hesabın bütün satırları) büyük olabilir: 8'lik önbelleğe girmez, yalnız SON sonuç saklanır (ekran → PDF → Excel aynı hesap).
  let lastLedger = { key: "", data: null };
  const recall = (job, key) => (job.kind === "account-ledger" ? (lastLedger.key === key ? lastLedger.data : undefined) : cache.get(key));
  const remember = (job, key, data) => {
    if (job.kind === "account-ledger") {
      lastLedger = { key, data };
      return;
    }
    cache.set(key, data);
    while (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value);
  };
  // 2.5.5: iş parçacıklarını Rapor Merkezi'nin yöneticisi açar (lib/report-runner.mjs) — aynı anda en çok 2, fazlası sırada; şirket ya da sunucu kapanırken hepsinin GERÇEKTEN kapanması
  // beklenir (veri dosyası serbest). Bellek içi veri tabanında yöneticisiz, yerinde.
  const dbPath = config?.dbPath || "";
  const runner = dbPath && dbPath !== ":memory:" ? createReportRunner({ entry: ENTRY, max: 2, timeoutMs: TIMEOUT_MS }) : null;
  // Süren iş paylaşılır: aynı anahtarla gelen ikinci istek (10 kullanıcı aynı anda) yeni hesap başlatmaz, süren hesabın sonucunu alır.
  const running = new Map();
  const keyOf = job => {
    let counters = null;
    try {
      counters = store.changeCounters ? store.changeCounters() : null;
    } catch {
      counters = null;
    }
    return counters ? JSON.stringify([counters.version, counters.total, today(), period?.lockedUntil?.() || "", job]) : "";
  };
  const asHttp = error => (error instanceof HttpError ? error : error?.status && error.status < 500 ? new HttpError(error.status, error.message, { code: error.code }) : error);
  // İş türleri (iş parçacığı da aynısını bilir: lib/financial-statements-worker.mjs).
  const inline = job => {
    if (job.kind === "valuation") return stockValuationOf({ store, date: job.date });
    if (job.kind === "balance") return balanceSheetOf({ store, ledger: ledger(), date: job.date });
    if (job.kind === "balance-columns") return balanceColumnsOf({ store, ledger: ledger(), columns: job.columns });
    if (job.kind === "income-columns") return incomeColumnsOf({ store, ledger: ledger(), columns: job.columns });
    if (job.kind === "account-ledger") return accountLedgerOf({ store, ledger: ledger(), hesap: job.hesap, cari: job.cari, from: job.from, to: job.to });
    return incomeStatementOf({ store, ledger: ledger(), from: job.from, to: job.to });
  };
  async function compute(job) {
    const key = keyOf(job);
    const known = key ? recall(job, key) : undefined;
    if (known !== undefined) return known;
    if (key && running.has(key)) return running.get(key);
    const work = calculate(job, key);
    if (!key) return work;
    running.set(key, work);
    try {
      return await work;
    } finally {
      running.delete(key);
    }
  }
  async function calculate(job, key) {
    let data;
    try {
      data = runner && !store.inTransaction ? await runner.run({ dbPath, time: clock().toISOString(), job }) : inline(job);
    } catch (error) {
      throw asHttp(error);
    }
    // Anahtar hesaptan ÖNCE alındı: hesap sürerken yazılan kayıt sonraki istekte yeni anahtar verir (bayat sonuç saklanmaz — anahtar yine eski sayaçlarla eşleşirse sonuç o ana aittir).
    if (key && key === keyOf(job)) remember(job, key, data);
    return data;
  }
  router.get(`${BASE}/income-statement`, async ({ req, res, url }) => {
    auth.requirePermission(req, "overview.view");
    let from = text(url.searchParams.get("from"));
    let to = text(url.searchParams.get("to"));
    if (!from && !to) ({ from, to } = presetRange("thisYear", today()));
    ok(res, await compute({ kind: "income", from, to }));
  });
  router.get(`${BASE}/balance-sheet`, async ({ req, res, url }) => {
    auth.requirePermission(req, "overview.view");
    const date = text(url.searchParams.get("date")) || today();
    ok(res, await compute({ kind: "balance", date }));
  });
  router.get(`${BASE}/stock-valuation`, async ({ req, res, url }) => {
    auth.requirePermission(req, "overview.view");
    const date = text(url.searchParams.get("date")) || today();
    ok(res, await compute({ kind: "valuation", date }));
  });
  return {
    compute,
    inline,
    /** Şirket / sunucu kapanışı: bekleyen ve süren hesap 503 ile döner; iş parçacıkları GERÇEKTEN kapanınca çözülür. */
    close: ({ reason } = {}) => runner?.close({ reason }) ?? Promise.resolve(),
    get stats() {
      return runner ? runner.stats : { active: 0, queued: 0, started: 0, live: 0 };
    },
  };
}
