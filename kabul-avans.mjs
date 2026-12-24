// KABUL — KARTTAN ÖNCE ALINAN PARA (karar (1) = A, kural kitabı EK-2B madde 23, AYNEN: "artan kısım avanstır ve sonra doğan her borç kalemine doğduğu gün aynı sırayla uygulanır"; sıra: vade ↑, belge tarihi ↑, giriş ↑).
// Kartın taksitlere bölünmemiş kalanının vadesi kartın günüdür (S91 = A) → bekleyen para ÖNCE onu, artanı ilk taksiti kapatır. Aynı para karttan sonra gelince de sonuç aynıdır. Beklenen ELLE; hiç devredilmemiş ve devredilmiş dosyada AYNI.
// b = "Gecikmiş 20.01 / 20.02 / 12.03 / 12.05 · kartların 12.03'teki açık taksitleri (kalan@vade) · bakiye · şüpheli".
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, guvenli, bitis, kart, nakit, borc, supheli, fat } from "./ortak-kabul.mjs";
const K = "2026-12-31", GUN = ["2027-01-20", "2027-02-20", "2027-03-12", "2027-05-12"];
/** Kartın son taksitini yarıya indirir: kalanı 'Taksitlendirilmemiş Kalan'. */
const yarila = (g, ad) => [g, async (p, o) => { const d = await p.ok("kart", p.api.get(p.w(`plans/${o.kart[ad]}`))), i = d.items[d.items.length - 1]; await p.ok("yarıla", p.api.put(p.w(`plans/${o.kart[ad]}/items/${i.id}`), { dueDate: i.dueDate, amount: String(Number(i.amount) / 2), rowVersion: i.rowVersion })); }];
const b600 = [kart("a", "2026-12-20", 600, 2, "2027-04-10"), yarila("2026-12-20", "a")];
const H = {
  // V01: kart 600 = 300 (10.04) + 150 (10.05) + 150 bölünmemiş (20.12). Avans 250: bölünmemiş 150, artan 100 ilk taksite → 200, 150. İlk taksitten başlayan kod: 50, 150 ve Gecikmiş 150.
  V01: { ad: "para karttan önce", adim: [nakit("2026-12-05", 250), ...b600], b: "0 / 0 / 0 / 350 · 200@10.04 150@10.05 · 350 · 0" },
  // V02: aynı para karttan bir gün SONRA → aynı sonuç (bugün doğru: bekçi).
  V02: { ad: "para karttan sonra", adim: [...b600, nakit("2026-12-21", 250)], b: "0 / 0 / 0 / 350 · 200@10.04 150@10.05 · 350 · 0" },
  // V03: V01 + 21.12 şüpheli 280 (200 + 80) + 01.02 bağsız 100 → ilk taksit 100; şüpheli 180 = 100 + 80; 12.05'te vadesi geçen 250 − 180 = 70.
  V03: { ad: "para önce + şüpheli + tahsilat", adim: [nakit("2026-12-05", 250), ...b600, supheli("2026-12-21", 280), nakit("2027-02-01", 100)], b: "0 / 0 / 0 / 70 · 100@10.04 150@10.05 · 250 · 180" },
  // V04: V03 + 08.01 Borç Yaz 320 (10.02): 01.02'de vadesi en önce gelen açık borç odur → 220. Şüpheli 180 ilk taksiti tutar. 12.05: 220 + 350 − 180 = 390.
  V04: { ad: "para önce + şüpheli + yeni borç", adim: [nakit("2026-12-05", 250), ...b600, supheli("2026-12-21", 280), borc("2027-01-08", 320, "2027-02-10"), nakit("2027-02-01", 100)], b: "0 / 220 / 220 / 390 · 200@10.04 150@10.05 · 570 · 180" },
  // V05: V04, şüphelisiz → 12.05: 220 + 350 = 570.
  V05: { ad: "para önce + yeni borç", adim: [nakit("2026-12-05", 250), ...b600, borc("2027-01-08", 320, "2027-02-10"), nakit("2027-02-01", 100)], b: "0 / 220 / 220 / 570 · 200@10.04 150@10.05 · 570 · 0" },
  // V06: 350'nin 100'ü 08.12 kartını kapatır, kalan 250 V04'teki gibi.
  V06: { ad: "araya giren küçük kart", adim: [nakit("2026-12-05", 350), kart("k", "2026-12-08", 100, 1, "2027-02-10"), ...b600, supheli("2026-12-21", 280), borc("2027-01-08", 320, "2027-02-10"), nakit("2027-02-01", 100)], b: "0 / 220 / 220 / 390 · 0 | 200@10.04 150@10.05 · 570 · 180" },
  // V07: ilk kart 150 + 75 + 75 bölünmemiş = 300; 340 hepsini kapatır, 40 avans. İkinci kart 50 (10.03) + 25 (10.04) + 25 bölünmemiş (08.12): 40 → bölünmemiş 25 + ilk taksitten 15 → 35, 25. Hepsi (60) şüpheli → Gecikmiş 0.
  V07: { ad: "iki bölünmemiş kart, avans ikincide", adim: [kart("a", "2026-12-01", 300, 2, "2027-02-10"), yarila("2026-12-01", "a"), nakit("2026-12-03", 340), kart("b", "2026-12-08", 100, 2, "2027-03-10"), yarila("2026-12-08", "b"), supheli("2026-12-21", 60)], b: "0 / 0 / 0 / 0 · 0 | 35@10.03 25@10.04 · 60 · 60" },
  // V09: V01 + 21.12 fatura 200 (10.01) + 22.12 şüpheli 300 + 12.01 o faturaya bağlı 200. Avans bölünmemişi kapattığı için şüpheli = fatura 200 + ilk taksit 100 → 200'ün hepsi şüpheliden: 100; bakiye 350; 12.05: 200 + 150 − 100 = 250.
  // Bölünmemiş kalanı açık bırakan kod: şüpheli = bölünmemiş 150 + fatura 150 → şüpheli 150 kalır.
  V09: { ad: "para önce + şüpheli fatura + bağlı tahsilat", adim: [nakit("2026-12-05", 250), ...b600, fat("f", "2026-12-21", 200, "2027-01-10"), supheli("2026-12-22", 300), nakit("2027-01-12", 200, "f")], b: "0 / 0 / 0 / 250 · 200@10.04 150@10.05 · 350 · 100" },
  // V08: tam bölünmüş kart (bekçi): 250 ilk taksitten → 50, 300.
  V08: { ad: "tam bölünmüş kart", adim: [nakit("2026-12-05", 250), kart("a", "2026-12-20", 600, 2, "2027-04-10")], b: "0 / 0 / 0 / 350 · 50@10.04 300@10.05 · 350 · 0" },
};
// Bugünkü programda (7155d1512) nedeni okunarak: yeni borç kartında bölünmemiş kalan sıranın SONUNA konuyor; devirle gelen kartta sıra doğru.
const BUGUN_TUTMAZ = ["V01", "V03", "V04", "V05", "V06", "V07", "V09"].map(no => `${no}-ikiz`);
const s = saat("2026-11-30"), side = await boot({ now: s.now }), api = side.api;
const dosyalar = { ikiz: await dosyaAc(api, "İkiz", H, { kilit: { "2027-01-05": K } }), devirli: await dosyaAc(api, "Devirli", H, { devir: { "2027-01-05": K } }) }, gor = {};
const oku = gun => async ds => { for (const [ad, d] of Object.entries(ds)) for (const no in H) try { ((gor[ad] ||= {})[no] ||= {})[gun] = await cariOku(d.p, d.O[no]); } catch (e) { d.O[no].ret.push(`okuma ${gun}: ${String(e.message).slice(0, 200)}`); } };
await yurut({ s, api, H, dosyalar, gunde: Object.fromEntries(GUN.map(g => [g, oku(g)])) });
for (const no in H) for (const [ad, d] of Object.entries(dosyalar)) await guvenli(`${no}-${ad}`, H[no].ad, H[no].b, () => { if (d.durdu) throw new Error(d.durdu); if (d.O[no].ret.length) throw new Error(d.O[no].ret.join(" // ")); const g = gor[ad][no], m = g[GUN[2]]; return `${GUN.map(x => g[x].gec).join(" / ")} · ${m.kart} · ${m.bakiye} · ${m.supheli}`; });
for (const [ad, d] of Object.entries(dosyalar)) await guvenli(`DEĞİŞMEZ-mutabakat-${ad}`, "Mutabakat Testi", "yeşil", () => mutabakat(d.p));
await side.server.close(); bitis(BUGUN_TUTMAZ);
