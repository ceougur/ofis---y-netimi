# teklif-fatura — RAPOR (TASLAK; SÜREN KOŞU: rastgele sipariş dizisi tohum 2–3 × 1.000, ardından komşu testler ve e2e)

## 1. SONUÇ
Siparişten fatura, kalan denetimi ve "Önce Avansı Düş" bitti; iki küçük iş (S-258-72, S-258-74) ilk iki commit. Ana oturumdan İSTENEN tek değişiklik `server/lib/obligation-queue.mjs`'te (madde 7.1).

## 2. Kabul tablosu
| İş | Kanıt |
|---|---|
| Parça parça fatura, Düzenle, taslak, iptal, silme, geri yükleme, iade, döviz, KDV dahil, iskonto, üç parçanın kuruşu, devir, Devri Yenile | `test/siparis-fatura-258.test.mjs` 19 / 19 |
| İki kişi, çift tıklama, kopan bağlantı, iki taslak, sipariş aynı anda kapatılır ya da azaltılır | `test/siparis-fatura-yaris-258.test.mjs` 11 / 11 |
| İki kutu tablosu + "sonradan değişirse" yedi satır + S-258-56 yazıları | `test/kapora-taksit-258.test.mjs` 21 / 21 (UTC ve İstanbul) |
| Kutusuz ve siparişsiz faturanın kartı v2.5.7'nin gerçek koduyla aynı | `test/siparissiz-fatura-eski-258.test.mjs` 1 / 1 (17 kart durumu, 67 yanıt) |
| Siparişi olmayan dosya önce / sonra bayt bayt | taban ↔ bu dal: 67 yanıtın 66'sı aynı, üç PDF aynı; ayrılan tek yanıt taksitli satışın ön hesabı (formun kutusu için `advance` alanı) |
| Mobilyacı ekrandan, 13 adım | `senaryo-siparis-fatura-258` 53 / 53, `kanit.mjs kos` GEÇTİ; dört yere yazıldı |

## 3. Değişen dosyalar
- Yeni: `server/lib/invoice-order.mjs` (bağ, kalan denetimi, ret cümleleri), `server/lib/invoice-advance.mjs` (düşen avans: borç sırasının kendisiyle ölçülür, ikinci hesap yok).
- `server/routes/invoices.mjs`: bağ taslakta, Düzenle'de, iptal edilmişin kopyasında taşınır; `orderForce` eksi stok onayından ayrıdır; taksitlere kalan − düşen avans bölünür; `UPDATE plans` tek yerde (kart toplamı). `server/routes/offers.mjs`: `accountBlock` kalana bakar, `assertOrderEdit` birimi de korur. `server/routes/trash.mjs`: `orderForce`. `server/lib/invoice-pdf.mjs`: kart yoksa "kalan N taksit" yazmaz.
- Ekran: `hof-invoices.js` (`HOF.invoices.fromOrder`), `hof-teklif.js`, `hof-accounts.js` (kapora uyarısı), `hof-core.js` (`HOF.sendMail`), `admin.js` (Silinenler'den dönüşte soru), `hof-ui.css`.
- `plans.mjs` ve `obligation-queue.mjs`'e DOKUNULMADI. GÖÇ YOK, yeni paket yok.

## 4. Beklentisi değişen testler
Yok. Genişleyenler: `test/fixtures/ikiz-257.mjs` (dört sipariş yolu + "kalan"; eski yolların dizileri değişmedi), `test/bagimsiz/siparis/kos.mjs` (yalnız koşucu), `senaryo-teklif-258`, `teklif-baglar-258`.

## 5. Eski kod, mutasyon, rastgele dizi
- Eski kod (14c952281): siparis-fatura 18 / 19, kapora 18 / 19, yarış 11 / 11 kırmızı (bağ atılıyor, iki fatura birden yazılıyor, avans alanı yok).
- Mutasyon 12 / 12 yakalandı. İlk turda biri yaşadı (artan peşinli düzenleme); testi eklendi.
- Kâhin: 51 senaryo, @KAHIN@
- Rastgele: @RAST@
- Rastgele dizinin bulduğu ve düzelttiğim iki kendi hatam: kutuya dokunulmadan yazılan taslakta seçim saklanmıyordu (satırı siparişten kopunca işaret düşüyordu) · kapatılmış siparişin taslağı, bütün satırları koparılarak düzenlenebiliyordu (N7).

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
- DENENEN: @KOMSU@
- DENENMEYEN: tam `npm test`, bütün e2e yığını, 5.000+ mutabakat, 100 binlik ölçüm (ana oturumun) · Windows · koşucuda Tekrarla, silinmiş KAYDEDİLMİŞ faturanın geri yüklenmesi (S-258-31, başka paket) ve yıl sonu devri (7 + 2 + 3 senaryo YOL YOK'ta durur; devir ayrıca `siparis-fatura-258`'de var).
- BİLİNEN SINIR: parça parça faturada kuruş farkı (S-258-54). İşlem Geçmişi'nde kart önce 25.000 açılır, sonra 30.000'e büyür ("Önce Avansı Düş").

## 7. Yeni bulgular
1. **İSTEK (`obligation-queue.mjs`, kart-c'de)**: ilk taksit FATURA GÜNÜNDEYSE kaporanın düşen 5.000'i önce o günkü taksiti kapatıyor; karar N19 "düşen kısım ilk taksitten önce" diyor. Çare: `addInstallments`'ta `plan-rest` satırının `sub: sub++` yerine `sub: 0` olması. Denedim: kâhin e47 yeşil oldu, sonra geri aldım. Müşterinin borcu ve gecikmişi iki hâlde de aynı; yalnız kartta hangi satırın kapalı göründüğü değişiyor.
2. Uç durum: siparişten açılan formda BÜTÜN ürünler başka ürünle değiştirilip taksit seçilirse kutu işaretsiz gelir (program N28'i uyguluyor), kâhin modeli işaretli bekliyor. A (öneri): böyle kalsın; ekran kutunun hâlini ve bölünen tutarı zaten yazıyor. B: işaretli kalsın. C: Uç durum, böyle kalsın (modele not).
3. Uç durum değil: siparişsiz taksitli satışta "şu gün alınan … eski borçlara sayıldı" yazısı son tahsilat gününe bakar; her ay ödeyen müşteride sık görünür. A (öneri): böyle kalsın, canlıda bakılsın. B: yalnız fatura gününde alınan parada yazsın. C: siparişsizde hiç yazmasın.

## 8. Kılavuz ve sürüm notu sözleri
Kılavuz metni `KILAVUZ.md`'de. Sürüm notu: "Sipariş tek düğmeyle faturaya dönüşür; parça parça faturalanır, kalanı program izler. Taksitli satışta kapora önce düşer, kalan taksitlere eşit bölünür."
