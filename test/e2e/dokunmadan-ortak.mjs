// DOKUNMADAN KAYDET (kullanıcı kararı 23.12.2026; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md §2 2b) — senaryo-dokunmadan-{fatura,para,genel}.mjs'in ortak yardımcısı.
// Düzenleme penceresi dolu kayıtla açılır, hiçbir şey değiştirilmeden kaydedilir; veri tabanının ÖNCEKİ ve SONRAKİ hâli burada bütün tablo ve sütunlarıyla karşılaştırılır.
// Serbest olan yalnız: güncelleme anı / yapanı, sürüm sayacı ve iz tabloları. Program kaydı bilerek yeniden yazıyorsa (fatura düzenleme bağlı satırları silip yeniden kurar) yeni kimlik fark
// sayılmaz, İÇERİK karşılaştırılır.
const SERBEST_SUTUN = new Set(["created_at", "updated_at", "created_by", "updated_by", "version", "row_version", "rev", "revision"]);
const IZ_TABLOSU = new Set(["audit_events", "request_keys", "sessions", "integrity_log", "integrity_log_v20", "ledger_snapshot_runs", "ledger_snapshots"]);
const KIMLIK = /[a-z][a-z_]*-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;

/** Veri tabanının bütün tabloları: Map(tablo → satırlar). store: app.store (all(sql)). */
export function oku(store) {
  const out = new Map();
  for (const { name } of store.all("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")) {
    if (!IZ_TABLOSU.has(name)) out.set(name, store.all(`SELECT * FROM "${name}"`).map(row => ({ ...row })));
  }
  return out;
}

const kimlikler = veri => new Set([...veri.values()].flat().flatMap(row => Object.values(row).filter(value => typeof value === "string").flatMap(value => value.match(KIMLIK) || [])));
const ikili = value => value instanceof Uint8Array;
/** Sayaç / an olmayan içerik: JSON metin açılır, yalnız bir yanda bulunan (yeniden yazılmış kaydın) kimliği "#yeniden" olur. */
function sadelestirici(once, sonra) {
  const eski = kimlikler(once);
  const yeni = kimlikler(sonra);
  const metin = value => value.replace(KIMLIK, id => (eski.has(id) && yeni.has(id) ? id : "#yeniden"));
  const sade = value => {
    if (ikili(value)) return `ikili:${value.length}:${Buffer.from(value).toString("base64").slice(0, 64)}`;
    if (Array.isArray(value)) return value.map(sade);
    if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).filter(key => !SERBEST_SUTUN.has(key)).sort().map(key => [key, sade(value[key])]));
    if (typeof value === "bigint") return Number(value);
    if (typeof value !== "string") return value ?? null;
    if (/^\s*[[{]/.test(value)) {
      try {
        return sade(JSON.parse(value));
      } catch {
        return metin(value);
      }
    }
    return metin(value);
  };
  return sade;
}

/**
 * İki hâlin farkı: [{ tablo, kimlik, sutun, once, sonra }]; satırın tamamı yalnız bir yandaysa sutun "" ve öbür yan null.
 * izin: { tablo: ["sütun", …] } — bilerek değişen sütun; her izin çağrıldığı yerde nedeniyle yazılır.
 */
export function fark(once, sonra, { izin = {} } = {}) {
  const sade = sadelestirici(once, sonra);
  const out = [];
  for (const tablo of new Set([...once.keys(), ...sonra.keys()])) {
    const serbest = new Set(izin[tablo] || []);
    const hazir = veri => (veri.get(tablo) || []).map(row => {
      const icerik = Object.fromEntries(Object.entries(sade(row)).filter(([key]) => !serbest.has(key)));
      return { row, icerik, iz: JSON.stringify(icerik) };
    });
    const solda = hazir(once);
    const sagda = hazir(sonra);
    const say = new Map();
    for (const { iz } of sagda) say.set(iz, (say.get(iz) || 0) + 1);
    const kalanSol = solda.filter(({ iz }) => (say.get(iz) > 0 ? (say.set(iz, say.get(iz) - 1), false) : true));
    const kalanSag = [];
    const say2 = new Map(say);
    for (const item of [...sagda].reverse()) if (say2.get(item.iz) > 0) (say2.set(item.iz, say2.get(item.iz) - 1), kalanSag.unshift(item));
    for (const sol of kalanSol) {
      const ortak = item => Object.keys(sol.icerik).filter(key => JSON.stringify(sol.icerik[key]) === JSON.stringify(item.icerik[key])).length;
      const ayni = kalanSag.find(item => sol.row.id !== undefined && item.row.id === sol.row.id) || [...kalanSag].sort((a, b) => ortak(b) - ortak(a))[0];
      if (!ayni || (ayni.row.id !== sol.row.id && ortak(ayni) * 2 < Object.keys(sol.icerik).length)) {
        out.push({ tablo, kimlik: String(sol.row.id ?? ""), sutun: "", once: sol.icerik, sonra: null });
        continue;
      }
      kalanSag.splice(kalanSag.indexOf(ayni), 1);
      for (const key of new Set([...Object.keys(sol.icerik), ...Object.keys(ayni.icerik)])) {
        if (JSON.stringify(sol.icerik[key]) !== JSON.stringify(ayni.icerik[key])) out.push({ tablo, kimlik: String(sol.row.id ?? ""), sutun: key, once: sol.icerik[key] ?? null, sonra: ayni.icerik[key] ?? null });
      }
    }
    for (const sag of kalanSag) out.push({ tablo, kimlik: String(sag.row.id ?? ""), sutun: "", once: null, sonra: sag.icerik });
  }
  return out;
}

/** Fark satırları beklenen desenlerle bire bir mi (sıra önemsiz)? Eksik de fazla da olmaz; desenler [] ise hiç fark olmamalı. */
export const bireBir = (satirlar, desenler = []) => {
  const kalan = [...satirlar];
  for (const desen of desenler) {
    const yer = kalan.findIndex(satir => desen.test(satir));
    if (yer < 0) return false;
    kalan.splice(yer, 1);
  }
  return !kalan.length;
};

/** Farkın okunur satırları (senaryo iletisi). */
export const farkSatirlari = list => list.map(({ tablo, sutun, once, sonra }) => `${tablo}${sutun ? `.${sutun}` : ""}: ${JSON.stringify(once)?.slice(0, 160)} → ${JSON.stringify(sonra)?.slice(0, 160)}`);
