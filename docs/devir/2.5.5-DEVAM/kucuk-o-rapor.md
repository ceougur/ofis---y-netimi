# 2.5.5 kucuk-o — rapor (Operatör Merkezi, O1 ve O2)
ANA YANIT HAZIR: site a1f5766 (02:08 UTC, 24.12.2026). Yama: `kucuk-o-yama/` (2 dosya; taban site 1f34137, ağacı 8400b21 ile aynı).
Yama temiz kopyaya uygulandı, sonuç site ağacıyla birebir aynı. Site deposuna GÖNDERİLMEDİ.

## Değişen davranış (önce → sonra)
- Lisanslar › Süreyi değiştir: 31.01.2027 +1 ay 03.03.2027 → 28.02.2027; +3 ay 01.05 → 30.04.2027; 31.08.2027 +6 ay 02.03.2028 → 29.02.2028; 29.02.2028 +1 yıl 01.03.2029 → 28.02.2029.
  Saat dilimi Tokyo olan bilgisayarda 29.02.2028 +1 ay 31.03 → 29.03.2028. Kaydet'te giden değer 2027-02-28T20:59:59.000Z.
- + Yeni lisans, 29.02.2028'de: 1 yıl 01.03.2029 → 28.02.2029; 2 yıl 01.03.2030 → 28.02.2030.
- Ofis ve lisans kartı › Geçmiş: basınca bir şey yapmayan ofis adı düğmesi → düz yazı (üç satırda 3 → 0 düğme, ad üçünde de yazılı).
- Değişmeyen: ayın 28'ine kadarki günler, 31.01 +1 yıl, süresi dolmuş / süresiz lisansta bugünden sayma, Özet ve Hareketler'deki ad düğmeleri.

## Değişen dosyalar
`web/assets/admin.js` (+10 −14), `test/operator-kurallar.test.mjs` (+10).

## Maddeler
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| O1 | iki hesap `addMonthsYmd` kullanır, yerel `addMonths` silindi | 3 birim satırı + kaynak denetimi; ekran O1-1…O1-9 | bitti |
| O2 | `eventRow`'a `link` seçeneği; Geçmiş `link: false` | ekran O2-1…O2-4 (O2-1 / O2-2 telefon da) | bitti |

## Kırmızı / yeşil
- Birim (`node --test test/operator-kurallar.test.mjs test/operator-api.test.mjs`): eski kod UTC ve Europe/Istanbul'da çıkış 1, 21 test, 1 kaldı (kaynak denetimi). Yeni kod iki TZ'de çıkış 0, 21/21, atlanan 0.
  Üç yeni `addMonthsYmd` satırı eski kodda da yeşildir: kural zaten doğruydu, sayfa onu kullanmıyordu.
- Ekran (`kucuk-o-ekran.mjs <web> [görüntü klasörü]`, Chromium, taklit uçlar): eski kod çıkış 1, 24 hücre, 14 kaldı; görülen tarihler iş emrinin "yanlış kod" sütunundaki `setMonth` değerleri. Yeni kod çıkış 0, 24/24, sayfa hatası yok.

## DERS 59 / mutantlar (15 mutant: 14 yakalandı, 1 eşdeğer)
| Mutant | Yakalayan |
|---|---|
| m1 uzatma `setMonth` · m2 yeni lisans `setMonth` | birim + O1-1… / O1-7 |
| m3 hep 28 · m4 hep ay sonu | birim + O1-2, O1-3 / O1-8 |
| m5 gün sonu UTC · m7 +3 ay = 4 | O1-5 / O1-2, O1-8 |
| m6 bugünü UTC günüyle alan | ilk koşuda YAŞADI; eklenen hücre (01.01.2028 01:00 İstanbul, bilgisayar UTC → 01.01.2029) yakaladı: 31.12.2028 |
| m8 `link` verilmedi · m9 yalnız kurulum kartı · m14 lisans dalı atlanmadı | O2-1, O2-2 |
| m10 düğme her yerde kalktı · m11 konumlu `link` + `map(eventRow)` | O2-3, O2-4 / O2-1, O2-2, O2-4 |
| m12 adı da silen · m13 kaçışlamayan | O2-1, O2-2 |
| m15 yalnız Özet'te `map(eventRow)` | EŞDEĞER: seçilen imzada sıra numarası `link`'i kapatmaz |
m5, m7–m14 ve m6'yı YALNIZ ekran denetimi yakalar; o denetim site deposunda değil, bu klasördedir.

## Komşular
`grep "addMonths|eventRow|class=\"who\"|setMonth" web test`: admin.js, admin-kurallar.js ve testi; başka kullanan yok. `admin-kurallar.js`, `admin.css`, `supabase/`, `web/api/` değişmedi.

## Ekran görüntüleri
`/root/destek-ortam/kucuk-o/shot-sonra/` (önce: `shot-once/`). Bakılanlar: O1-1 masaüstü ve telefon, O1-7, O2-1 masaüstü, O2-2 telefon, O2-3, O2-4. Taşma yok; Geçmiş'teki ad satırın kalanıyla aynı yazıda.
Bakılmayanlar: O2-1 telefon, O2-2 masaüstü (hücreleri geçti).

## Görev metninden sapma
`git worktree add` (site deposunda) yalıtım kuralınca reddedildi. Site GitHub'dan bu ağacın altına (`site-kucuk-o/`, izlenmiyor) klonlandı; `/home/user/destekofis`'e yazılmadı.

## Öbür başlıklar
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. İŞ EMRİ EKSİK: yok. ALAN DIŞI: yok.
- SONRAKİ SÜRÜME: O2'nin site deposunda kalıcı testi yok (iş emri istemiyor).
- DENENMEYEN / DOĞRULANMADI: canlı hizmet, gerçek veritabanı, site deposunun öbür testleri, Windows, Chromium dışı tarayıcı; güvenlik işinin aynı dosyadaki değişikliğiyle birleşim (açılmadı).
