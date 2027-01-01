// 2.5.8 ET-65 (S-258-50 = A, kullanıcı: "Değersiz yazılan tutar kendi faturasından düşsün: kalanlar 1.200 ve 0, gecikmiş 1.200. Güncellemeden sonra yazdıklarınızda geçerli olur, eskiler değişmez").
// Her hücre iki dosyada yürür: devredilmemiş (31.12 kilitli) ve programın kendi devriyle devredilmiş; ikisi aynı, sayılar ELLE.
//
// NASIL BOZULUR: iki faturaya bölünen satır · taksitli fatura, sonradan karttan tahsilat · Mevcut Borç kartı · tahsilat satırın ya da öbür faturaya bağlı · satır silinip geri yüklenir · elle borç ·
//   alışla netleşen cari · satır devirden sonra yazılır · ikinci devir · yıl kilidi · iki kişi aynı anda yazar · eski (dökümsüz) satır (goc72-258: sayılar 2.5.7'deki gibi).
// S-258-112 = A (kullanıcı: "Bu sırada da kendi faturasından düşsün; program size soru sormaz"): başka bir kayıt ÖNCE şüpheliden çıkarılır, sonra değersiz yazılır; değersiz yazılmış faturaya iadenin üç adımı
//   (satırı sil, iadeyi gir, kalanı yeniden yaz) da bu sıradır. Çıkarılan borcu açık kalan kayıt tutamaz; ters alınma sırasında, kartta, kısmî yazımda, yeni yılda ve Silinenler'den dönünce de.
// S-258-120 = A (kullanıcı: "Şüpheliye alınan tutar bir faturanın açığına kuruşu kuruşuna eşitse Değersiz yazılınca hep o faturadan düşsün"): başka kayıt çıkarılmasa da, tek kayıtta da. Tutar hem tek faturaya hem en
//   eski birkaç borcun toplamına eşitse fatura kazanır; çıkarılıp yeniden alınan kayıt yine kendi faturasındandır; araya eski tarihli borç girse de değişmez; kayıttan sonra kesilen eşit tutarlı fatura aranmaz.
// S-258-128 = A (kullanıcı: "Üçü de düzelsin, tek tur"): geçmiş tarihle girilen kayıt, o günden sonra kesilmiş eşit tutarlı faturayı kendinin saymaz; yarısı değersiz yazılıp çıkarılan faturanın kalanı yeniden
//   alınınca yine kendi faturasındandır (yazılan kısım geri dönmez). Üçüncüsü test/degersiz-stok-iade-258.test.mjs'te.
// DERS 59 (hangi yanlış kod geçerdi?): yalnız yazım anına bakan → Geçmiş Tarihli Kayıt (0 yerine 1.320) · çıkarılan kaydın bütününü geri veren → Yarısı Yazılıp Çıkarılan (1.200 yerine 700) · yalnız çıkarmadan sonra bakan → Tek Kayıt (1.200 yerine 100) · toplamı öne alan → Toplamı da Tutan (1.100 yerine 0) · çıkarılmış kaydın borcunu sonra alınana kapatan → Yine
//   Kendi Faturası (1.200 yerine 100) · yalnız tek faturalı satırı bağlayan → İkiye Bölünen · taksitli faturayı atlayan → Taksitli · dökümü geçmişe yazmayan devir → devirli ↔ ikiz ve ikinci devir ·
//   çıkarmadan sonraki satırı eski borçtan düşen → Önce Çıkarılan (1.200 yerine 100) · kayda alınırken en eski borcu saklayan → Ters Alınan (1.100 yerine 0) · yalnız tam tutarda bağlayan → Parça Parça · kayıttan sonra kesilen faturayı
//   kaydın sayan → Sonradan Eşit Fatura (700 yerine 1.700) · satırın artanını kaybeden → Taksitli (karttan 200 alınınca 300) · yalnız ekrandaki Kalan'ı değiştiren → Gecikmiş 1.200 ve 900 · satırı faturanın ön ödemesi gibi kuyruğun başına alan → Kısmî.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { degersiz } from "./fixtures/degersiz-kdv-255-ortak.mjs";
import { dosyaAc } from "./fixtures/fatura-255-ortak.mjs";
import { OCAK, SUBAT, alis, borcKarti, borcYaz, devret, elle, fatura, faturaya, g, gorunum, iade, karttan, kos, ozet, supheli, tahsilat, taksitliFatura } from "./fixtures/ikiz-255-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const kayitlari = async (p, o) => (await p.ok("şüpheli kayıtlar", p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records;
/** Tutarı verilen açık şüpheli kayda Değersiz Yaz / Şüpheliden Çıkar; satırı sil; Silinenler'den geri yükle. */
const acik = async (p, o, kayit) => (await kayitlari(p, o)).find(r => r.amountMinor === kayit * 100 && r.stateKey === "open");
const yaz = (gun, kayit, tutar) => elle(gun, async (p, o) => { const row = await acik(p, o, kayit); await p.ok(`değersiz ${tutar}`, p.api.post(p.w(`accounts/${o.C}/doubtful/${row.id}/write-off`), { amount: String(tutar), date: g(gun) })); });
const cikar = (gun, kayit) => elle(gun, async (p, o) => { const row = await acik(p, o, kayit); await p.ok("çıkar", p.api.post(p.w(`accounts/${o.C}/doubtful/${row.id}/release`), { date: g(gun) })); });
const sil = gun => elle(gun, async (p, o) => { const row = (await kayitlari(p, o)).find(r => r.writeOffs?.length); await p.ok("satırı sil", p.api.del(p.w(`accounts/${o.C}/doubtful/${row.id}/write-offs/${row.writeOffs[0].entryId}`))); });
const geriYukle = (gun, tur = "doubtful-writeoff") => elle(gun, async (p, o) => {
  const cop = url => `/api/admin/trash${url}?hofCompany=${p.company}`;
  const row = (await p.ok("Silinenler", p.api.get(cop("")))).find(x => x.kind === tur && x.title === o.ad);
  await p.ok("geri yükle", p.api.post(cop("/restore"), { id: row.id }));
});
const kayitSil = (gun, kayit) => elle(gun, async (p, o) => { const row = await acik(p, o, kayit); await p.ok("kaydı sil", p.api.del(p.w(`accounts/${o.C}/doubtful/${row.id}`))); });
/** Kartı sil; Mevcut Borç kartının tutarını düşür. */
const kartSil = gun => elle(gun, async (p, o) => { await p.ok("kart sil", p.api.del(p.w(`plans/${o.k[0]}?force=1&cashForce=1`))); o.k = []; });
const kartDusur = (gun, tutar) => elle(gun, (p, o) => p.ok("kart düşür", p.api.put(p.w(`plans/${o.k[0]}`), { total: String(tutar) })));
const ikiFatura = (vadeB = "20.11") => [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, vadeB), supheli("01.12", 1200), supheli("01.12", 1100)];
// Kartın bölüştürdüğü borç, kartın tutarına eşit olan 1.100'lük faturadır (S-258-81 = A).
const kartliFatura = [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), borcKarti("11.11", "11.11", 1100, 2, "15.04"), supheli("01.12", 1200), supheli("01.12", 1100)];
// [adım, 20.01: "gecikmiş · kartın taksitleri", açık faturaların kalanları, 20.02: aynısı]
// Taksitli fatura Açık Faturalar'da yoktur (kartından izlenir). Silinen: 1.100'lük kayıt yeniden açık; M13 (değişmedi) açık kaydı vadesi en eski borçta tutar → 1.200 − 1.100 = 100;
// yarısı değersiz yazılan kaydın açık 500'ü de öyle → 1.200 − 500 = 700; 300 tahsil edilince borç 900, kayıtta 200 kalır → yine 700.
const hucreler = {
  Mehmet: { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), cikar("15.12", 1200), faturaya("25.01", 0, 600)], ocak: ["1200", [1200]], subat: ["600", [600]] },
  "İkiye Bölünen": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "20.11"), fatura("10.11", 1000, "25.11"), supheli("01.12", 1200), supheli("01.12", 2100), yaz("10.12", 2100, 1500), tahsilat("25.01", 200)], ocak: ["0", [1200, 600]], subat: ["0", [1000, 600]] },
  Taksitli: { adim: [fatura("10.11", 1000, "15.11"), taksitliFatura("10.11", 1200, 3, "15.12"), supheli("01.12", 1000), supheli("01.12", 1200), yaz("10.12", 1200, 700), karttan("25.01", 0, 200)], ocak: ["0 · 0,100,400", [1000]], subat: ["0 · 0,0,300", [1000]] },
  "Borç Kartı": { adim: [fatura("10.11", 1200, "15.11"), borcKarti("11.11", "11.11", 1200, 3, "15.12"), fatura("12.11", 1100, "20.11"), supheli("01.12", 1100), supheli("01.12", 1200), yaz("10.12", 1200, 1200), cikar("15.12", 1100)], ocak: ["1100 · 0,0,0", [1100]], subat: ["1100 · 0,0,0", [1100]] },
  Kısmî: { adim: [...ikiFatura(), faturaya("05.12", 1, 400), yaz("10.12", 1100, 500), tahsilat("12.12", 300), faturaya("25.01", 1, 150)], ocak: ["0", [900, 200]], subat: ["0", [900, 50]] },
  "Silinip Dönen": { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), sil("11.12"), geriYukle("12.12"), cikar("15.12", 1200)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  Silinen: { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), sil("11.12"), cikar("15.12", 1200)], ocak: ["100", [1200, 1100]], subat: ["100", [1200, 1100]] },
  "Hiç Yazılmayan": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200)], ocak: ["100", [1200, 1100]], subat: ["100", [1200, 1100]] },
  "Yeni Yılda": { adim: [...ikiFatura("15.04"), yaz("10.01", 1100, 1100), cikar("11.01", 1200), tahsilat("25.01", 300)], ocak: ["1200", [1200]], subat: ["900", [900]] },
  "Borç Yaz": { adim: [fatura("10.11", 1200, "15.11"), borcYaz("10.11", 900, "15.04"), supheli("01.12", 1200), supheli("01.12", 900), yaz("10.12", 900, 900), cikar("15.12", 1200)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Kartı Silinen": { adim: [...kartliFatura, yaz("10.12", 1100, 1100), cikar("15.12", 1200), kartSil("16.12")], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Kartı Düşen": { adim: [...kartliFatura, yaz("10.12", 1100, 1100), cikar("15.12", 1200), kartDusur("16.12", 500)], ocak: ["1200 · 0,0", [1200]], subat: ["1200 · 0,0", [1200]] },
  "Kartı Yarım Silinen": { adim: [...kartliFatura, yaz("10.12", 1100, 600), cikar("15.12", 1200), kartSil("16.12"), tahsilat("25.01", 300)], ocak: ["700", [1200, 500]], subat: ["700", [900, 500]] },
  "Kartsız Yarım": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1200), supheli("01.12", 1100), yaz("10.12", 1100, 600), cikar("15.12", 1200), tahsilat("25.01", 300)], ocak: ["700", [1200, 500]], subat: ["700", [900, 500]] },
  "İki Borç Yaz": { adim: [borcYaz("10.11", 1200, "15.11"), borcYaz("05.12", 1100, "15.04"), supheli("06.12", 1200), supheli("06.12", 1100), yaz("10.12", 1100, 1100), cikar("15.12", 1200)], ocak: ["1200", []], subat: ["1200", []] },
  // S-258-112 = A: önce çıkarılır, sonra yazılır. Üç Kayıt: 1.100 ile 1.000 yazılır, 1.200 kalır. Parça Parça: 25.01'de 300 tahsilat en eski borçtan.
  "Önce Çıkarılan": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200), yaz("20.12", 1100, 1100), faturaya("25.01", 0, 600)], ocak: ["1200", [1200]], subat: ["600", [600]] },
  "Parça Parça": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200), yaz("20.12", 1100, 500), yaz("21.12", 1100, 600), tahsilat("25.01", 300)], ocak: ["1200", [1200]], subat: ["900", [900]] },
  "Aralıkta Çıkar Ocakta Yaz": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200), yaz("10.01", 1100, 1100)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Ters Alınan": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1100), supheli("01.12", 1200), cikar("15.12", 1100), yaz("20.12", 1200, 1200)], ocak: ["0", [1100]], subat: ["0", [1100]] },
  "Yeniden Alınan": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200), supheli("18.12", 1200), yaz("20.12", 1100, 1100), cikar("21.12", 1200)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Üç Kayıt": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), fatura("10.11", 1000, "20.11"), supheli("01.12", 1200), supheli("01.12", 1100), supheli("01.12", 1000), cikar("15.12", 1200), yaz("20.12", 1100, 1100), yaz("21.12", 1000, 1000)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  // Şüphesiz Eski Borç: hiç şüpheliye alınmamış 700'lük faturaya da dokunulmaz. Borcu Belli Olmayan: 500 hiçbir faturaya uymaz; yine de çıkarılan 1.200'den değil, açık kalanların vadesi ilk geleninden düşer.
  "Şüphesiz Eski Borç": { adim: [...ikiFatura("15.04"), fatura("02.12", 700, "05.12"), cikar("15.12", 1200), yaz("20.12", 1100, 1100)], ocak: ["1900", [1200, 700]], subat: ["1900", [1200, 700]] },
  "Sonradan Kartlanan": { adim: [...ikiFatura("15.04"), borcKarti("05.12", "05.12", 1100, 2, "15.04"), fatura("06.12", 700, "07.12"), cikar("15.12", 1200), yaz("20.12", 1100, 1100)], ocak: ["1900 · 0,0", [1200, 700]], subat: ["1900 · 0,0", [1200, 700]] },
  // Kayıt alınırken borç kartın taksitlerindeydi; kart silinince kartın bölüştürdüğü faturaya döner (yarısı iade edildiği için tutardan bulunamaz). Kayıtta açık kalan 550 M13 ile en eski
  // borçta durur: 1.900 − 550.
  "Kartı Önce Silinen": { adim: [...kartliFatura, kartSil("05.12"), iade("06.12", 1, 550), fatura("06.12", 700, "07.12"), cikar("15.12", 1200), yaz("20.12", 1100, 550)], ocak: ["1350", [1200, 700]], subat: ["1350", [1200, 700]] },
  "Borcu Belli Olmayan": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), fatura("10.11", 900, "15.05"), supheli("01.12", 1200), supheli("01.12", 500), cikar("15.12", 1200), yaz("20.12", 500, 500)], ocak: ["1200", [1200, 900, 600]], subat: ["1200", [1200, 900, 600]] },
  "Aynı Tutarlı": { adim: [fatura("10.11", 1000, "15.11"), fatura("10.11", 1000, "15.12"), fatura("10.11", 1000, "15.04"), supheli("16.12", 1000), elle("16.12", (p, o) => p.supheli(o.C, 1000, g("16.12"))), cikar("18.12", 1000), yaz("20.12", 1000, 1000)], ocak: ["1000", [1000, 1000]], subat: ["1000", [1000, 1000]] },
  "Üç Adım": { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), cikar("15.12", 1200), sil("20.12"), iade("20.12", 1, 550), yaz("21.12", 1100, 550)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Kartlı Önce Çıkarılan": { adim: [...kartliFatura, cikar("15.12", 1200), yaz("20.12", 1100, 1100)], ocak: ["1200 · 0,0", [1200]], subat: ["1200 · 0,0", [1200]] },
  "Borç Kartı Önce Çıkarılan": { adim: [fatura("10.11", 1200, "15.11"), borcKarti("11.11", "11.11", 1200, 3, "15.12"), fatura("12.11", 1100, "20.11"), supheli("01.12", 1100), supheli("01.12", 1200), cikar("15.12", 1100), yaz("20.12", 1200, 1200)], ocak: ["1100 · 0,0,0", [1100]], subat: ["1100 · 0,0,0", [1100]] },
  "Satırı Dönen": { adim: [...ikiFatura("15.04"), cikar("15.12", 1200), yaz("20.12", 1100, 1100), sil("21.12"), geriYukle("22.12"), faturaya("25.01", 0, 600)], ocak: ["1200", [1200]], subat: ["600", [600]] },
  "Kaydı Dönen": { adim: [...ikiFatura("15.04"), kayitSil("10.12", 1100), cikar("15.12", 1200), geriYukle("18.12", "doubtful"), yaz("20.12", 1100, 1100), faturaya("25.01", 0, 600)], ocak: ["1200", [1200]], subat: ["600", [600]] },
  "Kartlı, Ocakta Yaz": { adim: [...kartliFatura, cikar("15.12", 1200), yaz("10.01", 1100, 1100)], ocak: ["1200 · 0,0", [1200]], subat: ["1200 · 0,0", [1200]] },
  "Borç Yaz, Ocakta Yaz": { adim: [fatura("10.11", 1200, "15.11"), borcYaz("10.11", 900, "15.04"), supheli("01.12", 1200), supheli("01.12", 900), cikar("15.12", 1200), yaz("10.01", 900, 900)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "İki Borç Yaz, Ocakta Yaz": { adim: [borcYaz("10.11", 1200, "15.11"), borcYaz("05.12", 1100, "15.04"), supheli("06.12", 1200), supheli("06.12", 1100), cikar("15.12", 1200), yaz("10.01", 1100, 1100)], ocak: ["1200", []], subat: ["1200", []] },
  "Ocakta Çıkar Ocakta Yaz": { adim: [...ikiFatura("15.04"), cikar("08.01", 1200), yaz("10.01", 1100, 1100)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  // S-258-120 = A: çıkarma olmadan da kendi faturası. İki Kayıt, İade: 1.100'lük faturanın yarısı geri gelir, kalanı değersiz; kayıtta boşta kalan 550 çıkarılınca Gecikmiş tam.
  "Tek Kayıt": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1100), yaz("10.12", 1100, 1100), faturaya("25.01", 0, 600)], ocak: ["1200", [1200]], subat: ["600", [600]] },
  "Toplamı da Tutan": { adim: [fatura("10.11", 600, "15.11"), fatura("10.11", 500, "20.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1100), yaz("10.12", 1100, 1100), tahsilat("25.01", 700)], ocak: ["1100", [600, 500]], subat: ["400", [400]] },
  "Yine Kendi Faturası": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1100), cikar("15.12", 1100), supheli("18.12", 1100), yaz("20.12", 1100, 1100)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Eski Tarihli Borç": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 2300), elle("05.12", (p, o) => p.kayit(o.C, "debt", 700, g("10.11"), { dueDate: g("11.11") })), yaz("10.12", 2300, 2300)], ocak: ["700", []], subat: ["700", []] },
  // Kayıt alınırken tutar hiçbir faturaya uymuyordu; sonradan kesilen eşit tutarlı fatura kaydın değildir (o gün yoktu): satır, duran borçlardan vadesi ilk gelenden düşer.
  "Sonradan Eşit Fatura": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 500, "20.11"), supheli("01.12", 1000), fatura("05.12", 1000, "15.04"), yaz("10.12", 1000, 1000), faturaya("25.01", 1, 300)], ocak: ["700", [1000, 500, 200]], subat: ["400", [1000, 200, 200]] },
  "İki Kayıt, İade": { adim: [...ikiFatura("15.04"), iade("05.12", 1, 550), yaz("10.12", 1100, 550), cikar("15.12", 1200), cikar("16.12", 1100)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Geçmiş Tarihli Kayıt": { adim: [fatura("10.11", 720, "15.11"), fatura("10.11", 600, "16.11"), fatura("10.12", 1320, "15.04"), elle("15.12", (p, o) => p.supheli(o.C, 1320, g("20.11"))), yaz("20.12", 1320, 1320)], ocak: ["0", [1320]], subat: ["0", [1320]] },
  "Yarısı Yazılıp Çıkarılan": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1100), yaz("05.12", 1100, 600), cikar("10.12", 1100), supheli("15.12", 500), yaz("20.12", 500, 500)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  "Yarısı Yazılıp Çıkarılan, Ocakta Yaz": { adim: [fatura("10.11", 1200, "15.11"), fatura("10.11", 1100, "15.04"), supheli("01.12", 1100), yaz("05.12", 1100, 600), cikar("10.12", 1100), supheli("15.12", 500), yaz("10.01", 500, 500)], ocak: ["1200", [1200]], subat: ["1200", [1200]] },
  Alışlı: { adim: [...ikiFatura("15.04"), yaz("10.12", 1100, 1100), cikar("15.12", 1200), alis("20.12", 300, "20.12")], ocak: ["900", [1200]], subat: ["900", [1200]] },
};

