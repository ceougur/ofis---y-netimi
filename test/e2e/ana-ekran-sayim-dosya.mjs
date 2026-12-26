// ANA EKRAN SAYIMI — dosya biçimi. Aynı düğme listesi yüzlerce ekranda yinelendiği için yazılar bir kez havuzda durur, listeler havuz sırasıyla yazılır ("12-40,55").
// okuDosya her zaman açılmış hâli verir; dokum: insanın okuyacağı liste (--dok).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const LISTELER = ["denetimler", "bilgiler", "yazilar", "tiklamalar", "ekranlar", "dugmeler", "alanlar", "kolonlar", "satirda", "bos", "istekler", "yazi", "acilan", "hatalar", "sonuc"];

export function yazDosya(yol, sonuc) {
  const havuz = [];
  const sira = new Map();
  const no = s => { if (!sira.has(s)) { sira.set(s, havuz.length); havuz.push(s); } return sira.get(s); };
  const aralik = list => {
    const out = [];
    for (const n of list) { const son = out.at(-1); if (son && n === son[1] + 1) son[1] = n; else out.push([n, n]); }
    return out.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(",");
  };
  const sik = x => {
    if (Array.isArray(x)) return x.map(sik);
    if (!x || typeof x !== "object") return x;
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Array.isArray(v) && LISTELER.includes(k) ? aralik(v.map(y => no(JSON.stringify(sik(y))))) : v]));
  };
  const durumlar = Object.fromEntries(Object.entries(sonuc.durumlar).map(([ad, d]) => [ad, sik(d)]));
  mkdirSync(path.dirname(path.resolve(yol)), { recursive: true });
  writeFileSync(yol, `{\n"bicim": 2,\n"surum": ${JSON.stringify(sonuc.surum)},\n"durumlar": {\n${Object.entries(durumlar).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n},\n"havuz": [\n${havuz.join(",\n")}\n]\n}\n`);
}

export function okuDosya(yol) {
  const v = JSON.parse(readFileSync(yol, "utf8"));
  if (v.bicim !== 2) return v;
  const ac = x => {
    if (Array.isArray(x)) return x.map(ac);
    if (!x || typeof x !== "object") return x;
    return Object.fromEntries(Object.entries(x).map(([k, y]) => {
      if (!LISTELER.includes(k) || typeof y !== "string") return [k, y];
      return [k, y.split(",").filter(Boolean).flatMap(p => { const [a, b = a] = p.split("-").map(Number); return Array.from({ length: b - a + 1 }, (_, i) => ac(v.havuz[a + i])); })];
    }));
  };
  return { bicim: 1, surum: v.surum, durumlar: Object.fromEntries(Object.entries(v.durumlar).map(([ad, d]) => [ad, ac(d)])) };
}

/** Okunur liste: durum durum denetim, bilgi, tıklama ve modül ekranı satırları. */
export function dokum(sonuc, uyar = () => true) {
  const out = [];
  for (const [ad, d] of Object.entries(sonuc.durumlar).filter(([a]) => uyar(a))) {
    out.push(`== ${ad}${d.sayilamadi ? ` — SAYILAMADI: ${d.sayilamadi}` : ""}`, ...(d.hatalar || []).map(h => `  HATA ${h}`));
    for (const x of d.denetimler || []) out.push(`  DENETİM\t${x.kimlik}\t${x.ad || x.erisim}\t${x.nerede}${x.etkin ? "" : "\tpasif"}${x.ortulu ? "\tüstü örtülü" : ""}`);
    for (const b of d.bilgiler || []) out.push(`  BİLGİ\t${b.tur}\t${b.ad}\t${b.deger}`);
    for (const t of d.tiklamalar || []) out.push(`  TIKLAMA\t${t.kimlik}\t${t.ad || t.erisim}\t${t.sonuc.join("; ")}\t${t.istekler.join("; ")}`);
    for (const e of d.ekranlar || []) out.push(`  EKRAN\t${e.yol.join(" › ")}\t${e.yok ? "bu yetkide yok" : `${e.baslik}\t${e.dolu ? "dolu" : "boş"}, ${e.satir} satır, ${e.dugmeler?.length || 0} düğme${e.etkisiz ? ", tıklayınca değişiklik yok" : ""}${e.acilan?.length ? `, ${e.acilan.join("; ")}` : ""}${e.hatalar?.length ? `, HATA ${e.hatalar.join("; ")}` : ""}`}`);
  }
  return out;
}
