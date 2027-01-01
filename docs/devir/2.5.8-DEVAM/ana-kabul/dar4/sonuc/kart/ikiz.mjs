// Ölçü 3: geri alınan işlem hiç yapılmamış gibi. argv: ağaç, tohum, adet, devirli, ayar, arada işlem sayısı üst sınırı
import { kur, yurut, kisa, rng, yalin } from "./lib.mjs"; import { uret } from "./gen.mjs";
const [, , tree, s0, n, dev = "0", ayar = "{}", ara = "1", cift = "", goster = "2"] = process.argv; const A = await kur(tree); const ay = JSON.parse(ayar);
const CIFT = { iade: "iptal", indirim: "eSil", tahsilat: "eSil", alacak: "eSil", karttan: "kSil", mahsup: "mKal", pSil: "pGeri", bSil: "bGeri", iSil: "eGeri", tSil: "eGeri", krSil: "kGeri", fDuz: "fDuz", bDuz: "bDuz", iDuz: "eDuz" };
const H = {}, bilgi = {};
for (let s = +s0; s < +s0 + +n; s++) {
  const R = rng(s * 7 + 3), ops = uret(s, ay); const ilk = ops.findIndex(o => o[0] && /^e\d/.test(o[2])); const kurulum = ilk < 0 ? ops.length : ilk;
  const at = R.int(kurulum, ops.length), son = Math.min(ops.length, at + R.int(0, +ara)); const oncul = ops.slice(0, at);
  const isler = ops.filter(o => ["taksitli", "fatura", "borc"].includes(o[1])); const J = R.pick(isler); const j = J[2];
  const gun = (at ? ops[at - 1][0] : ops[0][0]); const gun2 = son > at ? ops[son - 1][0] : gun;
  const bul = t => R.pick(oncul.filter(o => o[1] === t).length ? oncul.filter(o => o[1] === t) : [null]);
  const ad = t => ({ iSil: bul("indirim"), tSil: bul("tahsilat") || bul("alacak"), krSil: bul("karttan"), iDuz: bul("indirim") })[t];
  const aday = (cift ? cift.split(",") : Object.keys(CIFT)).filter(t => { if (/^(iSil|tSil|krSil|iDuz)$/.test(t)) return ad(t); if (t === "iade" || t === "fDuz") return J[1] !== "borc"; if (t === "bSil" || t === "bDuz") return J[1] === "borc"; if (t === "mahsup") return J[1] !== "taksitli"; return true; });
  if (!aday.length) continue; const t = R.pick(aday); const u = R.int(2, Math.max(2, Math.floor(J[3] / 15))) * 10; let x, y;
  if (["iade", "karttan", "mahsup"].includes(t)) { x = [gun, t, "Z", j, u]; y = [gun2, CIFT[t], "Z"]; }
  else if (t === "indirim") { x = [gun, t, "Z", j, u, R.pick(["equal", "last"])]; y = [gun2, "eSil", "Z"]; }
  else if (t === "tahsilat" || t === "alacak") { x = [gun, t, "Z", u]; y = [gun2, "eSil", "Z"]; }
  else if (t === "pSil" || t === "bSil") { x = [gun, t, j]; y = [gun2, CIFT[t], j]; }
  else if (t === "fDuz" || t === "bDuz") { x = [gun, t, j, Math.max(100, J[3] + R.pick([-3, -2, -1, 1, 2]) * 100)]; y = [gun2, t, j, J[3]]; }
  else if (t === "iDuz") { const o = ad(t); x = [gun, "eDuz", o[2], "credit", Math.max(10, o[4] - 10 * R.int(1, 5)), o[0]]; y = [gun2, "eDuz", o[2], "credit", o[4], o[0]]; }
  else { const o = ad(t); x = [gun, t === "krSil" ? "kSil" : "eSil", o[2]]; y = [gun2, CIFT[t], o[2]]; }
  H[`${s}a`] = [...oncul, x, ...ops.slice(at, son), y, ...ops.slice(son)]; H[`${s}b`] = ops; bilgi[s] = { t, ara: ops.slice(at, son).map(o => o[1]).join("+") || "-", x: JSON.stringify(x), y: JSON.stringify(y), xi: at, yi: at + 1 + son - at };
}
const okuma = ["2026-12-15", "2027-01-20", "2027-02-20", "2027-04-15", "2027-06-30"];
const r = await yurut(A, { hucreler: H, okuma, devirli: dev === "1" });
const say = {}, orn = {}, red = {};
for (const s of Object.keys(bilgi)) {
  const b = bilgi[s], a = r[`${s}a`], z = r[`${s}b`]; const k = `${b.t} [${b.ara}]`; const q = (say[b.t] ||= { top: 0, fark: 0, red: 0 }); q.top++;
  const f = l => l.map(x => x.replace(/^\d+:/, "").replace(/\d+[.,\d]*/g, "#").slice(0, 170)).join("|");
  if (a.log.length !== z.log.length || a.log.length) { q.red++; const kk = b.t + ": " + f(a.log); red[kk] = (red[kk] || 0) + 1; continue; }
  const son = H[`${s}a`].at(-1)[0]; const g2 = b.y.slice(2, 12);
  const g = okuma.find(g => g >= g2 && yalin(a[g]) !== yalin(z[g])); if (g) { q.fark++; (orn[b.t] ||= []).push([s, g, b]); }
}
console.log(say, r.MUT || "ok"); console.log(red);
for (const [t, l] of Object.entries(orn)) { console.log("=====", t, l.length, l.map(x => x[0]).join(",")); l.sort((a, b) => H[a[0] + "a"].length - H[b[0] + "a"].length); for (const [s, g, b] of l.slice(0, +goster)) console.log(s, "X", b.x, "Y", b.y, "\n   ", JSON.stringify(H[s + "a"]), "\n   ", g, "geri alınan:", kisa(r[s + "a"][g]), "\n        hiç yapılmamış:", kisa(r[s + "b"][g])); }
