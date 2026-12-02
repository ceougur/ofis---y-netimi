// 2.5.2 D4a TUR 1 — ÖLÇÜM (kalıcı test DEĞİL; npm test'e girmez — .test.mjs değil): tasarım §4.4 madde 5 "yeni yılda kilit izi budamadan sonra yeniden hesaplanır (aksi hâlde
// 'kilitli dönem değişti' yanlış alarmı)". Test yardımcısının kurduğu devirli dosyada (kilit = K, ≤K budanmış, izi YENİDEN HESAPLANMAMIŞ) Mutabakat Testi ne diyor — bugünkü davranış.
// Kullanım: HUKUK_LICENSE_URL=http://127.0.0.1:9 node test/devir-d4a1-kilit-izi-olcum.mjs
import { boot, must } from "./banka-210-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";

const K = "2026-12-31";
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const devirsiz = await boot({ now: NOW });
const api = devirsiz.api;
const a = (await must("cari", api.post("/api/workspace/accounts", { name: "Kilit Müşterisi", type: "customer" }))).id;
await must("Borç Yaz", api.post(`/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: "500", date: "2026-11-01", note: "Kasım" }));
await must("tahsilat", api.post(`/api/workspace/accounts/${a}/entries`, { kind: "in", amount: "200", date: "2026-12-10", note: "Aralık", method: "cash", cashForce: true }));
await must("kilit", api.put("/api/admin/period-lock", { lockedUntil: K }));
const before = await must("Mutabakat (devirsiz)", api.get("/api/workspace/ledger/integrity"));
const devirli = await devirliKur(devirsiz, { K, now: NOW, lock: true });
const after = await must("Mutabakat (devirli)", devirli.api.get("/api/workspace/ledger/integrity"));
const failed = result => (result.checks || []).filter(check => check.ok === false).map(check => `${check.code}: ${String(check.title || check.label || "").slice(0, 80)}`);
console.log(JSON.stringify({ devirsiz: { ok: before.ok, failed: failed(before) }, devirli: { ok: after.ok, failed: failed(after), failures: (after.failures || []).slice(0, 5).map(item => JSON.stringify(item).slice(0, 300)) } }, null, 1));
await devirli.server.close();
await devirsiz.server.close();
process.exit(0);
