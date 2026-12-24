// Alış Fiyatı geçmişi: kullanıcının yapabildiği bütün adımlarla rastgele ikiz (dosyasız). KOK=<ağaç> N=<dizi> SEED= KIP=255|254|253
import { pathToFileURL } from "node:url";
const L = await import(pathToFileURL(`${process.env.KOK}/server/lib/stock-price.mjs`).href);
const { NEVER, near, takesPrice, replayPrices, ownOldRows } = L;
export function rastgele(seed) { let x = seed >>> 0; return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const an = (n, ms = 0) => new Date(Date.UTC(2026, 11, 1) + n * 3600_000 + ms).toISOString();
// Kâhin: işlemleri yazılış sırasıyla okuyan kart; silinen belgenin işlemleri hiç okunmaz. Dönüş: her işlemden sonraki fiyat.
function kahin(ilk, isler, yok) {
  let kart = ilk; const fiyat = new Map();
  return isler.map(is => {
    if (is.belge && yok.has(is.belge)) return kart;
    if (is.tur === "elle") kart = is.fiyat;
    else if (is.tur === "ilk") { if (is.fiyat > 0 && !is.yetkisiz) kart = is.fiyat; }
    else if (is.tur === "duzelt" && is.fiyat > 0 && (is.kosulsuz || (is.fiyat !== fiyat.get(is.belge) && near(kart, fiyat.get(is.belge))))) kart = is.fiyat; // 2.5.3 koşulsuz yazıyordu
    if (is.belge) fiyat.set(is.belge, is.fiyat);
    return kart;
  });
}
// Program: routes/stock.mjs'in yaptığı, dosyasız.
class Urun {
  constructor(ilk) { this.kart = ilk; this.rows = []; this.cop = []; this.no = 0; this.belgeler = new Map(); this.eller = []; }
  satir(row) { this.rows.push({ id: (this.no += 1), ...row }); this.rows.sort((a, b) => (a.changedAt < b.changedAt ? -1 : a.changedAt > b.changedAt ? 1 : a.id - b.id)); }
  elle(i, fiyat, eski) { if (fiyat !== this.kart) this.satir({ oldPrice: this.kart, newPrice: fiyat, changedAt: an(i, 3), sourceId: eski ? null : "", sourcePrice: null, sourceWas: null }); this.kart = fiyat; this.eller.push(an(i, 5)); }
  yaz(i, belge, fiyat, was = null) { // takePrice
    const kural = was === null && !(fiyat > 0) ? NEVER : was; const alir = takesPrice(this.kart, kural); const yeni = alir ? fiyat : this.kart;
    this.satir({ oldPrice: this.kart, newPrice: yeni, changedAt: an(i, 3), sourceId: belge, sourcePrice: fiyat, sourceWas: kural }); this.kart = yeni; }
  eskiYaz(i, fiyat) { if (fiyat !== this.kart) this.satir({ oldPrice: this.kart, newPrice: fiyat, changedAt: an(i, 3), sourceId: null, sourcePrice: null, sourceWas: null }); this.kart = fiyat; } // 2.5.4 ve öncesi: yalnız tetikleyici
  sahip(belge) { // settlePrices
    const ilkmi = row => row.sourceWas === null || row.sourceWas < 0;
    if (this.rows.some(row => row.sourceId === belge && ilkmi(row))) return;
    const bilinen = new Set(this.rows.filter(row => row.sourceId && ilkmi(row)).map(row => row.sourceId));
    const docs = [...this.belgeler.values()].filter(doc => !bilinen.has(doc.id)); if (!docs.length) return;
    const { owned, added } = ownOldRows({ rows: this.rows, docs, hands: this.eller, card: this.kart, begin: this.begin ?? (this.rows[0]?.changedAt || "") });
    for (const o of owned) Object.assign(this.rows.find(row => row.id === o.id), o); for (const a of added) this.satir(a); }
  sil(belge) { this.sahip(belge); const removed = new Set(this.rows.filter(row => row.sourceId === belge).map(row => row.id)); if (!removed.size) return; this.yurut({ removed }); this.cop.push(...this.rows.filter(row => removed.has(row.id))); this.rows = this.rows.filter(row => !removed.has(row.id)); }
  don(belge) { const geri = this.cop.filter(row => row.sourceId === belge); this.cop = this.cop.filter(row => row.sourceId !== belge); if (!geri.length) return; this.rows.push(...geri); this.rows.sort((a, b) => (a.changedAt < b.changedAt ? -1 : a.changedAt > b.changedAt ? 1 : a.id - b.id)); this.yurut({ returned: new Set(geri.map(row => row.id)) }); }
  yurut(x) { const { updates, card } = replayPrices(this.rows, { removed: new Set(), returned: new Set(), ...x, card: this.kart }); for (const u of updates) Object.assign(this.rows.find(row => row.id === u.id), u); this.kart = card; }
  gun(i) { return this.rows.find(row => row.changedAt > an(i, 1800_000))?.oldPrice ?? this.kart; } // cutPricesOf: o andan sonraki ilk satırın eski fiyatı
}
export function dene(r, kip) {
  const havuz = [100, 100, 110, 120, 1000, 61.4, 43.25]; const para = () => (r() < (process.env.AYRIK === '1' ? 0 : 0.55) ? havuz[Math.floor(r() * havuz.length)] : Math.round((10 + r() * 990) * 100) / 100);
  const ilk = r() < 0.1 ? 0 : para(); const u = new Urun(ilk); if (kip !== "255") u.begin = an(-1); const isler = []; const yok = new Set(); const log = [`ilk ${ilk}`]; let belgeNo = 0;
  const n = 4 + Math.floor(r() * 8); const guncelleme = kip === "255" ? 0 : 1 + Math.floor(r() * n); const canli = new Map(); // belge → { fiyat, giris }
  const silinen = [];
  for (let i = 0; i < n; i += 1) {
    const eski = i < guncelleme; const k = r(); const liste = [...canli.keys()]; const sec = a => a[Math.floor(r() * a.length)];
    if (k < 0.36 || !liste.length) { // alış ya da stok girişi
      const belge = `B${(belgeNo += 1)}`; const giris = r() < 0.3; const bos = kip === '255' || process.env.BOS === '1'; const yetkisiz = giris && r() < 0.2 && bos; const fiyat = r() < 0.08 && bos ? 0 : para();
      isler.push({ tur: "ilk", belge, fiyat, yetkisiz }); canli.set(belge, { fiyat, giris });
      const doc = { id: belge, price: fiyat, first: { from: an(i), to: an(i, 5) }, edits: [] }; u.belgeler.set(belge, doc);
      if (eski) { if (fiyat > 0 && !yetkisiz) u.eskiYaz(i, fiyat); } else u.yaz(i, belge, yetkisiz ? 0 : fiyat);
      log.push(`${eski ? "eski " : ""}${giris ? "giriş" : "alış"} ${belge} ${fiyat}${yetkisiz ? " yetkisiz" : ""}`);
    } else if (k < 0.62) { // Düzenle (yalnız fatura)
      const belge = sec(liste.filter(b => !canli.get(b).giris)); if (!belge) { i -= 1; continue; }
      const once = canli.get(belge).fiyat; const fiyat = r() < 0.15 ? once : r() < 0.06 && (kip === '255' || process.env.BOS === '1') ? 0 : para(); const doc = u.belgeler.get(belge); const kosulsuz = eski && kip === "253";
      isler.push({ tur: "duzelt", belge, fiyat, kosulsuz }); canli.get(belge).fiyat = fiyat;
      if (eski) { if (fiyat > 0 && (kosulsuz || (fiyat !== once && near(u.kart, once)))) u.eskiYaz(i, fiyat); }
      else { u.sahip(belge); if (fiyat > 0 && fiyat !== once) u.yaz(i, belge, fiyat, once); }
      doc.edits.push({ at: an(i, 5), changed: fiyat !== once }); doc.price = fiyat; log.push(`${eski ? "eski " : ""}düzelt ${belge} ${once}→${fiyat}`);
    } else if (k < 0.74) { const fiyat = para(); if (fiyat === u.kart) { isler.push({ tur: "bos" }); u.eller.push(an(i, 5)); log.push(`${eski ? "eski " : ""}kart kaydedildi (fiyat aynı ${fiyat})`); } else { isler.push({ tur: "elle", fiyat }); u.elle(i, fiyat, eski); log.push(`${eski ? "eski " : ""}elle ${fiyat}`); } }
    else if (k < 0.92 && !eski) { const belge = sec(liste); isler.push({ tur: "sil" }); yok.add(belge); u.sil(belge); u.belgeler.delete(belge); if (canli.get(belge).giris) silinen.push([belge, canli.get(belge)]); canli.delete(belge); log.push(`SİL ${belge}`); }
    else if (!eski && silinen.length) { const [belge, bilgi] = silinen.splice(Math.floor(r() * silinen.length), 1)[0]; isler.push({ tur: "don" }); yok.delete(belge); u.don(belge); u.belgeler.set(belge, { id: belge, price: bilgi.fiyat, first: { from: an(0), to: an(0, 5) }, edits: [] }); canli.set(belge, bilgi); log.push(`GERİ YÜKLE ${belge}`); }
    else { i -= 1; continue; }
  }
  // sonda bir belge daha silinir
  const kalan = [...canli.keys()]; if (kalan.length) { const belge = kalan[Math.floor(r() * kalan.length)]; yok.add(belge); u.sil(belge); log.push(`SİL ${belge}`); }
  const dogru = kahin(ilk, isler, yok); const beklenen = dogru.length ? dogru.at(-1) : ilk;
  const gunFark = isler.map((_, i) => (near(u.gun(i), dogru[i]) ? null : `${i}: ${u.gun(i)}≠${dogru[i]}`)).filter(Boolean);
  return { fark: !near(u.kart, beklenen), gunFark, kart: u.kart, beklenen, log, guncelleme };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const N = Number(process.env.N || 20000), SEED = Number(process.env.SEED || 2550804);
  for (const kip of (process.env.KIP || "255,254,253").split(",")) {
    const r = rastgele(SEED); const f = [], g = []; for (let d = 0; d < N; d += 1) { const s = dene(r, kip); if (s.fark) f.push(s); else if (s.gunFark.length) g.push(s); }
    console.log(`kip ${kip}: ${N} dizi · kart farkı ${f.length} · yalnız gün farkı ${g.length}`);
    for (const [ad, l] of [["KART", f], ["GÜN", g]]) { l.sort((a, b) => a.log.length - b.log.length); for (const s of l.slice(0, Number(process.env.ORNEK || 3))) console.log(`  ${ad} güncelleme ${s.guncelleme}: ${s.log.join(" | ")} → kart ${s.kart}, beklenen ${s.beklenen} ${s.gunFark.slice(0, 3).join(" ")}`); }
  }
}
