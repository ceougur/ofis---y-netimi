import { readFileSync } from "node:fs";
const [f, ...is] = process.argv.slice(2);
for (const r of JSON.parse(readFileSync(f))) if (is.includes(String(r.i))) {
  console.log(`#${r.i} açılış ${JSON.stringify(r.p.opening)} · ` + r.p.ops.map(o => ["mark", "unmark"].includes(o.op) ? `${o.op === "mark" ? "+" : "-"}${o.key}` : `${o.key}:${o.op} ${o.date?.slice(5)} ${o.amount}`).join(" | "));
  const w = x => `${x.bakiye / 100} g${JSON.stringify(Object.fromEntries(Object.entries(x.gider).map(([k, v]) => [k, v / 100])))}`;
  console.log(`   bugün ${w(r.v)}\n   yeni  ${w((r["v1:genis+kutu+para"] || r["v1:kutu"] || r["v1:genis+kutu+tam"]))}\n   eskiden yeniye ${w(r.r1)}\n   baştan ${w(r.r2)}`);
}
