// Motorun KENDİ settleCovers / trimCovers kaynağı, M3b'nin gerçek program yanıtıyla (hucre.txt): iptalden sonra A 900/300, B 200/0, bakiye 800; önce A 1000, B 500.
import { readFileSync } from "node:fs";
import * as mt from "../temel/test/mutabakat/motor.mjs";
const src = readFileSync("/home/user/ofis---y-netimi/.claude/worktrees/agent-a6b5aeb260e0c1ef5/test/mutabakat/motor.mjs", "utf8");
const g = src.slice(src.indexOf("  async function trimCovers("), src.indexOf("  // ---------- Fatura (v2.0.15)"));
const kos = async (ad, once, son, bakiye) => {
  const M = { cari: new Map([["c", bakiye]]), plans: new Map(once.map((t, i) => ["AB"[i], { accountId: "c", total: t, paid: 0, covers: true, invoiceId: "", status: "active", order: i + 1 }])) };
  const shownPlans = async () => new Map(son.map(([t, p], i) => ["AB"[i], { total: t, paid: p, left: t - p }]));
  const f = new Function("M", "shownPlans", "coverCuts", "coverSettled", "planLeft", g + "\nreturn settleCovers;")(M, shownPlans, mt.coverCuts, mt.coverSettled, p => Math.max(0, p.total - Math.max(0, p.paid)));
  await f("c", true);
  const model = [...M.plans.values()].map(p => p.total), prog = son.map(x => x[0]);
  console.log(ad, "model", model.map(x => x / 100), "program", prog.map(x => x / 100), JSON.stringify(model) === JSON.stringify(prog) ? "YEŞİL" : "KIRMIZI");
};
await kos("M3b doğru program (elle A 900, B 200)", [100000, 50000], [[90000, 30000], [20000, 0]], 80000);
await kos("M3a doğru program (B 100)", [100000, 50000], [[100000, 0], [10000, 0]], 110000);
await kos("M3a yarım kesen program (B 300)", [100000, 50000], [[100000, 0], [30000, 0]], 110000);
await kos("M3a 1 kuruş eksik kesen (B 100,01)", [100000, 50000], [[100000, 0], [10001, 0]], 110000);
