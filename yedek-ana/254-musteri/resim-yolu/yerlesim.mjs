// Seçilen resimlerin tek görselde yerleşimi: hiçbir resim kırpılmaz, sıra değişmez, satırlar tam genişliği doldurur.
// Girdi: [{ w, h }]; çıktı: { w, h, kutu: [{ x, y, w, h }] }. Seçim ölçütü: en küçük resim, WhatsApp'ın uzun kenar sınırına (UZUN) indirildikten sonra en büyük alanı alsın.
export function yerlestir(resimler, { uzun = 3200, ara = 16 } = {}) {
  const oran = resimler.map(r => r.w / r.h), n = oran.length;
  if (!n) return { w: 0, h: 0, kutu: [] };
  const satirBol = kesim => { const s = [[]]; for (let i = 0; i < n; i++) { s.at(-1).push(i); if (i < n - 1 && kesim(i)) s.push([]); } return s; };
  const adaylar = [];
  if (n === 2) adaylar.push(satirBol(() => false));                     // iki resim HER ZAMAN yan yana (kullanıcı 22.12.2026)
  else if (n <= 14) for (let m = 0; m < 1 << (n - 1); m++) adaylar.push(satirBol(i => m >> i & 1));
  else for (let k = 2; k <= Math.ceil(Math.sqrt(n)) + 2; k++) adaylar.push(satirBol(i => (i + 1) % k === 0));
  let iyi = null;
  for (const satirlar of adaylar) {
    const W = 1000, g = ara / uzun * W;                                 // önce göreli ölçü, sonra gerçek boya büyütme
    const boy = satirlar.map(s => (W - g * (s.length - 1)) / s.reduce((t, i) => t + oran[i], 0));
    const H = boy.reduce((t, b) => t + b, 0) + g * (satirlar.length - 1);
    const olcek = 1 / Math.max(W, H);
    const enKucuk = Math.min(...satirlar.flatMap((s, k) => s.map(i => boy[k] * olcek * boy[k] * oran[i] * olcek)));
    const taskin = Math.max(W / H, H / W);                              // sohbet balonunda kırpılmasın: çok uzun / çok yatık cezalı
    const puan = enKucuk / Math.max(1, taskin / 1.5) ** 1.5;
    if (!iyi || puan > iyi.puan + 1e-12) iyi = { puan, satirlar, boy, W, H };
  }
  const b = uzun / Math.max(iyi.W, iyi.H), kutu = Array(n); let y = 0;
  const w = Math.round(iyi.W * b);
  iyi.satirlar.forEach((s, k) => { const h = Math.round(iyi.boy[k] * b); let x = 0; s.forEach((i, j) => { const g = j === s.length - 1 ? w - x : Math.round(iyi.boy[k] * oran[i] * b); kutu[i] = { x, y, w: g, h }; x += g + ara; }); y += h + ara; });
  return { w, h: y - ara, kutu };
}