describe("2.5.8 ET-65 — değersiz yazılan tutar kendi faturasından düşer", { concurrency: false }, () => {
  const oku = r => [ozet(r), r.acikFaturalar.map(row => row.kalan / 100).sort((a, b) => b - a)];
  const sonuc = {};
  it("devredilmemiş (kilitli) ve devredilmiş dosya: elle yazılmış sayılar; ikinci devirden sonra da aynı", { timeout: 300_000 }, async () => {
    for (const devirli of [false, true]) {
      sonuc[devirli] = await kos({ devirli, hucreler, sonra: async ({ p, O, side, company, s }) => {
        s.gun("2028-01-05");
        if (devirli) await devret(side.api, company, "2027-12-31");
        else await p.kilit("2027-12-31");
        s.gun("2028-01-20");
        const son = await gorunum(p, O, { raporlu: false });
        await p.mutabakat("ikinci devirden sonra");
        return son;
      } });
    }
    const tablo = al => Object.fromEntries(Object.entries(hucreler).flatMap(([no, h]) => [false, true].map(devirli => [`${no} · ${devirli ? "devirli" : "devredilmemiş"}`, al(no, h, devirli)])));
    assert.deepEqual(tablo((no, h, d) => [oku(sonuc[d][OCAK][no]), oku(sonuc[d][SUBAT][no]), oku(sonuc[d].ek[no])[1]]), tablo((no, h) => [h.ocak, h.subat, [...h.subat[1]]]), "20.01 · 20.02 · iki yıl sonra");
    // Yaşlandırma değersiz tutarı kendi borcundan düşer: Kasım'ın 1.200'ü 20.01'de 61–90 gün sütununda tektir (Aralık'ın borcu 31–60'ta kalırdı).
    for (const devirli of [false, true]) for (const no of ["Mehmet", "Kartı Silinen", "Kartı Düşen", "İki Borç Yaz", "Önce Çıkarılan", "Üç Adım", "Tek Kayıt", "Yine Kendi Faturası", "İki Kayıt, İade"]) {
      assert.deepEqual(sonuc[devirli][OCAK][no]["alacak-yaslandirma"].map(row => row.slice(2, 7)), [["0,00 TL", "0,00 TL", "0,00 TL", "1.200,00 TL", "0,00 TL"]], `${no} · Yaşlandırma · ${devirli ? "devirli" : "devredilmemiş"}`);
    }
    for (const gun of [OCAK, SUBAT, "ek"]) for (const no of Object.keys(hucreler)) {
      const sade = r => ({ ...r, acikFaturalar: r.acikFaturalar.map(({ kalan, vade }) => [vade, kalan]) });
      assert.deepEqual(sade(sonuc.true[gun][no]), sade(sonuc.false[gun][no]), `${no} ${gun}: devirli = devredilmemiş`);
    }
    // İkiz: silinen satır hiç yazılmamış gibidir, silinip geri yüklenen satır hiç silinmemiş gibidir (kişi adı ve belge numarası dışında her okuma).
    for (const gun of [OCAK, SUBAT, "ek"]) for (const d of [false, true]) for (const [x, y] of [["Silinen", "Hiç Yazılmayan"], ["Silinip Dönen", "Mehmet"], ["Kartı Yarım Silinen", "Kartsız Yarım"], ["Satırı Dönen", "Önce Çıkarılan"], ["Kaydı Dönen", "Önce Çıkarılan"], ["Önce Çıkarılan", "Mehmet"]]) {
      if (x === "Silinip Dönen" && gun !== OCAK) continue; // Mehmet Bey 25.01'de ayrıca ödüyor
      const yalin = no => { const { bakiye, gecikmis, geciken, supheli: acik, kuyrukSupheli, liste, acikFaturalar } = sonuc[d][gun][no]; return [bakiye, gecikmis, geciken, acik, kuyrukSupheli, liste, acikFaturalar.map(row => [row.vade, row.kalan])]; };
      assert.deepEqual(yalin(x), yalin(y), `${x} = ${y} · ${gun} · ${d ? "devirli" : "devredilmemiş"}`);
    }
  });

  it("KDV payı da kendi faturalarının: geçmiş tarihli kayıtta 220, yarısı yazılıp çıkarılanda 54,55 + 45,45 (S-258-128)", { timeout: 120_000 }, async () => {
    const D = degersiz(await dosyaAc("2026-11-10"));
    try {
      D.tik();
      const [icra, yarim] = [await D.cari("İcradaki"), await D.cari("Yarım")];
      const kes = (C, net, kdv, vade, gun = "2026-11-10") => D.fatura(C, gun, { net, kdv, vade });
      const pay = async (C, did, tutar, gun) => { const { vatShareMinor } = await D.form(C, did, gun, tutar); await D.yaz("değersiz", `accounts/${C}/doubtful/${did}/write-off`, { amount: String(tutar), date: gun, vatShare: true }); return vatShareMinor; };
      const f = [await kes(icra, 600, 20, "2026-11-15"), await kes(icra, 500, 20, "2026-11-16")];
      const y = [await kes(yarim, 1000, 20, "2026-11-15"), await kes(yarim, 1000, 10, "2027-02-15")];
      D.gun("2026-12-01");
      const ilk = await D.supheliAl(yarim, 1100, "2026-12-01");
      D.gun("2026-12-05");
      const paylar = [await pay(yarim, ilk, 600, "2026-12-05")];
      D.gun("2026-12-10");
      f.push(await kes(icra, 1200, 10, "2027-02-15", "2026-12-10"));
      await D.yaz("çıkar", `accounts/${yarim}/doubtful/${ilk}/release`, { date: "2026-12-10" });
      D.gun("2026-12-15");
      const [kalan, icrada] = [await D.supheliAl(yarim, 500, "2026-12-15"), await D.supheliAl(icra, 1320, "2026-11-20")];
      D.gun("2026-12-20");
      paylar.push(await pay(yarim, kalan, 500, "2026-12-20"), await pay(icra, icrada, 1320, "2026-12-20"));
      assert.deepEqual([paylar, await D.acik(...y), await D.acik(...f)], [[5455, 4545, 22000], [1200, 0], [0, 0, 1320]]);
      await D.mutabakat("KDV payı");
    } finally {
      await D.close();
      removeTestDir(D.yer.root);
    }
  });

  it("fatura kartı 'Bağlı' yazar; WhatsApp hatırlatması, Yaşlandırma ve Cari Listesi (mobil özetin okuduğu uç) aynı tutarı okur; iki kişi aynı anda yazınca tek satır", { timeout: 120_000 }, async () => {
    const D = degersiz(await dosyaAc("2026-11-10"));
    try {
      D.tik();
      const C = await D.cari("Mehmet Bey");
      const a = await D.fatura(C, "2026-11-10", { net: 1200, vade: "2026-11-15" });
      const b = await D.fatura(C, "2026-11-10", { net: 1100, vade: "2027-02-15" });
      D.gun("2026-12-01");
      const d = [await D.supheliAl(C, 1200, "2026-12-01"), await D.supheliAl(C, 1100, "2026-12-01")];
      D.gun("2026-12-10");
      const istek = () => D.api.post(D.w(`accounts/${C}/doubtful/${d[1]}/write-off`), { amount: "1100", date: "2026-12-10" });
      const yanit = (await Promise.all([istek(), istek()])).map(r => r.status).sort();
      assert.deepEqual([yanit[0], yanit[1] >= 400 && yanit[1] < 500, D.satirlar("SELECT COUNT(*) AS n FROM account_entries WHERE source = 'doubtful'")[0].n], [200, true, 1]);
      await D.yaz("çıkar", `accounts/${C}/doubtful/${d[0]}/release`, { date: "2026-12-10" });
      assert.deepEqual(await D.acik(a, b), [1200, 0]);
      const kapatan = async id => (await D.oku(`invoices/${id}`)).closers.map(row => [row.label, row.amount, row.modeLabel]);
      assert.deepEqual([await kapatan(a), await kapatan(b)], [[], [["Değersiz Alacak", 1100, "Bağlı"]]]);
      const { totals } = await D.oku(`accounts/${C}`);
      const wa = (await D.ok("WhatsApp", D.api.post(D.w("whatsapp/targets"), { ids: [C], kind: "statement" }))).recipients[0];
      const liste = (await D.oku("accounts?limit=50")).accounts.find(row => row.id === C);
      assert.deepEqual([totals.balance, totals.overdueDebt, totals.reminderDebt, wa.overdue.amount, liste.overdueDebt ?? liste.overdue], [1200, 1200, 1200, 1200, 1200]);
      const yas = await D.rapor("alacak-yaslandirma");
      assert.deepEqual(["Vadesi Gelmemiş", "Toplam Gecikmiş"].map(ad => yas.rows[0][yas.headers.indexOf(ad)]), ["0,00 TL", "1.200,00 TL"]);
      await D.mutabakat("son");
    } finally {
      await D.close();
      removeTestDir(D.yer.root);
    }
  });
});
