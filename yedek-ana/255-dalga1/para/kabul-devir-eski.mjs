// KABUL — 2.5.4'ün GERÇEK koduyla devredilmiş dosya (S-255-8): (1) sayı kendiliğinden DEĞİŞMEZ (beklenen = eski programın kendi okuması); (2) 'Devri Yenile'den sonra elle hesaba eşit;
// (3) ikinci yenilemede aynı (borç iki kat olmaz). Her sınıftan hücre: taksite yazılmış D01, D03 · iade D04, D05 · kapanmış kart D06 · bağsız para + değişen kart D07, D08, D09 · şüpheli D10, D11 · bekçi D14.
// D20–D22, D26, D27 (3.0b; S-254-DK5 = A; geçmişi olmayan dosya: 3.0b'nin kendi yolu): sayı yeni programda KENDİLİĞİNDEN düzelir (payın kartı 2.5.4'ün devrinde yazılıdır).
// Hücrelerin elle hesabı hucreler-devir.mjs'te; burada yalnız 20.02 sütunu okunur.
import { ESKI, bootVersion, boot, saat, dizinler, dosyaAc, yurut, cariOku, mutabakat, islemler, guvenli, bitis, yenileBaslat, bitir } from "./ortak-kabul.mjs"; import { H as HEPSI } from "./hucreler-devir.mjs";
const [K, SUBAT] = ["2026-12-31", "2027-02-20"], NOLAR = ["D01", "D03", "D04", "D05", "D06", "D07", "D08", "D09", "D10", "D11", "D14", "D20", "D21", "D22", "D26", "D27"], KENDI = ["D20", "D21", "D22", "D26", "D27"], H = Object.fromEntries(NOLAR.map(no => [no, HEPSI[no]]));
const elle = no => { const [gec, k, bak, sup] = H[no].b.split(" · "); return `${gec.split(" / ")[1]} · ${k} · ${bak} · ${sup}`; };
// Bugün: aynı kod yenilediği için Yenile sayıyı düzeltmez (D04, D10, D14 zaten doğru).
const BUGUN_TUTMAZ = [1, 2].flatMap(n => ["D01", "D03", "D05", "D06", "D07", "D08", "D09", "D11", ...KENDI].map(no => `${no}-yenile-${n}`)).concat(KENDI.map(no => `${no}-aynen`));
const s = saat("2026-10-30"), dizin = dizinler(), ENV = { env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } };
const oku = async (p, o) => { const c = await cariOku(p, o); return `${c.gec} · ${c.kart} · ${c.bakiye} · ${c.supheli}`; };
const eski = await bootVersion(ESKI, { ...dizin, now: s.now, ...ENV, maxCompanies: 40 }); let d; const once = {};
try { const api = await eski.login(); d = await dosyaAc(api, "Eski Devir", H, { devir: { "2027-01-05": K } }); await yurut({ s, api, H, dosyalar: { eski: d }, gunde: { [SUBAT]: async () => { for (const no of NOLAR) once[no] = await oku(d.p, d.O[no]); } } }); } finally { await eski.close(); }
console.log(`eski kod: ${ESKI} · eski devir: ${d.durdu || "bitti"} · reddedilen adım: ${NOLAR.filter(no => d.O[no].ret.length).map(no => `${no} ${d.O[no].ret}`).join(" // ") || "yok"}`);
const side = await boot({ ...dizin, now: s.now }), p = islemler(side.api, d.co);
for (const no of NOLAR) await guvenli(`${no}-aynen`, `${H[no].ad}: yeni program açılınca`, KENDI.includes(no) ? elle(no) : once[no] || "eski okuma yok", () => oku(p, d.O[no]));
for (const sira of [1, 2]) {
  let hata = ""; try { const is = await bitir(side.api, await yenileBaslat(side.api, d.co)); if (is.state !== "done") hata = JSON.stringify(is.nedenler || is).slice(0, 400); } catch (e) { hata = String(e.message); }
  await guvenli(`yenile-${sira}`, `${sira}. Devri Yenile biter`, "done", () => hata || "done");
  for (const no of NOLAR) await guvenli(`${no}-yenile-${sira}`, H[no].ad, elle(no), () => oku(p, d.O[no]));
  await guvenli(`DEĞİŞMEZ-mutabakat-${sira}`, "Mutabakat Testi", "yeşil", () => mutabakat(p));
}
await side.server.close(); bitis(BUGUN_TUTMAZ);
