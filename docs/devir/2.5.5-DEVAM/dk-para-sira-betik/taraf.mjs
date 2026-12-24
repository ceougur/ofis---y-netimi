// node taraf.mjs <girdi.json> <devirli 0/1> <cikti.json> [tek]
import { readFileSync, writeFileSync } from "node:fs"; import { kos } from "./motor.mjs";
const [g, d, c, tek] = process.argv.slice(2); const s = JSON.parse(readFileSync(g));
const okumalar = s.okumalar || ["2027-01-20", "2027-02-28", "2027-06-30", "2027-12-31"];
const cik = new Set(s.cikan || []);
for (let n = 0; n < 8; n += 1) {
  const hucreler = Object.fromEntries(Object.entries(s.hucreler).filter(([no]) => !cik.has(no)));
  try { const r = await kos({ devirli: d === "1", hucreler, tipler: s.tipler, okumalar, ikinci: !tek }); r.cikan = [...cik]; writeFileSync(c, JSON.stringify(r)); console.log("tamam", c, "cikan", [...cik].join()); break; }
  catch (e) { const m = String(e.message); const adlar = [...new Set([...m.matchAll(/C(\d+)_/g)].map(x => x[1]))].filter(x => !cik.has(x)); console.log(`DURDU ${m.slice(0, 1200)} → ${adlar.join()}`); if (!adlar.length) { console.log(e.stack.slice(0, 500)); process.exitCode = 3; break; } adlar.forEach(x => cik.add(x)); }
}
