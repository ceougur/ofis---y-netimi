// Yoğunlaştırılmış motor koşusu. node test/dkm3-yogun.mjs <yeni|eski> <tohum> <işlem> [bozuk]
import "./fixtures/surec-saati-sabah.mjs";
import { loginAdmin, startTestServer } from "./helpers.mjs";
const [, , kural, seed, ops, boz] = process.argv;
const mt = await import(`./mutabakat/dkm3-yogun-${kural}.mjs`);
if (boz) process.env.DK_BOZ = boz; else delete process.env.DK_BOZ;
const s = await startTestServer({ bankPickLegacy: true, now: mt.motorNow() }); const t = Date.now();
let r; try { r = await mt.runReconciliation({ client: await loginAdmin(s), seed: Number(seed), operations: Number(ops), reportEvery: 0, burst: 0, bank: true, pos: true, supheli: false }); } catch (e) { r = { mismatches: [{ at: "HATA", problems: [e.message] }], operations: -1 }; }
console.log(JSON.stringify({ kural, seed, boz: boz || "yok", islem: r.operations, sn: Math.round((Date.now() - t) / 1000), iptal: r.byKind?.["fatura-iptal"], cc: r.coverCancel, kirmizi: r.mismatches.length, ilk: r.mismatches[0] ? { at: r.mismatches[0].at, p: r.mismatches[0].problems.slice(0, 2).map(x => x.slice(0, 260)) } : null, ...(process.env.DK_DOK ? { b: r.benimsenen } : {}) }));
await s.close(); process.exit(0);
