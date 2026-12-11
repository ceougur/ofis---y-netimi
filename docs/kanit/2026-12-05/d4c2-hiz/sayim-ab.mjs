// D4c TUR 2 — Geri Al ön bilgisinin sayımı (countAfterDevir) eski ↔ yeni, AYNI dosya çiftinde, dönüşümlü 12 tur (ders 53 (a): değişen yol aynı veride önce / sonra).
// Çift: 100 bin verinin 002 dosyası canlı, aynı dosyanın kopyası "yedek" (fark yok — sayım bütün taramaları yine yapar; ölçülen sorgu maliyeti).
// Çağrı: node sayim-ab.mjs <eski kök> <yeni kök> <canlı.sqlite> <yedek.sqlite>
import path from "node:path";
import { pathToFileURL } from "node:url";
const [oldRoot, newRoot, live, backup] = process.argv.slice(2);
const load = async root => (await import(pathToFileURL(path.join(root, "server/lib/devir/undo.mjs")).href)).countAfterDevir;
const eski = await load(oldRoot);
const yeni = await load(newRoot);
const args = { livePath: live, backupPath: backup, cutoff: "2026-12-31", devirAt: "2027-01-05T07:00:00.000Z" };
const times = { eski: [], yeni: [] };
for (let i = 0; i < 12; i += 1) {
  for (const [name, fn] of i % 2 ? [["yeni", yeni], ["eski", eski]] : [["eski", eski], ["yeni", yeni]]) {
    const s = performance.now();
    const out = fn(args);
    times[name].push(Math.round(performance.now() - s));
    if (i === 0) console.log(name, JSON.stringify(out).slice(0, 300));
  }
}
const med = list => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];
for (const name of ["eski", "yeni"]) console.log(`${name}: ${times[name].join(" / ")} ms · medyan ${med(times[name])}`);
