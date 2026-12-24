// KABUL — DEVİRLİ = DEVİRSİZ (S-KD3-3 = a). Aynı adımlar iki şirkette: ikiz (31.12.2026 kilitli) ve 05.01.2027'de devredilen. Beklenen ELLE:
// S2 (kullanıcı): bağsız para alındığı gün ortada olan borçlardan vade ↑, belge tarihi ↑, kayıt sırası ↑ kapatır (vade = kartın BUGÜNKÜ vadesi); artanı sonraki borca kalır. Taksite / faturaya yazılan para hedefini kapatır.
// Okuma: "Gecikmiş 20.01 / 20.02 · kartların açık taksitleri (kalan@vade) · bakiye · şüpheli".
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, guvenli, bitis } from "./ortak-kabul.mjs"; import { H } from "./hucreler-devir.mjs";
const [K, OCAK, SUBAT] = ["2026-12-31", "2027-01-20", "2027-02-20"];
// Kasa ELLE, hücre sırasıyla: 350 + 500 + 150 + 400 + 250 + 750 + 350 + 250 + 400 + 0 + 200 + 0 (çek) + 350 + 200 + 200 + 120 + 0 + 150 + 300 (D26) + 200 (D27) = 5.120
const KASA = 5120;
// Bugünkü programda (2.5.4'ün son kodu, ace3aad17) nedeni okunarak: para 31.12'de en eski vadeye yazılıp taksite / karta donuyor; D02'de 409 "Seçilen 1. taksit ödendi"; D19'da kart Kayıt Tarihi'nde doğmuş sayılıyor; D20–D22, D26 ve D27'de kapatılmış kartın şüpheli payı en eski borç sayılıyor. D10 2.5.4'te kapandı (gerileme bekçisi).
const BUGUN_TUTMAZ = ["D01", "D02", "D03", "D05", "D06", "D07", "D08", "D09", "D11", "D13", "D15", "D18", "D19", "D20", "D21", "D22", "D26", "D27"].map(no => `${no}-devirli`);
const s = saat("2026-10-30"), side = await boot({ now: s.now }), api = side.api;
const dosyalar = { ikiz: await dosyaAc(api, "İkiz", H, { kilit: { "2027-01-05": K } }), devirli: await dosyaAc(api, "Devirli", H, { devir: { "2027-01-05": K } }) }, gor = {};
const oku = gun => async ds => { for (const [ad, d] of Object.entries(ds)) for (const no in H) try { ((gor[ad] ||= {})[no] ||= {})[gun] = await cariOku(d.p, d.O[no]); } catch (e) { d.O[no].ret.push(`okuma ${gun}: ${String(e.message).slice(0, 200)}`); } };
await yurut({ s, api, H, dosyalar, gunde: { [OCAK]: oku(OCAK), [SUBAT]: oku(SUBAT) } });
for (const no in H) for (const [ad, d] of Object.entries(dosyalar)) await guvenli(`${no}-${ad}`, H[no].ad, H[no].b, () => { if (d.durdu) throw new Error(d.durdu); if (d.O[no].ret.length) throw new Error(d.O[no].ret.join(" // ")); const [a, b] = [gor[ad][no][OCAK], gor[ad][no][SUBAT]]; return `${a.gec} / ${b.gec} · ${b.kart} · ${b.bakiye} · ${b.supheli}`; });
for (const [ad, d] of Object.entries(dosyalar)) {
  const kabul = Object.values(d.O).reduce((t, o) => t + o.kasa, 0) / 100;
  await guvenli(`DEĞİŞMEZ-kasa-${ad}`, "100 Kasa = kabul edilen nakit (ikizde elle 5.120)", String(ad === "ikiz" ? KASA : kabul), async () => String((await d.p.hesap("100")) / 100));
  await guvenli(`DEĞİŞMEZ-mutabakat-${ad}`, "Mutabakat Testi", "yeşil", () => mutabakat(d.p));
}
await side.server.close(); bitis(BUGUN_TUTMAZ);
