// Kabul betiklerinin ortak düzeni: hücre satırı, özet satırı, --bugun karşılaştırması. Uydurma veri.
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
export const KOK = process.env.KOK || "/home/user/destekofis";
export const yol = (...p) => path.join(KOK, ...p);
export const ist = (ymd, saat = "12:00") => new Date(`${ymd}T${saat}:00+03:00`).toISOString(); // İstanbul saati → sunucunun yazdığı biçim
export const gunEkle = (ymd, n) => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const makine = n => `${"abcdef0123456789".repeat(2)}`.slice(0, 28) + String(n).padStart(4, "0");
export const kod = m => m.toUpperCase().match(/.{4}/g).join("-");
export function duzen(BUGUN_TUTMAZ) {
  const sonuc = [];
  const metin = v => (typeof v === "string" ? v : JSON.stringify(v));
  const kes = s => (s === undefined ? "yok" : s.length > 420 ? `${s.slice(0, 420)}…` : s).replace(/\n/g, " ⏎ ");
  return {
    async hucre(no, ad, beklenen, oku) {
      try {
        const g = await oku();
        const t = isDeepStrictEqual(g, beklenen);
        sonuc.push([no, t ? "TUTTU" : "TUTMADI"]);
        console.log(`${no} | ${ad} | beklenen ${kes(metin(beklenen))} | görülen ${kes(metin(g))} | ${t ? "TUTTU" : "TUTMADI"}`);
      } catch (e) {
        sonuc.push([no, "HATA"]);
        console.log(`${no} | ${ad} | beklenen ${kes(metin(beklenen))} | HATA: ${kes(String(e?.message || e))}`);
      }
    },
    bitir() {
      const say = d => sonuc.filter(([, s]) => s === d).length;
      console.log(`koşu süresi ${process.uptime().toFixed(1)} sn`);
      let cikis = say("TUTTU") === sonuc.length && sonuc.length ? 0 : 1;
      if (process.argv.includes("--bugun")) {
        const kirmizi = sonuc.filter(([, s]) => s !== "TUTTU").map(([n]) => n);
        const fazla = kirmizi.filter(n => !BUGUN_TUTMAZ.includes(n));
        const eksik = BUGUN_TUTMAZ.filter(n => !kirmizi.includes(n));
        console.log(fazla.length || eksik.length ? `--bugun FARK: beklenmeyen kırmızı [${fazla}] · beklenmeyen yeşil [${eksik}]` : `--bugun: beklenen ${BUGUN_TUTMAZ.length} kırmızı hücre birebir aynı`);
        cikis = fazla.length || eksik.length || say("HATA") ? 1 : 0;
      }
      console.log(`hücre ${sonuc.length} · tuttu ${say("TUTTU")} · tutmadı ${say("TUTMADI")} · hata ${say("HATA")}`);
      return cikis;
    },
  };
}
