# 2.5.8 / KART — PARÇA A raporu

Taban 5e0fc9d3e · dal ajan-258-kart · yedek claude/ajan-258-kart

## 1. SONUÇ
Parça A'nın beş işi yazıldı. ET-60: faturanın kartında taksitlerin toplamını aşan para bir kez sayılıyor. 1 + 1-İ + 1-K: iki kartı kısmen bölünmüş müşteride para, iade ve karttan tahsilat kartın kendi borcundan düşüyor; bütün borç kartlardaysa kartların Kalan toplamı bakiye.
13/2-p3.184: kart açıldığı gün indirim ya da alış yazılmışsa da borç silinince kart küçülüyor. 10: faturada plan değişince pencere, elle verilenlerin silineceğini söylüyor. Göç yok. Son kod commit'i 2450259; ondan sonrakiler yalnız kanıt ve bu rapor.

## 2. Kabul tablosu
| Örnek | Eski | Yeni | Beklenen |
|---|---|---|---|
| ET-60: 12.000'lik fatura 6 taksit, son dördü 500'e indi, 7.000 alındı (cari 5.000) | Kalan 4.000 | 5.000 | 5.000 |
| ET-60: 5 taksit silindi, 4.000 alındı (cari 8.000) | Kalan 6.000 | 8.000 | 8.000 |
| 1: 600 + 600, her kartın 300'ü taksitli, 1.200 alındı (borç 0) | kartlar 300 + 300 | 0 + 0 | 0 + 0 |
| 1: aynısı, 1.000 alındı (borç 200) | 300 + 300 | 0 + 200 | 0 + 200 |
| 1: aynısı, 700 alındı, mayıs ortası Gecikmiş | 0 | 200 | 200 |
| 1-İ: iki kart tam, stoktan iade 800 (borç 400) | Kalan 200, 20 Ocak Gecikmiş 100 | 400, 300 | 400, 300 |
| 1-K: ikinci kartın içinden 500 (borç 700) | 400 + 100, Gecikmiş 100 | 600 + 100, 300 | 600 + 100, 300 |
| 13: 200 + 1.000 borç, 6 × 200, aynı gün indirim 200, 200'lük borç silindi (borç 800) | Kalan 1.000 | 800 | 800 |
| 13: 120 + 180 + 490, indirim 200, 120 silindi (borç 470) | 590 | 470 | 470 |
| 10: elle vade verilmiş kart, taksit sayısı 3 → 4 | pencere susuyor | cümle var | cümle var |

Planın kural tablosu (`kart-sayi/tablo.mjs`, 46 satır): eski 21, yeni 45 doğru. Kalan 21. satır (tek borç, iki kart): toplam doğru, hangi kartın önce düştüğüne kural yok; değişmedi.

## 3. Değişen dosyalar
- `server/routes/plans.mjs`: shownTotals (ET-60), cutTargets / cutPlan `unsplit` (1), debtCovers (13).
- `server/lib/obligation-queue.mjs`: kart ölçüsü kartın tutarı; bölünmemiş pay o kartın; stoktan iade (1-İ); karttan alınan para (1-K); döküm sırası.
- `server/lib/invoice-settle.mjs`: kapama defteri aynı kural. Notun (a) maddesi: bölünmemiş pay artık kuyruktaki gibi önce seçilen, sonra öbür borçlardan ayrılıyor.
- `server/routes/invoices.mjs`: `plan.handSet`; "elle dokunulmuş" ölçüsü tek işlevde (`handSetItems`), Düzenle'nin davranışı aynı. `client/assets/hof-invoices.js`: onay cümlesi.
- Yeni testler: `kart-fatura-fazla-258` (24), `kart-iki-kismen-258` (92; İş 2'nin M1–M7'si içinde), `kart-ayni-gun-indirim-258` (24), `plan-degisince-uyari-258` (11). `test/e2e/senaryo-dkfix-250.mjs` F–H adımları.
- Plandan ayrılan: 10'un cümlesine "tutar" eklendi ("vade, tutar ve açıklamalar"): yalnız tutarı elle değiştirilmiş taksit de siliniyor.

## 4. Beklentisi değişen test
Yok (koşulanlarda).

## 5. Kırmızı, mutasyon, rastgele dizi
Eski kodda kırmızı (yeni kodda hepsi yeşil, UTC ve Europe/Istanbul):
- kart-fatura-fazla: 16 / 24; "Tahsil 6.000, Kalan 6.000; beklenen 4.000, 8.000". Yeşil kalan 8'i önceden de doğru olan hâller (Mevcut Borç, cariden alınan, tamamı alınan, taksit silinmeden kapatılan).
- kart-iki-kismen: 74 / 92; "300 + 300, beklenen 0 + 200". Yeşil kalanlar M1–M5, M7 ve önceden doğru üç iade / iptal hücresi (geri dönüşü tutarlar).
- kart-ayni-gun-indirim: 16 / 24; "Toplam 1.200, beklenen 1.000". plan-degisince-uyari: 1 / 11 (işaret yok); öbür 10'u davranışın DEĞİŞMEDİĞİNİ tutar.

