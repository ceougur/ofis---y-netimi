export const rast = t => { let a = t >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; return { r, sec: d => d[Math.floor(r() * d.length)], sans: p => r() < p }; };
const iki = n => String(n).padStart(2, "0");
/** profil: "satis" müşteri ağırlıklı, "karma" iki yön */
export function hucre(z, { sinif = "karma", ocakOnce = 0.35 } = {}) {
  const { r, sec, sans } = z;
  const ara = (a, b) => a + Math.floor(r() * (b - a + 1));
  const ops = []; let no = 0;
  const son = { fatura: [], alis: [], kart: [], kayit: [], kartKayit: [], cek: [], silinen: [], mahsup: 0, iade: [] };
  const ekle = o => { ops.push({ no: ++no, ...o }); return no; };
  const T = () => sec([50, 70, 100, 130, 150, 200, 250, 300, 400, 500]);
  const V = () => sec(["2026-12-10", "2026-12-20", "2026-12-31", "2027-01-05", "2027-01-10", "2027-01-25", "2027-02-10", "2027-03-10", "2027-04-10", "2027-07-01"]);
  const gunSec = donem => donem === 0 ? sec([`2026-11-${iki(ara(2, 28))}`, `2026-12-${iki(ara(1, 30))}`]) : donem === 1 ? `2027-01-0${ara(1, 4)}` : sec([`2027-01-${iki(ara(5, 30))}`, `2027-01-${iki(ara(5, 30))}`, `2027-02-${iki(ara(1, 27))}`, `2027-0${ara(3, 6)}-${iki(ara(1, 28))}`]);
  const alt = d => (d === 2 ? "2027-01-01" : "2026-10-01");
  const tarihOf = (gun, d) => { if (!sans(0.25)) return gun; const g = new Date(`${gun}T12:00:00Z`); g.setUTCDate(g.getUTCDate() - ara(1, 20)); const x = g.toISOString().slice(0, 10); return x < alt(d) ? alt(d) : x; };
  const islem = (gun, d) => {
    const tarih = tarihOf(gun, d); const b = { gun, tarih };
    const f = son.fatura, k = son.kart;
    const aday = [
      [d ? 1 : 3, () => f.push(ekle({ ...b, tur: "satis", tutar: T(), vade: sans(0.8) ? V() : "" }))],
      [d ? 0.5 : 1.2, () => { const n = ekle({ ...b, tur: "satis", tutar: sec([300, 400, 600]), pesin: sans(0.3) ? 100 : 0, taksit: sec([2, 3]), ilk: V() }); f.push(n); k.push(`${n}k`); }],
      [d ? 0.8 : 1.5, () => son.kayit.push(ekle({ ...b, tur: "kayit", yon: "debt", tutar: T(), vade: sans(0.6) ? V() : "", soz: "" }))],
      [0.4, () => son.kayit.push(ekle({ ...b, tur: "kayit", yon: "credit", tutar: T(), vade: "" }))],
      [2, () => son.kayit.push(ekle({ ...b, tur: "kayit", yon: "in", tutar: T() }))],
      [0.6, () => son.kayit.push(ekle({ ...b, tur: "kayit", yon: "out", tutar: sec([30, 50, 100, 200]) }))],
      [d ? 0.5 : 1.5, () => k.push(ekle({ ...b, tur: "kart", tutar: sec([200, 300, 450, 600]), adet: sec([2, 3, 4]), ilk: V() }))],
      [d ? 0.2 : 0.6, () => k.push(ekle({ ...b, tur: "kart", tutar: 600, taksitler: sec([[], [["2027-02-10", 200], ["2027-03-10", 200]], [["2026-12-20", 250]]]) }))],
      [d ? 0.4 : 0.6, () => k.push(ekle({ ...b, tur: "kart", mevcut: true, tutar: sec([100, 200, 300]), adet: sec([2, 3]), ilk: V() }))],
      ...(f.length ? [
        [1.2, () => son.kayit.push(ekle({ ...b, tur: "kayit", yon: "in", tutar: T(), ref: sec(f) }))],
        [1, () => son.iade.push(ekle({ ...b, tur: "iade", ref: sec(f), tutar: sec([50, 100, 200]) }))],
        [0.4, () => ekle({ ...b, tur: "iptal", ref: sec([...f, ...son.iade, ...son.alis]) })],
        [0.3, () => ekle({ ...b, tur: "satisDuzelt", ref: sec(f), tutar: T(), vade: V() })],
      ] : []),
      [sinif === "karma" ? 0.7 : 0.15, () => son.alis.push(ekle({ ...b, tur: "alis", tutar: T(), vade: sans(0.7) ? V() : "" }))],
      ...(son.alis.length ? [[0.5, () => son.kayit.push(ekle({ ...b, tur: "kayit", yon: "out", tutar: T(), ref: sec(son.alis) }))], [0.4, () => son.iade.push(ekle({ ...b, tur: "iade", ref: sec(son.alis), tutar: sec([50, 100]) }))]] : []),
      ...(son.alis.length && f.length ? [[0.8, () => ekle({ ...b, tur: "mahsup", ref: sec(f), ref2: sec(son.alis), tutar: sec([50, 100]) })]] : []),
      ...(k.length ? [
        [1.6, () => son.kartKayit.push(ekle({ ...b, tur: "kartKayit", yon: "in", ref: sec(k), tutar: sec([50, 100, 150, 200, 300]), ...(sans(0.6) ? { sira: ara(0, 3) } : {}) }))],
        [0.4, () => son.kartKayit.push(ekle({ ...b, tur: "kartKayit", yon: "out", ref: sec(k), tutar: sec([30, 50, 100]), ...(sans(0.4) ? { sira: ara(0, 3) } : {}) }))],
        [0.4, () => ekle({ ...b, tur: "dagit", ref: sec(k), adet: sec([1, 2, 4]), ilk: V() })],
        [0.5, () => ekle({ ...b, tur: "taksitDuzelt", ref: sec(k), sira: ara(0, 3), vade: V() })],
        [0.2, () => ekle({ ...b, tur: "taksitDuzelt", ref: sec(k), sira: ara(0, 3), tutar: sec([50, 120]) })],
        [0.4, () => ekle({ ...b, tur: "taksitSil", ref: sec(k), sira: ara(0, 3) })],
        [0.2, () => ekle({ ...b, tur: "taksitEkle", ref: sec(k), vade: V(), tutar: sec([50, 100]) })],
        [0.3, () => ekle({ ...b, tur: "kartDurum", ref: sec(k), durum: "closed" })],
        [0.15, () => ekle({ ...b, tur: "kartDurum", ref: sec(k), durum: "active" })],
        [0.15, () => ekle({ ...b, tur: "kartTutar", ref: sec(k), tutar: sec([150, 250, 700]) })],
      ] : []),
      ...(son.kayit.length ? [
        [0.5, () => ekle({ ...b, tur: "kayitDuzelt", ref: sec(son.kayit), tutar: T() })],
        [0.3, () => ekle({ ...b, tur: "kayitDuzelt", ref: sec(son.kayit), tarih })],
        [0.4, () => { const e = sec(son.kayit); ekle({ ...b, tur: "kayitSil", ref: e }); son.silinen.push(e); }],
        ...(f.length ? [[0.4, () => ekle({ ...b, tarih: undefined, tur: "kayitDuzelt", ref: sec(son.kayit), bag: sans(0.4) ? "" : sec(f) })]] : []),
      ] : []),
      ...(son.silinen.length ? [[1, () => ekle({ ...b, tur: "geriYukle", ref: sec(son.silinen) })]] : []),
      ...(son.kartKayit.length ? [[0.3, () => ekle({ ...b, tarih: undefined, tur: "kartKayitDuzelt", ref: sec(son.kartKayit), tutar: sec([50, 100]) })], [0.4, () => { const e = sec(son.kartKayit); ekle({ ...b, tur: "kartKayitSil", ref: e }); son.silinen.push(e); }]] : []),
      [0.6, () => son.cek.push(ekle({ ...b, tur: "cek", tutar: sec([100, 200, 300]), vade: V(), ...(f.length && sans(0.3) ? { ref: sec(f) } : {}) }))],
      ...(son.cek.length ? [[0.8, () => ekle({ ...b, tur: "cekIslem", ref: sec(son.cek), islem: sec(["bounce", "collect", "bounce"]) })], [0.2, () => ekle({ ...b, tur: "cekGeri", ref: sec(son.cek) })]] : []),
      [d ? 0.6 : 0.8, () => ekle({ ...b, tur: "supheli", tutar: sec([50, 100, 150, 200, 300]) })],
      [d ? 0.4 : 0.1, () => ekle({ ...b, tur: "supheliCoz", sira: ara(0, 1) })],
      [d ? 0.2 : 0.05, () => ekle({ ...b, tur: "degersiz", sira: 0, tutar: 50 })],
    ];
    let x = r() * aday.reduce((s, [p]) => s + p, 0);
    for (const [p, g] of aday) { x -= p; if (x <= 0) return g(); }
  };
  const donem = (d, n) => { for (const gun of Array.from({ length: n }, () => gunSec(d)).sort()) islem(gun, d); };
  donem(0, ara(2, 7));
  if (sans(ocakOnce)) { donem(1, ara(1, 2)); }
  donem(2, ara(2, 7));
  return ops;
}
