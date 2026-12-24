// Devri Yenile'nin fiyat birleşimi: iki dosyada (oturum / yeni yıl) ayrı ayrı yürüyen adımlar, tek dosyada yazılış sırasıyla yürüyen ikizle aynı mı? (dosyasız)
import { pathToFileURL } from "node:url";
const L = await import(pathToFileURL(`${process.env.KOK}/server/lib/stock-price.mjs`).href);
const { near, takesPrice, replayPrices, mergePrices } = L;
const rastgele = seed => { let x = seed >>> 0; return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const an = (n, ms = 0) => new Date(Date.UTC(2026, 11, 1) + n * 3600_000 + ms).toISOString();
const kahin = (ilk, isler, yok) => { let kart = ilk; const fiyat = new Map(); for (const is of isler) { if (is.belge && yok.has(is.belge)) continue; if (is.tur === "elle" || is.tur === "ilk") kart = is.fiyat; else if (is.tur === "duzelt" && is.fiyat !== fiyat.get(is.belge) && near(kart, fiyat.get(is.belge))) kart = is.fiyat; if (is.belge) fiyat.set(is.belge, is.fiyat); } return kart; };
const sirala = rows => rows.sort((a, b) => (a.changedAt < b.changedAt ? -1 : a.changedAt > b.changedAt ? 1 : a.id - b.id));
class Dosya {
  constructor(kart, rows = [], no = 0) { this.kart = kart; this.rows = rows.map(r => ({ ...r })); this.no = no; }
  kopya() { return new Dosya(this.kart, this.rows, this.no); }
  yaz(i, sourceId, fiyat, was) { const alir = takesPrice(this.kart, was); const yeni = alir ? fiyat : this.kart; this.rows.push({ id: (this.no += 1), oldPrice: this.kart, newPrice: yeni, changedAt: an(i, 3), sourceId, sourcePrice: sourceId ? fiyat : null, sourceWas: was }); this.kart = yeni; }
  sil(belge) { const removed = new Set(this.rows.filter(r => r.sourceId === belge).map(r => r.id)); if (!removed.size) return; const { updates, card } = replayPrices(this.rows, { removed, card: this.kart }); for (const u of updates) Object.assign(this.rows.find(r => r.id === u.id), u); this.kart = card; this.rows = this.rows.filter(r => !removed.has(r.id)); }
}
const bosluk = rows => rows.map((r, i) => ({ ...r, gap: i > 0 && !near(r.oldPrice, rows[i - 1].newPrice) }));
const N = Number(process.env.N || 20000), r = rastgele(Number(process.env.SEED || 2551));
let fark = 0, fark2 = 0; const ornek = [];
for (let d = 0; d < N; d += 1) {
  const havuz = [100, 110, 120, 1000, 61.4]; const para = () => (r() < 0.5 ? havuz[Math.floor(r() * 5)] : Math.round((10 + r() * 990) * 100) / 100); const sec = a => a[Math.floor(r() * a.length)];
  const ilk = para(); const kaynak = new Dosya(ilk); const isler = []; const yok = new Set(); const log = [`ilk ${ilk}`]; let no = 0, i = 0;
  const adim = (dosya, canli, ad, { elle = true } = {}) => { const k = r(); const liste = [...canli.keys()];
    if (k < 0.45 || !liste.length) { const b = `${ad}${(no += 1)}`; const f = para(); canli.set(b, f); isler.push({ tur: "ilk", belge: b, fiyat: f }); dosya.yaz(i, b, f, null); log.push(`${ad} alış ${b} ${f}`); }
    else if (k < 0.7) { const b = sec(liste); const once = canli.get(b), f = para(); if (f === once) return false; canli.set(b, f); isler.push({ tur: "duzelt", belge: b, fiyat: f }); dosya.yaz(i, b, f, once); log.push(`${ad} düzelt ${b} ${once}→${f}`); }
    else if (k < 0.85 && elle) { const f = para(); if (f === dosya.kart) return false; isler.push({ tur: "elle", fiyat: f }); dosya.yaz(i, "", f, null); dosya.rows.at(-1).sourcePrice = null; log.push(`${ad} elle ${f}`); }
    else if (ad !== "") { const b = sec(liste); yok.add(b); canli.delete(b); dosya.sil(b); log.push(`${ad} SİL ${b}`); }
    else return false;
    i += 1; return true; };
  const eski = new Map(); for (let k = 0, n = Math.floor(r() * 5); k < n; k += 1) adim(kaynak, eski, "");
  const oturum = kaynak.kopya(), yeniYil = kaynak.kopya(); const ocak = new Map();
  for (let k = 0, n = 1 + Math.floor(r() * 7); k < n; k += 1) if (r() < 0.5) adim(oturum, eski, "O", { elle: false }); else adim(yeniYil, ocak, "Y");
  // mergeCardPrices'in seçimi: yeni yılın kendi satırları = tabanda ve oturumda olmayanlar
  const ortak = new Set([...kaynak.rows, ...oturum.rows].map(x => x.changedAt));
  const s = bosluk(oturum.rows), y = bosluk(yeniYil.rows);
  const { rows, card } = mergePrices({ session: s, january: y.filter(x => !ortak.has(x.changedAt)), start: s[0]?.oldPrice ?? oturum.kart });
  const beklenen = kahin(ilk, isler, yok); log.push(`BİTİR`);
  if (!near(card, beklenen)) { fark += 1; ornek.push(`${log.join(" | ")} → ${card}, beklenen ${beklenen}`); continue; }
  // sonra yeni yılda bir ocak alışı daha silinir
  const kalan = [...ocak.keys()]; if (!kalan.length) continue; const son = new Dosya(card, rows.map((x, k) => ({ ...x, id: k + 1 })), rows.length); const b = sec(kalan); yok.add(b); son.sil(b); log.push(`Y SİL ${b}`);
  const b2 = kahin(ilk, isler, yok); if (!near(son.kart, b2)) { fark2 += 1; ornek.push(`${log.join(" | ")} → ${son.kart}, beklenen ${b2}`); }
}
console.log(`${N} dizi · Bitir'de fark ${fark} · sonraki silmede fark ${fark2}`); ornek.sort((a, b) => a.length - b.length); for (const o of ornek.slice(0, 6)) console.log("  ", o);
