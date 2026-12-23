// Geriye tarihli Mevcut Borç kartı ve şüpheli kaydı olan müşteriler (43–90 tohumlarından ilk 140'ı)
import { uret } from "./uret.mjs";
const out = [];
for (let t = 43; t <= 90 && out.length < 140; t++) for (const c of uret(t, 150)) {
  const k = c.adim.find(a => a.tur === "KAP");
  if (k && k.kayit < k.gun && c.adim.some(a => a.tur === "S" && a.gun < "2027") && out.length < 140) out.push({ ...c, no: out.length, ad: `Cari G-${String(out.length).padStart(3, "0")}`, kaynak: `${t}/${c.no}` });
}
export default out;
