// Mali tablolar iş parçacığı (2.5.0 Ç6-HESAP; docs/erp/C6-HESAP-TASARIM.md §8; çekirdek planı §8 "≤ 3 sn (worker), olay döngüsü ≤ 50 ms"). Hesap ana iş parçacığının dışında, SALT OKUNUR
// ayrı bağlantıyla ve TEK okuma işleminde (WAL anlık görüntüsü: hesap boyunca yazılan kayıtlar görünmez) koşar. Ana Defter servisi dondurma iş parçacığındaki kurulumun aynısıyla
// (lib/ledger-freeze-worker.mjs; yalnız book / build / snapshots okunur). Hesap lib/financial-statements.mjs'in ortak işlevidir — iş parçacığısız yolla AYNI kod. Hiçbir şey yazmaz.
import { parentPort, workerData } from "node:worker_threads";
import { createClock } from "./clock.mjs";
import { createStore, openDatabase } from "./db.mjs";
import { createPeriod } from "./period.mjs";
import { createRouter } from "./router.mjs";
import { createMoneyLines } from "./bank/money-lines.mjs";
import { accountLedgerOf } from "./account-ledger.mjs";
import { vatFactsOf } from "./financial-vat-facts.mjs";
import { balanceColumnsOf, balanceSheetOf, incomeColumnsOf, incomeStatementOf, stockValuationOf } from "./financial-statements.mjs";
import { registerAccountRoutes } from "../routes/accounts.mjs";
import { registerLedgerRoutes } from "../routes/ledger.mjs";
import { registerPlanRoutes } from "../routes/plans.mjs";

const { dbPath, time, job } = workerData || {};
let db = null;
let reply;
try {
  db = openDatabase(dbPath, { readOnly: true });
  const store = createStore(db);
  const now = createClock({ time, fixed: true });
  db.exec("BEGIN");
  try {
    if (job?.kind === "valuation") reply = { ok: true, data: stockValuationOf({ store, date: job.date }) };
    else if (job?.kind === "balance" || job?.kind === "balance-columns") {
      // Bilanço (tur 2): Defter Mutabakatı'nın beklenenleri cari listesini (taksit kartlarıyla) ve tek kaynağı ister — kurulum integrity-scan-worker'ınkinin aynısı (yalnız okuma).
      const router = createRouter();
      const context = { store, now, audit: () => {}, events: null, trash: null, auth: null, bank: null, config: {} };
      const services = {};
      services.period = createPeriod({ store, now });
      services.money = createMoneyLines(store);
      services.plans = registerPlanRoutes(router, { ...context, period: services.period, accounts: () => services.accounts, cheques: () => null, invoices: () => null });
      services.accounts = registerAccountRoutes(router, { ...context, period: services.period, plans: () => services.plans, cheques: () => null });
      const ledger = registerLedgerRoutes(router, { ...context, period: services.period, accounts: () => services.accounts, integrity: () => null, money: services.money });
      const vatFacts = ({ live, date }) => vatFactsOf({ store, live, date, today: services.period.today?.() || now.today() });
      reply = { ok: true, data: job.kind === "balance" ? balanceSheetOf({ store, ledger, date: job.date, vatFacts }) : balanceColumnsOf({ store, ledger, columns: job.columns, vatFacts }) };
    } else {
      const ledger = registerLedgerRoutes(createRouter(), { store, now, auth: null, audit: () => {}, events: null, period: createPeriod({ store, now }), integrity: () => null, money: null, config: {} });
      const data =
        job?.kind === "income-columns"
          ? incomeColumnsOf({ store, ledger, columns: job.columns })
          : job?.kind === "account-ledger"
            ? accountLedgerOf({ store, ledger, hesap: job.hesap, cari: job.cari, from: job.from, to: job.to })
            : incomeStatementOf({ store, ledger, from: job?.from, to: job?.to });
      reply = { ok: true, data };
    }
  } finally {
    db.exec("COMMIT");
  }
} catch (error) {
  // Yanıtın biçimi lib/report-runner.mjs'inki: http (bilinçli hata, durumu 500'den küçük) aynı durum kodu ve cümleyle döner; öbürü düz hata (günlüğe yığınıyla yazılır, kullanıcıya genel ileti).
  const status = Number(error?.status) || 500;
  reply =
    status < 500
      ? { ok: false, http: true, status, message: error?.message || String(error), extra: { code: error?.code || "" } }
      : { ok: false, http: false, status, message: error?.message || String(error), name: error?.name || "Error", stack: String(error?.stack || "") };
} finally {
  try {
    db?.close();
  } catch {
    // zaten kapalı
  }
}
parentPort.postMessage(reply);