Elle mutasyon 25, hepsi yakalandı: ET-60 3 · kuyruk 11 (biri, "iadenin kapattığı borç düşülmez", `c7b-tur3-kart-250`'de) · kapama defteri 5 (ekran sayılarında görünmedikleri için 4 birim denetimi eklendi) · plans.mjs 3 · fatura işareti 3.
"Hangi yanlış kod geçerdi?" yanıtı her test dosyasının başında.

Rastgele dizi (eski ↔ yeni; ikizi tam bölünmüş kart). Düzelen / BOZULAN:
| Küme | Müşteri | Kalan toplamı = bakiye | Gecikmiş = ikiz | Kart sayıları = ikiz |
|---|---|---|---|---|
| tohum 2, 11–15, 101–103 | 464 | 25 / 0 | 78 / 0 | 50 / 0 |
| karttan tahsilat 201, 202 (201/47 dahil) | 96 | 18 / 0 | 24 / 0 | 28 / 0 |
| karttan + silme + iptal 401–404 (yeni) | 228 | 28 / 0 | 58 / 0 | 44 / 0 |
| iade ağırlıklı 501–503 (yeni) | 175 | 15 / 0 | 40 / 0 | 45 / 0 |
| yanında kartsız borç 301, 302 | 97 | 1 / 0 | 20 / 0 | 13 / 0 |
| kart günü indirim / alış, borç sil / azalt / geri yükle 1–6 (yeni) | 360 | 14 / 0 | — | — |

Toplam 1.420 müşteri, BOZULAN 0. Son kümede eskide doğru olan 2 alacaklı müşterinin (Kalan 0) yalnız kart Toplam'ı değişti; 2 müşteride (1/46, 3/22) Kalan hâlâ bakiyeden büyük, eskide de öyleydi (art arda silme + borçtan büyük indirim, S-257-6 sınıfı).

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN: devirli = devirsiz her hücrede · avanslı, şüpheli kayıtlı, Borçta Kalsın ile kapatılmış, iki ve üç kart, Ocak'ta tahsilat · komşu 179 dosya, 2.635 test: 2.634 geçti; kalan 1 (`kucuk-257`) kendi değişikliğimdendi, düzeltildi, yeniden 5 / 5; hof-invoices.js'i okuyan 15 dosya da yeşil.
`test:ikiz` tohum 3, 40 dizi: 40 aynı · `test:mutabakat` 1.000 işlem, tohum 4: tutarlı · kâhin cari (mutasyonsuz) 43.055 denetim, 0 fark, 412 bilinen sınır · kâhin defter 187 denetim, 0 fark · 2.5.7 koduyla devredilmiş dosya yeni kodla Devri Yenile'siz doğru okunuyor.
Ekran: `senaryo-dkfix-250` kanit.mjs ile GEÇTİ 36 / 36; onay penceresi 1366 × 768 ve 390 × 844'te görüldü, taşma yok. `senaryo-dokunmadan-fatura` 535 / 535, `senaryo-gunluk-255` 112 / 112.
DENENMEYEN: komşu dosyalar yalnız UTC'de koşuldu; rastgele diziler, sonradan eklenen `room > 0` koşulundan (sonucu değiştirmeyen kısayol) önceki kodda koştu; tam npm test, 5.000+ mutabakat, büyük veride hız, iki kişi aynı anda, kart penceresinin ekran görüntüsü (sayılar API'den okundu), form açıkken başkasının vade değiştirmesi, dövizli faturada yeni cümle, 2.5.5 / 2.5.6 ile devredilmiş dosya.
BİLİNEN SINIR: tek borcu iki karta kısmen bölen müşteride hangi kartın önce düştüğüne kural yok (tablo 21; toplam doğru).

## 7. Yeni bulgular
**B1. Kart açılmadan önce alınmış para (planın (b) notu; 15/37, 101/14). Nedeni bulundu, DÜZELTİLMEDİ.** Koşuldu (iki kodda aynı): 300 borç ve kartı var, 200 tahsil edildi. Sonra 600 borç yazıldı, kart açıldı: 300'ü 1 Aralık'a taksitli, 300'ü taksitsiz (1 Haziran). Yanlış girilen 300'lük borç silindi, 200 bu karta geçti; borç 400.
20 Ocak'ta Gecikmiş 300 yazıyor. Aynı para karttan sonra alınmış ya da kartın tamamı taksitli olsaydı 100 yazardı. Kalan (400) ve bakiye doğru. Neden: kart açılmadan önce alınan para, kuyrukta kartın borcunu kart açılmadan kapatıyor; kart açılınca bu pay önce taksitsiz kısımdan düşülüyor. Seyrek: ilk borcun silinmesi ya da iptali şart.
- A (ÖNERİ): 200 önce vadesi gelen taksitten düşsün, Gecikmiş 100 yazsın; tam taksitli kartla aynı olur.
- B: Sayı böyle kalsın, borç silinirken program "alınan para kartın taksitsiz kısmına sayıldı" desin.
- C: Uç nokta, böyle kalsın.

## 8. Kılavuz ve sürüm notu
- Yeni söz (fatura Düzenle onayı): "Bu faturanın taksitleri yeni ödeme planına göre eşit bölünür; taksitlere elle verdiğiniz vade, tutar ve açıklamalar silinir." Açık Hesap seçilince: "Bu faturanın taksit kartı kaldırılır; taksitlere elle verdiğiniz vade, tutar ve açıklamalar silinir."
- Kılavuzdaki "… taksitler yeniden bölünür" cümlesinin yanına "program kaydetmeden önce bunu söyler" eklenebilir.
- Sürüm notu: "Birden çok taksit kartı olan müşteride kartların kalanı borçla aynı olur; bazı müşterilerde Gecikmiş Borç artar (önceden eksik yazıyordu)."
