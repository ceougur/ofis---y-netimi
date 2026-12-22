import { yerlestir, kaynak } from "/root/destek-ortam/ana-yedek/yedek-ana/254-musteri/resim-yolu/yerlesim.mjs";
const Y = { w: 1600, h: 1200 }, D = { w: 1200, h: 1600 }, G = { w: 1920, h: 1080 }, U = { w: 1080, h: 2340 }, P = { w: 4000, h: 1000 };
const L = { "1 yatay": [Y], "1 dikey": [D], "2 yatay": [Y, Y], "2 geniş": [G, G], "2 dikey": [D, D], "2 karışık": [Y, D], "3 yatay": [Y, Y, Y], "3 dikey": [D, D, D], "3 karışık": [Y, D, D], "3 geniş": [G, G, G], "4 yatay": Array(4).fill(Y), "4 dikey": Array(4).fill(D), "4 geniş": Array(4).fill(G), "4 karışık": [Y, D, Y, D], "5 yatay": Array(5).fill(Y), "5 karışık": [D, Y, Y, D, G], "6 yatay": Array(6).fill(Y), "6 dikey": Array(6).fill(D), "7 yatay": Array(7).fill(Y), "8 yatay": Array(8).fill(Y), "9 karışık": [Y, D, G, Y, D, G, Y, D, G], "10 yatay": Array(10).fill(Y), "12 yatay": Array(12).fill(Y), "20 yatay": Array(20).fill(Y), "ekran görüntüsü": [U, U], "panorama": [P, Y, P] };
let kotu = 0; const EK = 2.0, dolu = r => { const h = r.h / r.w, o = Math.min(1, EK / h); return Math.round(h * o * o / EK * 100); };
for (const [ad, l] of Object.entries(L)) {
  const sonuc = [0, 0.2].map(kirp => { const t = performance.now(), r = yerlestir(l, { kirp }), ms = performance.now() - t, k = r.kutu; let kesilen = 0, bozuk = 0;
    k.forEach((q, i) => { const [sx, sy, sw, sh] = kaynak(l[i].w, l[i].h, q); kesilen = Math.max(kesilen, 1 - sw / l[i].w, 1 - sh / l[i].h); if (Math.abs((q.w / q.h) / (sw / sh) - 1) > 0.002 || sx < 0 || sy < 0) bozuk++; });
    const tasan = k.filter(q => q.x < 0 || q.y < 0 || q.x + q.w > r.w || q.y + q.h > r.h).length, cakis = k.some((p, i) => k.some((q, j) => j > i && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h));
    const sinir = kirp ? 0.21 : 0.01, kotuMu = bozuk || tasan || cakis || kesilen > sinir || ms > 200; if (kotuMu) { kotu++; console.log("KÖTÜ", ad, kirp, { bozuk, tasan, cakis, kesilen, ms }); }
    return `%${String(dolu(r)).padStart(3)} dolu · ${Object.values(k.reduce((s, q) => { s[q.y] = (s[q.y] || 0) + 1; return s; }, {})).join("+").padEnd(9)} · en küçük %${String(Math.round(Math.min(...k.map(q => q.w)) / r.w * Math.min(1, EK / (r.h / r.w)) * 100)).padStart(3)} · kesilen %${String(Math.round(kesilen * 100)).padStart(2)}`; });
  console.log(ad.padEnd(16), sonuc[0], " | ", sonuc[1]);
}
console.log(kotu ? "KIRMIZI " + kotu : "YEŞİL");
