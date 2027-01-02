// Kartı olmayan / kendi formundan taksitli fatura, yeni fatura, alış, makbuz: iki ağaçta aynı satırlar beklenir
import * as o from "./ortak.mjs";
const { W, bekle, govde } = o;
let x = Number(process.argv[3]); const N = Number(process.argv[4]);
const r = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; const sec = a => a[Math.floor(r() * a.length)];
for (let i = 1; i <= N; i += 1) {
  const tip = sec(["customer", "customer", "supplier", "both"]), kind = sec(["sale", "sale", "purchase", "smm"]); const ek = { kind, taksit: kind === "sale" && r() < 0.4 ? 3 : 0, pesin: r() < 0.3 ? 200 : 0 };
  const adim = []; if (r() < 0.5) adim.push(["25.09", sec(["debt", "credit"]), 300, { due: sec(["2026-11-07", "2026-12-25"]) }]);
  if (r() < 0.4) adim.push(["03.11", sec(["in", "out", "credit"]), sec([200, 500])]);
  adim.push(["05.11", "inv", "A", 900, ek]); const kartli = !ek.taksit && kind === "sale" && r() < 0.4; if (r() < 0.4) adim.push(["07.11", "inv", "B", 600, { kind: sec(["sale", "purchase"]) }]);
  for (let j = 0; j < 3; j += 1) adim.push([`${10 + j}.11`, sec(["in", "out", "credit", "debt"]), sec([100, 200, 300, 450])]);
  let c; try { c = await o.kos({ tip, adim, kaydet: false, yeni: sec([900, 900, 1200, 600]), yeniFatura: true }); } catch (e) { c = { HATA: String(e.message).slice(0, 150).replace(/\n/g, " ") }; }
  console.log(`${i}\t${JSON.stringify(c)}\t${tip} ${JSON.stringify(adim)}`);
}
