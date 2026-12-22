import { yerlestir } from "/root/destek-ortam/ana-yedek/yedek-ana/254-musteri/resim-yolu/yerlesim.mjs";
const Y = { w: 1600, h: 1200 }, D = { w: 1200, h: 1600 }, G = { w: 1920, h: 1080 };
let kotu = 0;
for (const [ad, l] of Object.entries({ "1 yatay": [Y], "1 dikey": [D], "2 yatay": [Y, Y], "2 dikey": [D, D], "3 yatay": [Y, Y, Y], "3 dikey": [D, D, D], "3 karışık": [Y, D, D], "3 geniş": [G, G, G], "4 yatay": Array(4).fill(Y), "4 dikey": Array(4).fill(D), "4 geniş": Array(4).fill(G), "4 karışık": [Y, D, Y, D], "5 yatay": Array(5).fill(Y), "5 dikey": Array(5).fill(D), "6 yatay": Array(6).fill(Y), "6 dikey": Array(6).fill(D), "7 yatay": Array(7).fill(Y), "7 karışık": [Y, D, Y, D, D, Y, Y], "8 yatay": Array(8).fill(Y), "9 yatay": Array(9).fill(Y), "10 yatay": Array(10).fill(Y), "10 dikey": Array(10).fill(D), "12 yatay": Array(12).fill(Y), "20 yatay": Array(20).fill(Y), "panorama+2": [{ w: 4000, h: 900 }, Y, Y] })) {
  const t = performance.now(), r = yerlestir(l), ms = performance.now() - t, k = r.kutu, EK = 2.0, o = Math.min(1, EK / (r.h / r.w));
  const bozuk = k.filter((q, i) => Math.abs(q.w / q.h / (l[i].w / l[i].h) - 1) > 0.01).length, tasan = k.filter(q => q.x < 0 || q.y < 0 || q.x + q.w > r.w || q.y + q.h > r.h).length;
  const cakis = k.some((p, i) => k.some((q, j) => j > i && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h));
  const alan = k.reduce((s, q) => s + q.w * q.h, 0) / (r.w * r.h); if (bozuk || tasan || cakis) kotu++;
  console.log(ad.padEnd(11), `${r.w}x${r.h}`.padEnd(10), "boy/en", (r.h / r.w).toFixed(2), "| telefon ekranının dolusu %" + Math.round(r.h / r.w * o * o / EK * 100), "| en küçük resim genişliği %" + Math.round(Math.min(...k.map(q => q.w)) / r.w * o * 100), "| satırlar", Object.values(k.reduce((m, q) => { m[q.y] = (m[q.y] || 0) + 1; return m; }, {})).join("+"), `| görselde resim payı %${(alan * 100).toFixed(1)}`, bozuk || tasan || cakis ? `KÖTÜ ${bozuk} ${tasan} ${cakis}` : "", `| ${ms.toFixed(0)} ms`);
}
console.log(kotu ? "KIRMIZI " + kotu : "YEŞİL");
