// İkiz karşılaştırması, uzun koşu (prensip belgesi §2 2c (1): son aday kapısında en az 1.000 dizi, atlanamaz): npm run test:ikiz -- --tohum 1 --adet 1000 [--kapsam kisa|hepsi|yol,yol]
// Varsayılan kapsam "kisa" (bugün ikiziyle aynı olan yollar); "hepsi" bilinen açıkları da koşar ve onlar düzelene kadar KIRMIZI çıkar. --boz eksik|hic: karşılaştırmanın dişi (kırmızı beklenir).
// Her yolun dizi, aynı, farklı, karar istisnası ve reddedilen geri alma sayısı yazılır (ders 62). Fark varsa her yolun en kısa örneği; çıkış kodu 1.
import "../fixtures/surec-saati-sabah.mjs";
import { KISA_YOLLAR, YOLLAR, ikizKos } from "../fixtures/ikiz-257.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const arg = (ad, varsayilan) => {
  const i = process.argv.indexOf(`--${ad}`);
  return i > 0 ? process.argv[i + 1] : varsayilan;
};
const kapsam = arg("kapsam", "kisa");
const yollar = kapsam === "hepsi" ? Object.keys(YOLLAR) : kapsam === "kisa" ? KISA_YOLLAR : kapsam.split(",");
const bilinmeyen = yollar.filter(ad => !YOLLAR[ad]);
const [tohum, adet] = [Number(arg("tohum", 1)), Number(arg("adet", 1000))];
if (bilinmeyen.length || !(adet > 0) || !Number.isInteger(tohum)) {
  console.error(`Geçersiz seçenek: ${bilinmeyen.join(", ") || `tohum ${tohum}, adet ${adet}`}. Yollar: ${Object.keys(YOLLAR).join(", ")}`);
  process.exit(2);
}
const basla = performance.now();
const rapor = await ikizKos({ tohum, adet, yollar, boz: arg("boz", ""), iadeli: Number(arg("iadeli", 0)), karisik: Number(arg("karisik", 0)), arada: Number(arg("arada", 0)), log: satir => console.log(satir) });
const { ornek, yol, retler, ...toplam } = rapor;
console.log(`\nİkiz karşılaştırması · tohum ${tohum} · kapsam ${kapsam} · ${((performance.now() - basla) / 1000).toFixed(0)} sn`);
for (const [ad, s] of Object.entries(yol)) console.log(`  ${s.fark || s.ret ? "✗" : "✓"} ${ad}: ${s.dizi} dizi, aynı ${s.ayni}, farklı ${s.fark}, karar istisnası ${s.istisna}, reddedilen ${s.ret}${YOLLAR[ad].acik ? ` · AÇIK: ${YOLLAR[ad].acik}` : ""}`);
console.log(`Toplam: ${toplam.dizi} dizi, aynı ${toplam.ayni}, farklı ${toplam.fark}; karşılaştırılmayan ${toplam.istisna + toplam.ret} (S206 / S210 / S211 = A ${toplam.istisna}, bunların ${toplam.istisnaOteki} tanesinde öbür kart da kaydı; reddedilen geri alma ${toplam.ret}${Object.keys(retler).length ? `: ${Object.entries(retler).map(([k, n]) => `${k} ${n}`).join(", ")}` : ""})`);
const enKisa = {};
for (const x of ornek) if (!enKisa[x.yol] || x.adim.length < enKisa[x.yol].adim.length) enKisa[x.yol] = x;
for (const x of Object.values(enKisa)) console.log(`\nEn kısa örnek (${x.yol}, dizi ${x.no}): ${x.fark.join(", ")}\n  ${x.adim.join("\n  ")}\n  geri alınan: ${JSON.stringify(x.a)}\n  ikizi:       ${JSON.stringify(x.b)} ${JSON.stringify(x.dosya)}`);
console.log(`ikiz: ${toplam.ayni} geçti, ${toplam.fark + toplam.ret} kaldı`); // tools/kanit.mjs'in okuduğu özet satırı
process.exit(toplam.fark || toplam.ret ? 1 : 0);
