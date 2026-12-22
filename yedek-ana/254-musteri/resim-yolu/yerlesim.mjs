// Seçilen resimlerin tek görselde yerleşimi: TELEFON ekranını doldursun (kullanıcı 22.12.2026), okuma sırası değişmez. kirp = 0 iken hiçbir resim kırpılmaz;
// kirp = 0.2 iken ekranı doldurmak için bütün resimler aynı payla, bir yönde toplam en çok %20 (her kenardan en çok %10) kırpılır; kaynak dikdörtgenini kaynak() verir.
// Girdi: [{ w, h }]; çıktı: { w, h, kutu: [{ x, y, w, h }] }. ekran = görsele ayrılan yükseklik / genişlik; uzun = uzun kenar (piksel); ara = beyaz çizgi (genişliğe oran).
// Düzen: alt alta satırlar; satırda yan yana 1–3 hücre; hücre tek resim ya da alt alta 2–3 resim. Her düğümün yüksekliği genişliğin doğrusudur (h = a·w + b), kırpma gerekmez.
export function yerlestir(resimler, { uzun = 3200, ara = 0.008, ekran = 1.9, kirp = 0, pay = 0 } = {}) {
  const n = resimler.length; if (!n) return { w: 0, h: 0, kutu: [] };
  const yaprak = i => ({ i, a: resimler[i].h / resimler[i].w, b: 0 });
  const alt = c => c.length === 1 ? c[0] : { alt: c, a: c.reduce((t, d) => t + d.a, 0), b: c.reduce((t, d) => t + d.b, 0) + ara * (c.length - 1) };
  const yan = c => { if (c.length === 1) return c[0]; const p = c.reduce((t, d) => t + 1 / d.a, 0); return { yan: c, a: 1 / p, b: (c.reduce((t, d) => t + d.b / d.a, 0) - ara * (c.length - 1)) / p }; };
  const satirlar = (i, k) => {                                             // i'den başlayan k resimlik bir satırın bütün hâlleri
    const s = [], kur = (j, hucre) => { if (j === i + k) { if (hucre.length > 1 || k === 1) s.push(yan(hucre)); return; } if (hucre.length === 3) return;
      for (let m = 1; m <= 3 && j + m <= i + k; m++) kur(j + m, [...hucre, alt(Array.from({ length: m }, (_, q) => yaprak(j + q)))]); };
    kur(i, []); return s;
  };
  const kutula = (d, x, y, w, cikti) => {
    const h = d.a * w + d.b;
    if (d.alt) { let t = y; for (const c of d.alt) { const ch = c.a * w + c.b; kutula(c, x, t, w, cikti); t += ch + ara; } }
    else if (d.yan) { let t = x; for (const c of d.yan) { const cw = (h - c.b) / c.a; kutula(c, t, y, cw, cikti); t += cw + ara; } }
    else cikti[d.i] = { x, y, w, h };
    return cikti;
  };
  let iyi = null;
  const dene = (s, adet) => {
    const d = alt(s), H0 = d.a + d.b, f = Math.min(1 / (1 - kirp), Math.max(1 - kirp, ekran / H0)), H = H0 * f, kutu = kutula(d, 0, 0, 1, []).map(q => ({ ...q, y: q.y * f, h: q.h * f })), k = Math.min(1, ekran / H);
    if (kutu.some(q => !(q.w > 0 && q.h > 0))) return;
    const dolu = H * k * k / ekran, enKucuk = Math.min(...kutu.map(q => Math.sqrt(q.w * q.h))) * k;   // ekranı doldurma payı; telefonda en küçük resmin kenarı (genişlik = 1)
    let puan = dolu ** 2 * Math.min(1, enKucuk / 0.43) ** 2;
    puan *= 1 - 0.25 * (1 - Math.min(f, 1 / f));                           // aynı doluluğa az kırpmayla ulaşan düzen önde
    if (pay) { const d = bilgiYeri(kutu, 1, pay, { ara }); puan *= (0.1 + 0.9 * d.bilgi) ** 2 * (0.85 + 0.15 * d.ilk); }   // pay = bilgi bölümünün yüksekliği / genişlik: bilgi sohbette görünsün, ilk resim de
    if (adet[0] === 1) puan *= 1.02;                                       // eşitlikte: ilk resim büyük, düzen simetrik
    if (adet.every((v, i) => v === adet.at(-1 - i))) puan *= 1.02;
    if (!iyi || puan > iyi.puan + 1e-9) iyi = { puan, kutu, H };
  };
  if (n <= 10) { const gez = (i, s, adet) => { if (i === n) return dene(s, adet); for (let k = 1; k <= 9 && i + k <= n; k++) for (const r of satirlar(i, k)) gez(i + k, [...s, r], [...adet, k]); }; gez(0, [], []); }
  else for (let k = 1; k <= 5; k++) for (const bas of new Set([n % k || k, k])) { const s = [], adet = []; for (let i = 0; i < n;) { const m = Math.min(i ? k : bas, n - i); s.push(yan(Array.from({ length: m }, (_, q) => yaprak(i + q)))); adet.push(m); i += m; } dene(s, adet); }
  const B = uzun / Math.max(1, iyi.H), yuv = v => Math.round(v * B);       // kenarlar yuvarlanır: komşu kutular arasında boşluk kaymaz
  return { w: yuv(1), h: yuv(iyi.H), kutu: iyi.kutu.map(q => { const x = yuv(q.x), y = yuv(q.y); return { x, y, w: yuv(q.x + q.w) - x, h: yuv(q.y + q.h) - y }; }) };
}
// Resmin (en × boy) kutuya oranı bozulmadan sığan orta parçası: [sx, sy, sw, sh]. Kırpma yokken resmin tamamıdır.
export function kaynak(en, boy, q) { const o = Math.max(q.w / en, q.h / boy), sw = Math.min(en, q.w / o), sh = Math.min(boy, q.h / o); return [(en - sw) / 2, (boy - sh) / 2, sw, sh]; }
// Bilgi bölümünün yeri. WhatsApp sohbette uzun resmin yalnız ORTASINI gösterir (boy / en 1,41; kullanıcının 22.12.2026 ekran görüntüsünden ölçüldü), tamamı dokununca açılır.
// Satırlar aynen kalır; bilgi, tamamı o orta bölümde kalacak biçimde iki satırın arasına girer; ilk resim de orta bölümde kalsın diye ikinci satır en üste alınabilir (zorla: 0 / 1 = yalnız deneme).
export const GOR = 1.41;
export function bilgiYeri(kutu, W, pay, { ara = 0.008, zorla } = {}) {
  const g = W > 1 ? Math.round(ara * W) : ara, satir = []; let iyi = null;
  for (const i of [...kutu.keys()].sort((a, b) => kutu[a].y - kutu[b].y)) { const q = kutu[i], s = satir.at(-1); if (!s || q.y >= s.alt - 1e-9) satir.push({ ust: q.y, alt: q.y + q.h, i: [i] }); else { s.i.push(i); s.alt = Math.max(s.alt, q.y + q.h); } }
  const dizi = [satir, ...(satir.length > 2 ? [[satir[1], satir[0], ...satir.slice(2)]] : [])];
  dizi.forEach((dz, d) => { if (zorla !== undefined && d !== Math.min(zorla, dizi.length - 1)) return;
    for (let c = 1; c <= dz.length; c++) {
      const cikti = []; let y = 0, bilgiY = 0, ana = 0;
      dz.forEach((s, j) => { if (s === satir[0]) ana = y; for (const i of s.i) cikti[i] = { ...kutu[i], y: kutu[i].y - s.ust + y }; y += s.alt - s.ust; if (j === c - 1) { bilgiY = y; y += pay; } else if (j < dz.length - 1) y += g; });
      const u = Math.max(0, (y - GOR * W) / 2), gorunen = (a, h) => Math.max(0, Math.min(a + h, y - u) - Math.max(a, u)) / h, b = gorunen(bilgiY, pay), m = gorunen(ana, satir[0].alt - satir[0].ust);
      const puan = b * 10 + m - d * 0.05 + c * 0.001;                       // önce bilgi, sonra ilk resim; eşitlikte sıra değişmez, bilgi aşağıda durur
      if (!iyi || puan > iyi.puan + 1e-9) iyi = { puan, h: y, bilgiY, kutu: cikti, bilgi: b, ilk: m, sira: d, sonra: c };
    } });
  return iyi;
}
