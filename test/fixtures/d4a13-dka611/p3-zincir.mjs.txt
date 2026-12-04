// Ana oturum (k252-dka611): SRC dosyası ROOT kodunda açılır (o sürümün göçleri koşar), kapanır, OUT'a kopyalanır — 2.4.9 verisini 2.5.1'e taşımak için (kullanıcının şu an kullandığı sürüm).
// Kullanım: ROOT=<kod> SRC=<sqlite> OUT=<sqlite> node p3-zincir.mjs
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const ROOT = process.env.ROOT;
const { boot, must } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const root = mkdtempSync(path.join(tmpdir(), "k-dka611-z-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
copyFileSync(process.env.SRC, path.join(dataDir, "destekofis.sqlite"));
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: { time: "2026-12-04T10:00:00+03:00", fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
const integ = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
console.log(JSON.stringify({ surum: ROOT, mutabakat: integ.ok, kirmizi: integ.checks.filter(c => !c.ok).map(c => c.code) }));
await side.server.close();
copyFileSync(path.join(dataDir, "destekofis.sqlite"), process.env.OUT);
process.exit(0);
