// (c) Seyrek doğrulamayla (verifyEvery > 1) yoğunlaştırılmış motor: işlem anındaki uyuşmazlıklar. Kullanım: node seyrek-dogrulama.mjs <kök> <tohum> <işlem> <her>
import { pathToFileURL } from "node:url";
const [kok, seed, ops, her] = [process.argv[2], ...process.argv.slice(3).map(Number)];
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const u = p => pathToFileURL(`${kok}/${p}`).href;
const { loginAdmin, startTestServer } = await import(u("test/helpers.mjs"));
const { motorNow, runReconciliation } = await import(u("test/mutabakat/motor.mjs"));
const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
try {
  const rep = await runReconciliation({ client: await loginAdmin(server), seed, operations: ops, verifyEvery: her, reportEvery: 0, burst: 0, pos: true });
  console.log(`${kok.split("/").at(-1)} tohum ${seed} her ${her}: işlem ${rep.operations}, doğrulama ${rep.checks}, uyuşmazlık ${rep.mismatches.length} ${JSON.stringify(rep.heldCover || {})}\n  ${rep.mismatches.map(m => `${m.at}: ${m.problems.slice(0, 2).join(" | ").slice(0, 260)}`).slice(0, 4).join("\n  ")}`);
} catch (e) { console.log("DURDU", e.message.slice(0, 500)); } finally { await server.close(); }
process.exit(0);
