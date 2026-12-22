// Sonda: her işlemden sonra BÜTÜN açık Mevcut Borç kartlarında programın sınırı (kart penceresi) ↔ motorun sınıfı. Kullanım: node fuzz.mjs <kopya kök> <tohum> <işlem>
import { pathToFileURL } from "node:url";
const [kok, seed, ops] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const u = p => pathToFileURL(`${kok}/${p}`).href;
const { loginAdmin, startTestServer } = await import(u("test/helpers.mjs"));
const { sigmaReader } = await import(u("test/mutabakat/sigma.mjs"));
const { heldCoverCandidate, heldCoverRoom, k8Left, motorNow, runReconciliation } = await import(u("test/mutabakat/motor.mjs"));
const server = await startTestServer({ bankPickLegacy: true, now: motorNow() });
const say = { bakis: 0, aday: 0, adayGorunen: 0, adayDisi: 0, sinifProgram: 0, bulgu: 0, sinifAdayDegil: 0 };
const gorulen = new Set();
const store = server.app.context?.store;
const yaz = (tur, ayrinti) => { say.bulgu += 1; if (gorulen.has(tur + ayrinti.kart)) return; gorulen.add(tur + ayrinti.kart); if (gorulen.size <= 12) console.log("BULGU", tur, JSON.stringify(ayrinti)); };
const sonda = async ({ i, kind, M, api, lock }) => {
  const kept = new Map();
  for (const r of store.all("SELECT id, original_id AS o, payment_json AS j FROM invoices WHERE kind='sale_return' AND status='issued' AND payment_json LIKE '%keptCovers%'")) for (const p of Object.keys(JSON.parse(r.j).keptCovers || {})) kept.set(p, r);
  for (const [id, p] of M.plans) {
    if (p.status !== "active" || !p.covers || p.invoiceId) continue;
    const t = (await api("GET", `/api/workspace/plans/${id}`)).data.totals;
    const own = k8Left(p, M.invoices);
    const aday = heldCoverCandidate(p, M.invoices);
    const c = Math.round(t.collectLeft * 100);
    say.bakis += 1;
    if (kept.has(id)) { say.sinifProgram += 1; if (!aday) { say.sinifAdayDegil += 1; const r = kept.get(id), o = M.invoices.get(r.o), ri = M.invoices.get(r.id); yaz("PROGRAM SINIFTA, MOTOR ADAY DEĞİL", { i, kind, kart: id, kartSira: p.order, kartGun: p.registeredOn, own, c, gorunen: t.queueRemaining, asil: { rest: o?.rest, planId: o?.planId, gun: o?.date, st: o?.status }, iade: { seq: ri?.planSeqAt, kept: ri?.lockKept, gun: ri?.date }, lock }); } }
    if (!aday) { say.adayDisi += 1; if (c !== own) yaz("ADAY DEĞİL ama sınır ≠ kendi kalan", { i, kind, kart: id, own, c, gorunen: t.queueRemaining, sinif: kept.has(id) }); continue; }
    say.aday += 1;
    const room = heldCoverRoom(own, t);
    if (room.shown) say.adayGorunen += 1;
    if (room.problem) yaz("ADAY, üçüncü sayı", { i, kind, kart: id, own, t, problem: room.problem });
  }
};
try {
  const admin = await loginAdmin(server);
  const rep = await runReconciliation({ client: admin, seed, operations: ops, verifyEvery: 1, reportEvery: 0, burst: 0, pos: true, sigmaOf: sigmaReader(server), sonda, log: x => console.log(String(x).slice(0, 900)) });
  console.log(`tohum ${seed} işlem ${rep.operations} kilitler ${rep.locks.join(",")} ${JSON.stringify(say)} motorun kendi tahsilatı ${JSON.stringify(rep.heldCover)} uyuşmazlık ${rep.mismatches.length} ${JSON.stringify(rep.byKind)}`);
} catch (e) { console.log("DURDU", e.message.slice(0, 1500), JSON.stringify(say)); } finally { await server.close(); }
process.exit(0);
