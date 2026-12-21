// (d) Oturumda okunan sayılar = Bitir'den sonra arşivin sayıları (K ve ara günler: mizan satırları, bilanço, gelir tablosu, stok değeri). Mutabakat bölümü / madde sayısı bütün zamanları okur (oturumda Ocak satırları var) — karşılaştırma dışı.
import { K, ac, arsiv, bitir, ekranlar, fark, kapat, oturumda, takas, veri, yenileBaslat, yurut } from "./ortak.mjs";
const D = { a: [["kilit", "2026-10-31"], ["fiyat", "u1", 130], ["gider", "2026-11-20"], ["kilit", "2026-11-30"], ["fiyat", "u1", 150], ["alis", "u2", "2026-12-07", 3, 99], ["kilit", K]],
  b: [["kilit", "2026-10-31"], ["tur", "u3", "service"], ["satis", "u2", "2026-11-12", 4, 90], ["kilit", K], ["kilit", "2026-11-15"], ["sil", "u3"], ["cikis", "u1", "2026-12-20", 2], ["kilit", K]] };
const sade = o => Object.fromEntries(Object.entries(o).filter(([k]) => /^(mizan|bilanço|gelir|stok 20)/.test(k)).map(([k, v]) => { if (!k.startsWith("mizan")) return [k, v]; const { reconciliation, entryCount, ...r } = v; return [k, r]; }));
for (const [ad, adim] of Object.entries(D)) {
  const o = await ac(); await veri(o); await takas(o.api, { company: o.company }); const job = await yenileBaslat(o.api, o.company);
  const d = await yurut(o, adim, job); const e = sade(await ekranlar(o, oturumda(o, job))); const b = await bitir(o.api, job); const a = sade(await ekranlar(o, arsiv(o))); const f = fark(e, a);
  console.log(ad, d.map(x => x.at(-2)).join(" "), "Bitir", b.state, "ekran", Object.keys(e).length, "aktif oturum", e[`bilanço ${K}`].toplamlar.aktifMinor, "arşiv", a[`bilanço ${K}`].toplamlar.aktifMinor, "farklı ekranlar", [...new Set(fark(e, a, "", [], 9999).map(x => x.split("/")[1].split(":")[0]))].join(", ") || "yok");
}
await kapat(); process.exit(0);
