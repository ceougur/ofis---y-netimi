// DAR KONTROL P1 — yorum (1) motor modeli (KS41-3 gevşemesi): verilen ağacın (program + kendi motoru) motorunu dar koşar; mutant ağaçlarda yakalanıyor mu?
// Kullanım: TZ=UTC node motor-kos.mjs <ağaç> <tohum> <işlem> [motorAğacı]
// Koşu biçimi test/banka-210-gg2-hiz.test.mjs ile aynı (boot({ now, bankPickLegacy }), seed / operations / verifyEvery 50 / burst 0). motorAğacı verilirse motor oradan (ör. yeni motor + mutant program).
import path from "node:path";
import { pathToFileURL } from "node:url";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const tree = path.resolve(process.argv[2]);
const seed = Number(process.argv[3] || 9);
const operations = Number(process.argv[4] || 250);
const motorTree = path.resolve(process.argv[5] || tree);
const { boot } = await import(pathToFileURL(path.join(tree, "test/banka-210-hesap-ortak.mjs")).href);
const { loginAdmin } = await import(pathToFileURL(path.join(tree, "test/helpers.mjs")).href);
const { runReconciliation } = await import(pathToFileURL(path.join(motorTree, "test/mutabakat/motor.mjs")).href);
const ctx = await boot({ now: "2026-10-08T12:00:00+03:00", bankPickLegacy: true });
let out;
try {
  const report = await runReconciliation({ client: await loginAdmin(ctx.server), seed, operations, verifyEvery: 50, burst: 0 });
  out = { tree, motorTree, seed, operations, checks: report.checks, mismatches: report.mismatches.length, first: report.mismatches.slice(0, 4).map(m => (typeof m === "string" ? m : JSON.stringify(m)).slice(0, 900)) };
} catch (error) {
  out = { tree, seed, operations, HATA: String(error.stack || error).slice(0, 900) };
} finally {
  await ctx.close?.();
  await ctx.server?.close?.();
}
process.stdout.write(JSON.stringify(out, null, 1));
process.exit(0);
