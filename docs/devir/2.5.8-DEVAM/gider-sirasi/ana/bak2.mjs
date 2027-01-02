import { readFileSync } from "node:fs";
const [f, ...is] = process.argv.slice(2), K = "v1:genis+kutu+para+geri";
for (const r of JSON.parse(readFileSync(f))) if (is.includes(String(r.i))) {
  const g = x => Object.entries(x.gider).map(([k, v]) => `${k}=${v === null ? "-" : v / 100}`).sort().join(" ");
  console.log(`#${r.i} açılış ${r.p.opening ? r.p.opening.side + r.p.opening.amount : "-"} · ` + r.p.ops.filter(o => o.date).sort((a, b) => (a.date < b.date ? -1 : 1)).map(o => `${o.key}:${o.op} ${o.date.slice(5)} ${o.amount}`).join(" | "));
  for (const [ad, x] of [["bugün", r.v], ["yeni", r[K]], ["baştan", r.r2]]) console.log(`   ${ad.padEnd(7)} ${String(x.bakiye / 100).padStart(10)}  ${g(x)}`);
}
