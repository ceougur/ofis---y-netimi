// son-o1 İş 6 — kdvMahsupSonrasiAylar saf işlev ölçümü (bellekteki ay / mahsup listeleri; yeni SQL yok). Yeni kod ↔ taban aynı girdiyle.
import path from "node:path";
import { pathToFileURL } from "node:url";
const { kdvMahsupSonrasiAylar } = await import(pathToFileURL(path.join(process.argv[2], "server/lib/devir/preflight.mjs")).href);
const months = new Map();
const active = [];
for (let y = 2017; y <= 2026; y += 1) for (let m = 1; m <= 12; m += 1) {
  const month = `${y}-${String(m).padStart(2, "0")}`;
  months.set(month, { out: 100000 + m, input: 60000 - (m === 12 && y === 2026 ? 6000 : 0) });
  active.push({ month, outMinor: 100000 + m, inMinor: 60000 });
}
const N = 2000;
let rows = 0;
const t0 = process.hrtime.bigint();
for (let i = 0; i < N; i += 1) rows += kdvMahsupSonrasiAylar({ months, active, K: "2026-12-31", lock: "" }).length;
const ms = Number(process.hrtime.bigint() - t0) / 1e6;
console.log(JSON.stringify({ kod: process.argv[2], ay: months.size, mahsup: active.length, tekrar: N, toplamMs: Math.round(ms), cagriBasinaMs: +(ms / N).toFixed(3), satir: rows / N }));
