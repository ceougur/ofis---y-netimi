// Yıl dönümü testinin ön koşulunu taşıyan tohum: node ara.mjs <ağaç> <ilk> <son> <adım>. Doğrulama seyrek (rastgele sıra aynı); bulunan tohum gerçek testle ayrıca koşulur.
const [,, K, a, b, s] = process.argv; const { motorNow, runReconciliation } = await import(`${K}/test/mutabakat/motor.mjs`); const { loginAdmin, startTestServer } = await import(`${K}/test/helpers.mjs`);
const log = console.log; console.log = () => {};
for (let seed = Number(a); seed <= Number(b); seed += Number(s)) {
  const t = Date.now(); const server = await startTestServer({ bankPickLegacy: true, now: motorNow(new Date(2027, 0, 22)) });
  try { const admin = await loginAdmin(server); const r = await runReconciliation({ client: admin, seed, operations: 600, verifyEvery: 300, reportEvery: 100000, burst: 20, span: 38 }); const y = r.yilDonumu || {}; log(`${seed} kabul ${y.kronolojiOncekiYilKabul} ret ${y.kronolojiOncekiYilRet} uyuşmazlık ${r.mismatches.length} ${((Date.now() - t) / 1000).toFixed(0)} sn${y.kronolojiOncekiYilKabul ? "  <<< KABUL" : ""}`); }
  catch (e) { log(`${seed} HATA ${String(e.message).slice(0, 200)}`); } finally { await server.close(); }
}
process.exit(0);
