// node kiyas.mjs <ön ad> : <ön ad>-yeni.json, -onceki.json, -eski.json
import { readFileSync } from "node:fs";
const ad = process.argv[2], en = Number(process.argv[3] || 6);
const [Y, O, E] = ["yeni", "onceki", "eski"].map(k => { try { return JSON.parse(readFileSync(`${ad}-${k}.json`, "utf8")); } catch { return null; } });
const ok = s => s && s.bakiye === s.bekBak;
const say = {}; const list = [];
Y.forEach((y, i) => { const k = `Y${ok(y) ? "+" : "-"}O${O ? (ok(O[i]) ? "+" : "-") : "?"}E${E ? (ok(E[i]) ? "+" : "-") : "?"}`; say[k] = (say[k] || 0) + 1; if (!ok(y)) list.push({ k, n: y.adim.length, y, o: O?.[i], e: E?.[i] }); });
console.log(JSON.stringify(say));
for (const x of list.sort((a, b) => (b.k.includes("+") - a.k.includes("+")) || a.n - b.n).slice(0, en)) {
  console.log("----", x.k, "no", x.y.i, "al", x.y.al.map(a => a.date.slice(5) + ":" + a.amount).join(" "), "| mal", x.y.mal.map(a => a.date.slice(5) + ":" + a.amount).join(" "));
  x.y.durumlar.forEach((d, j) => console.log("   ", d.adim.padEnd(22), "Y", JSON.stringify(d.sonra), "O", JSON.stringify(x.o?.durumlar[j]?.sonra), "E", JSON.stringify(x.e?.durumlar[j]?.sonra)));
  console.log("    doğru", JSON.stringify(x.y.dogru), "bakiye doğru", x.y.bekBak, "Y", x.y.bakiye, "O", x.o?.bakiye, "E", x.e?.bakiye, x.y.P.join("; "));
}
const sf = Y.filter(y => y.sozFark.length); console.log("söz farkı", sf.length);
for (const y of sf.slice(0, 4)) console.log("  ", y.i, y.adim.join(" > "), JSON.stringify(y.sozFark));
