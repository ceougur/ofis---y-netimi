// YALNIZ SINAMA: iş parçacığında (Bitir) donmuş satır yazımına SQLITE_FULL / genel hata enjekte eder. ARIZA=dolu|genel; dosya bayrağı ARIZA_BAYRAK varken etkin.
import { existsSync } from "node:fs";
import { isMainThread } from "node:worker_threads";
import { DatabaseSync } from "node:sqlite";
const bayrak = process.env.ARIZA_BAYRAK || "";
if (!isMainThread && bayrak) {
  const asil = DatabaseSync.prototype.prepare;
  DatabaseSync.prototype.prepare = function (sql, ...rest) {
    if (/INSERT INTO ledger_snapshots /.test(sql) && existsSync(bayrak)) throw process.env.ARIZA === "genel" ? new Error("UNIQUE constraint failed: ledger_snapshots.run") : Object.assign(new Error("database or disk is full"), { code: "ERR_SQLITE_ERROR", errcode: 13 });
    return asil.call(this, sql, ...rest);
  };
}
