// 2.5.7 — mutabakat motorunun iade yolları (iadeYollari): bir kısmı peşin kalanı taksitli satış faturası, taksitli satışın iadesinde paranın geri verilmesi, veresiye stok satışının parasının Kasa'dan /
// bankadan geri verilmesi, stok kartından alıştan iade. Kısa tohumlu testlerde bu dört yol hiç seçilmiyordu ya da çok seyrek geliyordu (300 işlemde 0–2); uzun koşu (npm run test:mutabakat) açık koşar.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Yolu sessizce atlayan ya da hep reddedilen motor: her yolun kaç kez KABUL EDİLDİĞİ sınanır (ders 20).
import assert from "node:assert/strict";
import { it } from "node:test";
import { loginAdmin, startTestServer } from "./helpers.mjs";
import { motorNow, runReconciliation } from "./mutabakat/motor.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";

it("tohum 12: iade yolları açık, 250 rastgele işlem; her işlemden ve raporlardan sonra model = program, her yol en az iki kez kabul edildi", async t => {
  const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
  t.after(() => server.close());
  const report = await runReconciliation({ client: await loginAdmin(server), seed: 12, operations: 250, burst: 20, pos: true, iadeYollari: true });
  assert.deepEqual(report.mismatches, [], JSON.stringify(report.mismatches, null, 1));
  assert.ok(report.checks >= 250 && report.reportChecks >= 4, `denetim ${report.checks}, rapor ${report.reportChecks}`);
  for (const yol of ["fatura-pesin-taksit", "fatura-taksit-nakit-iade", "stok-nakit-iade", "stok-alis-iade/account", "stok-alis-iade/cash"]) assert.ok((report.iadeYollari?.[yol] || 0) >= 2, `${yol}: ${JSON.stringify(report.iadeYollari)}`);
});
