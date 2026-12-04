// YENİ BULGU (D4a TUR 13): O1 sınıf (a) dosyası (v2.4.9'da yüklenip kilitlenmiş, v2.5.1'den geçmiş) — Kural Farkı Düzeltme Fişi yazılınca devrin kuru koşusu ne diyor? (ROOT kodunda)
// Kullanım: ROOT=<kod> SRC=<sqlite> node devir-a-bulgu.mjs
import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const ROOT = process.env.ROOT;
const { boot, must } = await import(`${ROOT}/test/banka-210-ortak.mjs`);
const { previewOf, startApply, waitApply, NOW } = await import(`${ROOT}/test/fixtures/devir-d4b1-ortak.mjs`);
const root = mkdtempSync(path.join(tmpdir(), "d4a13-o1b-"));
const dataDir = path.join(root, "data");
mkdirSync(dataDir, { recursive: true });
copyFileSync(process.env.SRC, path.join(dataDir, "destekofis.sqlite"));
const side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
await side.app.ledger.snapshots.runPending();
const view = await must("Kural Farkı ön izleme", side.api.get("/api/admin/ledger/rule-diff-correction"));
const posted = await side.api.post("/api/admin/ledger/rule-diff-correction", { requestId: "d4a13-bulgu-00000001", digest: view.digest, confirm: true });
console.log(JSON.stringify({ fis: posted.status, no: posted.data?.voucher?.noText, tutar: view.total ?? view.amount ?? null }));
const integ = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
console.log(JSON.stringify({ mutabakat: integ.ok, kirmizi: integ.checks.filter(c => !c.ok).map(c => c.code) }));
const preview = await previewOf(side.api, {});
console.log(JSON.stringify({ onIzleme: preview.state }));
const started = await startApply(side.api, { previewId: preview.id, option: "borc-alacak" });
console.log(JSON.stringify({ kuruKosuBaslat: started.status, data: started.status === 200 ? undefined : JSON.stringify(started.data).slice(0, 1500) }));
if (started.status === 200) {
  const job = await waitApply(side.api, started.data.id);
  console.log(JSON.stringify({ kuruKosu: job.state, nedenler: (job.nedenler || []).map(n => ({ baslik: n.baslik, neOldu: n.neOldu })) }, null, 1));
}
await side.server.close();
process.exit(0);
