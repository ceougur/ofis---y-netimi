// UD #4586 mutabakat kırmızısının yerel yeniden üretimi (ders 6): kos.mjs ile AYNI çağrı, yalnız veri klasörü koşudan sonra saklanır.
import path from "node:path";
import { pathToFileURL } from "node:url";
const [ROOT, seedArg, opsArg, DATA] = process.argv.slice(2);
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const { startTestServer, loginAdmin } = await imp("test/helpers.mjs");
const { sigmaReader } = await imp("test/mutabakat/sigma.mjs");
const { motorNow, runReconciliation } = await imp("test/mutabakat/motor.mjs");
const seed = Number(seedArg), operations = Number(opsArg || 5000);
const server = await startTestServer({ bankPickLegacy: true, now: motorNow(), dataDir: DATA, backupDir: DATA + "-yedek" });
let code = 0;
try {
  const admin = await loginAdmin(server);
  const report = await runReconciliation({ client: admin, seed, operations, verifyEvery: 1, burst: 60, pos: true, sigmaOf: sigmaReader(server), log: line => console.log(line) });
  console.log(`\nTohum ${seed}: ${report.operations} işlem, uyuşmazlık ${report.mismatches.length}`);
  console.log(`KİLİTLER ${JSON.stringify(report.locks)}`);
  console.log(`ZAMAN ÇİZGİSİ ${JSON.stringify(report.timeline)}`);
  for (const m of report.mismatches.slice(0, 3)) console.log(`UYUŞMAZLIK ${m.at}\n  ${m.problems.join("\n  ")}`);
  code = report.mismatches.length ? 1 : 0;
} finally {
  await server.close();
}
process.exit(code);
