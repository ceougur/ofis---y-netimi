// Kabul betiklerinin ortak satırları: hücre yazımı, --bugun karşılaştırması. Program kökü process.env.KOK.
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
if (!process.env.KOK) throw new Error("KOK (program kökü) verilmedi");
export const KOK = path.resolve(process.env.KOK);
export const imp = rel => import(pathToFileURL(path.join(KOK, rel)).href);
const j = value => (typeof value === "string" ? value : JSON.stringify(value));
export function defter(BUGUN_TUTMAZ) {
  const sonuc = new Map();
  const yaz = (no, ad, beklenen, gorulen, tuttu) => {
    sonuc.set(no, tuttu ? "tuttu" : "tutmadı");
    console.log(`${no} | ${ad} | beklenen ${j(beklenen)} | görülen ${j(gorulen)?.slice(0, 420)} | ${tuttu ? "TUTTU" : "TUTMADI"}`);
  };
  return {
    /** is(): görülen değer; beklenen eşit (JSON) ya da işlev (doğru / yanlış) ise metni ayrı verilir. */
    async hucre(no, ad, beklenen, is, kural = null) {
      try {
        const gorulen = await is();
        yaz(no, ad, beklenen, gorulen, kural ? Boolean(kural(gorulen)) : JSON.stringify(gorulen) === JSON.stringify(beklenen));
      } catch (error) {
        sonuc.set(no, "hata");
        console.log(`${no} | ${ad} | beklenen ${j(beklenen)} | HATA: ${String(error?.message || error).split("\n")[0].slice(0, 300)}`);
      }
    },
    /** Bölümün kurulumu düşerse tek hücre 'HATA' olur, sonraki bölümler koşar. */
    async bolum(ad, fn) {
      try {
        await fn();
      } catch (error) {
        sonuc.set(`KURULUM-${ad}`, "hata");
        console.log(`KURULUM-${ad} | bölüm yarıda kaldı | HATA: ${String(error?.stack || error).split("\n").slice(0, 3).join(" ").slice(0, 500)}`);
      }
    },
    bitir() {
      const say = tur => [...sonuc.values()].filter(value => value === tur).length;
      console.log(`hücre ${sonuc.size} · tuttu ${say("tuttu")} · tutmadı ${say("tutmadı")} · hata ${say("hata")}`);
      if (!process.argv.includes("--bugun")) return say("tuttu") === sonuc.size && sonuc.size ? 0 : 1;
      const kirmizi = [...sonuc].filter(([, value]) => value !== "tuttu").map(([no]) => no);
      const hata = [...sonuc].filter(([, value]) => value === "hata").map(([no]) => no);
      const fazla = kirmizi.filter(no => !BUGUN_TUTMAZ.includes(no));
      const eksik = BUGUN_TUTMAZ.filter(no => !kirmizi.includes(no));
      const ayni = !fazla.length && !eksik.length && !hata.length;
      console.log(ayni ? `--bugun: listeyle birebir (${kirmizi.length} kırmızı)` : `--bugun FARKLI: beklenmeyen kırmızı [${fazla}] · beklenen ama yeşil [${eksik}] · hata [${hata}]`);
      return ayni ? 0 : 1;
    },
  };
}
export const must = async (ad, istek) => {
  const res = await istek;
  if (res.status !== 200) throw new Error(`${ad}: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
  return res.data?.ok === true && "data" in res.data ? res.data.data : res.data;
};
