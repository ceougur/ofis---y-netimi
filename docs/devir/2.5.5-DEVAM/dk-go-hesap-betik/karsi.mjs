import { readFileSync } from "node:fs"; const [a, b] = process.argv.slice(2).map(f => JSON.parse(readFileSync(f)));
const F = new Map(); const ek = (k, u, x, y) => { const e = F.get(k) || { n: 0, uc: new Set(), o: [x, y] }; e.n++; e.uc.add(u.split("?")[0].replace(/account-[\w-]+/, "ID")); F.set(k, e); };
const yur = (x, y, p, u) => { if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === "object" && typeof y === "object") { if (Array.isArray(x) && Array.isArray(y) && x.length !== y.length) ek(p + " uzunluk", u, x.length, y.length); for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) yur(x[k], y[k], p + "." + (Array.isArray(x) ? "#" : k), u); } else ek(p, u, x, y); };
for (const u of new Set([...Object.keys(a), ...Object.keys(b)])) yur(a[u], b[u], "", u);
console.log("yanıt", Object.keys(a).length, Object.keys(b).length, "200 olmayan", Object.entries(a).filter(([, v]) => v && v[0] !== 200 && typeof v[0] === "number").map(([u, v]) => u + v[0]).join(" "));
for (const [k, e] of F) console.log(e.n, k, [...e.uc].slice(0, 4).join(" , "), "\n      ", JSON.stringify(e.o[0])?.slice(0, 160), "→", JSON.stringify(e.o[1])?.slice(0, 160));
