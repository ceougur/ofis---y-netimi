import { startTestServer, loginAdmin, yukle, analiz, BUGUN } from "./ortak-ekran.mjs"; import * as V from "./veri.mjs";
const s = await startTestServer({ now: { time: BUGUN, fixed: true } }); const a = await loginAdmin(s); let ilk = true;
for (const [ad, t] of Object.entries(V)) { await yukle(a, `${ad.toLowerCase()}.xlsx`, t, ilk ? "replace" : "session"); ilk = false; const x = await analiz(a);
  console.log("==", ad, "reasoning", JSON.stringify({ c: x.reasoning?.count, w: x.reasoning?.warn, m: x.reasoning?.issues?.[0]?.items?.[0]?.message }));
  for (const k of x.kpis.order) { const p = x.kpis.scopes[k]; console.log("  ", k, p.total, "kart", p.cards.map(c => c.id + ":" + c.column).join(","), "| puan", p.quality.level, p.quality.score, p.quality.issues.map(i => `${i.severity}:${i.title}`).join(" ; ")); } }
await s.close();
