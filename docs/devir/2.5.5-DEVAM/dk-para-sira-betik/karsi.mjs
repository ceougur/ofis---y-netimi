/** İki sonuç → farklar [{ no, yer, alan, a, b }] (her carinin ilk ayrışan adımında durur) */
export function karsilastir(x, y, { sozluk = {} } = {}) {
  const fark = [];
  const J0 = x => JSON.stringify(x, (k, v) => (k === "cariden" ? undefined : v));
  const J = x => J0(x)?.replace(/(?:FIS|Borç Yaz)[^" ]*(?= \d+")/g, 'NO');
  const dur = new Set();
  const temiz = (g, yer) => (g && g.kayitlar ? { ...g, kayitlar: g.kayitlar.filter(r => r.split(' ')[1] !== '0'), ...(yer > '2028' && !yer.startsWith('adim') ? { yeni: 0 } : {}) } : g);
  const alanlar = (no, yer, a, b) => { a = temiz(a, yer); b = temiz(b, yer); for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) if (J(a?.[k]) !== J(b?.[k])) fark.push({ no, yer, alan: k, a: J(a?.[k]), b: J(b?.[k]) }); };
  for (const no of Object.keys(x.iz)) if (y.iz[no]) for (const [i, [ya, ga]] of x.iz[no].entries()) {
    if (false) break;
    const [yb, gb] = y.iz[no][i];
    const ol = v => (v === "tamam" ? "tamam" : "olmadi");
    if (ol(ya) !== ol(yb)) { fark.push({ no, yer: `adim ${i}`, alan: yb === "liste" ? "LISTEDE-YOK" : "YANIT", a: ya, b: yb }); dur.add(no); break; }
    if (ga && gb) alanlar(no, `adim ${i}`, ga, gb);
  }
  for (const gun of Object.keys(x.ekran)) {
    const [a, b] = [x.ekran[gun], y.ekran[gun]];
    if (!b) continue;
    for (const no of Object.keys(x.iz)) { if (dur.has(no) || !y.iz[no]) continue; alanlar(no, gun, a.cari[no], b.cari[no]); alanlar(no, gun, a.ek[no], b.ek[no]); }
    if (!dur.size && J(a.ek.defter) !== J(b.ek.defter)) fark.push({ no: "*", yer: gun, alan: "defter", a: J(a.ek.defter), b: J(b.ek.defter) });
    for (const [ad, z] of [["ikiz", a], ["devirli", b]]) if (z.ek.mutabakat !== "yesil") fark.push({ no: "*", yer: gun, alan: `MUTABAKAT ${ad}`, a: z.ek.mutabakat, b: "" });
  }
  return { fark, dur };
}
