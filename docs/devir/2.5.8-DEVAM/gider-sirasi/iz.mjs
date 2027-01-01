// node iz.mjs <ağaç> <çıktı.json> <i> <yol>: diziyi adım adım
import { readFileSync, writeFileSync } from "node:fs";
const [ROOT, F, I, Y] = process.argv.slice(2);
const row = JSON.parse(readFileSync(F)).find(r => r.i === Number(I));
let src = readFileSync(process.env.DIZI, "utf8");
src = src.slice(0, src.indexOf("const say = {"));
process.argv = [process.argv[0], "x", ROOT, "1", "0", "A", "x"];
const tmp = process.env.DIZI.replace("dizi.mjs", "_iz-gecici.mjs");
writeFileSync(tmp, src + `
export { Cari };`);
const { Cari } = await import(tmp);
(await import("node:fs")).rmSync(tmp);
[process.env.GS_YOL, process.env.GS_TET = ""] = (Y === "0" ? "" : Y).split(":");
const c = new Cari(); await c.open(row.p.opening);
for (const op of row.p.ops) { const before = c.ret.length; await c.run(op); const s = await c.sonuc(); console.log(JSON.stringify(op).padEnd(90), s.bakiye / 100, JSON.stringify(s.gider), c.ret.slice(before).join()); }
process.exit(0);
