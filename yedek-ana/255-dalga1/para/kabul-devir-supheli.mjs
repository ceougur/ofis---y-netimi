// KABUL — S-255-7 = A (kullanıcı, "Hepsinde öneri"): şüpheli müşteride faturanın açığını aşan BAĞLI tahsilat, Dönem Kilidi varken de kilitsizdeki gibi sıradaki borçtan düşer
// (kullanıcının örneği: açık 600, tahsilat 800, ikinci fatura 500 → 300 kalır). Üç dosya: kilitsiz · ikiz (31.12 kilitli) · devirli (S-KD3-3 = a). Her hücre kendi şirketinde: 120 / 128 mizandan okunur.
// "önce": tahsilat 03.01'de, kilit / devir 05.01'de. "sonra": kilit / devir 05.01'de, tahsilat 08.01'de. Bütün borcun vadesi geçmiştir → Gecikmiş = 120'de kalan (şüphesiz) kısım.
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, guvenli, bitis, fat, iade, supheli, kr } from "./ortak-kabul.mjs";
const [K, SON] = ["2026-12-31", "2027-01-20"];
/** Kullanıcı gibi: + Tahsilat, Kapatılacak Fatura listesinden belge numarasıyla seçer. */
const bagli = (g, ad, t) => [g, async (p, o) => { const { no } = o.fat[ad], satir = (await p.secici(o.C)).find(x => String(x.no).includes(no)); if (!satir) throw new Error(`Kapatılacak Fatura listesinde ${no} yok`); try { await p.kayit(o.C, "in", t, g, { invoiceId: satir.id }); o.yanit.t = "KABUL"; } catch (e) { o.yanit.t = `RET ${(/: (\d{3}) /.exec(e.message) || [])[1] || String(e.message)}`; } }];
// Elle: A 900 − iade 350 = 550; B 700; şüpheli 1.250 = hepsi. A'ya bağlı 750: 550'si A'yı, artan 200 sıradaki borcu (B) kapatır → B 500, tamamı şüpheli. Bakiye 1.250 − 750 = 500.
const TAM = g => [fat("A", "2026-10-01", 900, ""), fat("B", "2026-10-02", 700, ""), iade("2026-10-05", "A", 350), supheli("2026-10-06", 1250), bagli(g, "A", 750)];
// Kullanıcının örneği: A 1.000 − iade 400 = 600; B 500; şüpheli 1.100; bağlı 800 → 300.
const ORNEK = g => [fat("A", "2026-10-01", 1000, ""), fat("B", "2026-10-02", 500, ""), iade("2026-10-05", "A", 400), supheli("2026-10-06", 1100), bagli(g, "A", 800)];
// Elle: A 600 şüpheli (en eski), B 1.100 − 450 = 650 şüphesiz. B'ye bağlı 350 → B 300 şüphesiz, 128 AYNEN 600. Bütün tahsilatı şüpheliden düşen kod 650 / 250 verir.
const ALTI = (g, t) => [fat("A", "2026-10-01", 600, ""), fat("B", "2026-10-02", 1100, ""), iade("2026-10-05", "B", 450), supheli("2026-10-06", 600), bagli(g, "B", t)];
// Elle: bağlı 900 → B'nin 650'si, artan 250 A'dan: A 350 şüpheli, 120 = 0.
// RET (S168 = B, S25 — DEĞİŞMEZ): iadesiz B 550'ye bağlı 700, kilitle ilgisi yok → kilitli de kilitsiz de 409; hiçbir sayı değişmez (120 = 550, 128 = 450).
const DUZ = g => [fat("A", "2026-10-01", 450, ""), fat("B", "2026-10-02", 550, ""), supheli("2026-10-06", 450), bagli(g, "B", 700)];
const b = (yanit, bakiye, h120, h128) => `${yanit} · bakiye ${bakiye} · 120 ${h120} · 128 ${h128} · Gecikmiş ${h120} · Mutabakat yeşil`;
const H = {};
for (const [ek, g] of [["önce", "2027-01-03"], ["sonra", "2027-01-08"]]) Object.assign(H, {
  [`Ş1-${ek}`]: { ad: `açık 550, bağlı 750 (${ek})`, adim: TAM(g), b: b("KABUL", 500, 0, 500) },
  [`Ş2-${ek}`]: { ad: `B'ye 350, açığın altında (${ek})`, adim: ALTI(g, 350), b: b("KABUL", 900, 300, 600) },
  [`Ş3-${ek}`]: { ad: `B'ye 900, açığı 250 aşar (${ek})`, adim: ALTI(g, 900), b: b("KABUL", 350, 0, 350) },
});
H["Ş4-sonra"] = { ad: "kullanıcının örneği 600 / 800 / 500", adim: ORNEK("2027-01-08"), b: b("RET 409", 1100, 0, 1100) };
// S-255-33 = A (kullanıcı 24.12.2026 16:15): kilitten SONRA yazılan, faturanın kalanını aşan tahsilat 2.5.4'teki gibi ALINMAZ; hiçbir sayı değişmez (Ş1: 1.250'nin hepsi şüpheli; Ş3: 650 normal + 600 şüpheli).
H["Ş1-sonra"].b = b("RET 409", 1250, 0, 1250);
H["Ş3-sonra"].b = b("RET 409", 1250, 650, 600);
// Kilit HİÇ konmamış dosyada S-255-31 = A geçer ("FATURA NEYSE O YAZILSIN", artan sıradaki borçtan düşer): Ş1 500, Ş3 350, Ş4 = kullanıcının örneği 600 / 800 / 500 → 300.
Object.assign(H["Ş1-sonra"], { kilitsiz: b("KABUL", 500, 0, 500) }); Object.assign(H["Ş3-sonra"], { kilitsiz: b("KABUL", 350, 0, 350) }); Object.assign(H["Ş4-sonra"], { kilitsiz: b("KABUL", 300, 0, 300) });
H["Ş5-sonra"] = { ad: "iadesiz faturayı düpedüz aşan bağlı tahsilat (S168 = B)", adim: DUZ("2027-01-08"), b: b("RET 409", 1000, 550, 450) };
// Bugün (4dc6c5185), nedeni okunarak: "önce"de 120 eksiye düşer ve Mutabakat kırmızı; "sonra"da 409; Ş3-önce'de DEVİR DURUR ("Devir Denetimi Tutmadı": yeni yılda 120).
const BUGUN_TUTMAZ = ["Ş1-önce-ikiz", "Ş3-önce-ikiz", "Ş3-önce-devirli", ...["Ş1", "Ş3", "Ş4"].flatMap(n => [`${n}-sonra-ikiz`, `${n}-sonra-devirli`])];
const s = saat("2026-09-30"), side = await boot({ now: s.now }), api = side.api;
for (const [no, h] of Object.entries(H)) {
  const T = { [no]: h }, dosyalar = {}, gor = {}; s.gun("2026-09-30");
  for (const [ad, ek] of [["kilitsiz", {}], ["ikiz", { kilit: { "2027-01-05": K } }], ["devirli", { devir: { "2027-01-05": K } }]]) dosyalar[ad] = await dosyaAc(api, `${no} ${ad}`, T, ek);
  await yurut({ s, api, H: T, dosyalar, gunde: { [SON]: async () => {} } });
  for (const [ad, d] of Object.entries(dosyalar)) await guvenli(`${no}-${ad}`, h.ad, (ad === "kilitsiz" && h.kilitsiz) || h.b, async () => { if (d.durdu) throw new Error(d.durdu); const o = d.O[no]; if (o.ret.length) throw new Error(o.ret.join(" // ")); const c = await cariOku(d.p, o); return `${o.yanit.t} · bakiye ${c.bakiye} · 120 ${(await d.p.hesap("120")) / 100} · 128 ${(await d.p.hesap("128")) / 100} · Gecikmiş ${c.gec} · Mutabakat ${await mutabakat(d.p)}`; });
}
await side.server.close(); bitis(BUGUN_TUTMAZ);
