# teklif-fatura — RAPOR (TASLAK; SÜREN KOŞU: rastgele sipariş dizisi 3 × 1.000, ardından mutasyon ve komşu testler)

## 1. SONUÇ
Siparişten fatura, kalan denetimi ve "Önce Avansı Düş" bitti; iki küçük iş (S-258-72, S-258-74) ilk iki commit. Ana oturumdan İSTENEN tek değişiklik `server/lib/obligation-queue.mjs`'te (madde 7.1).

## 2. Kabul tablosu
| İş | Kanıt |
|---|---|
| Parça parça fatura, Düzenle, taslak, iptal, silme, geri yükleme, iade, döviz, KDV dahil, iskonto, üç parçanın kuruşu, devir, Devri Yenile | `test/siparis-fatura-258.test.mjs` 19 / 19 |
| İki kişi, çift tıklama, kopan bağlantı, iki taslak, sipariş aynı anda kapatılır ya da azaltılır | `test/siparis-fatura-yaris-258.test.mjs` 11 / 11 |
| İki kutu tablosu + "sonradan değişirse" yedi satır + S-258-56 yazıları | `test/kapora-taksit-258.test.mjs` 19 / 19 (UTC ve İstanbul) |
| Kutusuz ve siparişsiz faturanın kartı v2.5.7'nin gerçek koduyla aynı | `test/siparissiz-fatura-eski-258.test.mjs` 1 / 1 (17 kart durumu, 67 yanıt) |
| Siparişi olmayan dosya önce / sonra bayt bayt | taban ↔ bu dal: 67 yanıtın 66'sı aynı, üç PDF aynı; ayrılan tek yanıt taksitli satışın ön hesabı (formun kutusu için `advance` alanı) |
| Mobilyacı ekrandan, 13 adım | `senaryo-siparis-fatura-258` 53 / 53, `kanit.mjs kos` GEÇTİ; dört yere yazıldı |

## 3. Değişen dosyalar
## 4. Beklentisi değişen testler
## 5. Eski kod, mutasyon, rastgele dizi
## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
## 7. Yeni bulgular
## 8. Kılavuz ve sürüm notu sözleri
