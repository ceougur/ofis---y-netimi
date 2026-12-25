# İddia sınaması — çürütücü: kılavuz bulguları (kod 8499a3f30; karşılaştırma v2.5.4 gerçek kodu)

Betikler kendi elimden (`/root/destek-ortam/iddia-255/curut-kilavuz/` a1.mjs, curut-ui.mjs; ham çıktı a1…a5-*.txt, u1.txt). Bulguyu yazanın betiği açılmadı. Bütün koşular çıkış 0.

| # | Bulgu | Hüküm |
|---|---|---|
| 1 | Kilitten sonra düzeltilen Alış Fiyatı devre girmiyor | DOGRULANDI (BELGE; program S-D4B1-1 = A'ya uygun) |
| 2 | "Önceki ayların sayıları değişmez" | DOGRULANDI (kılavuz cümlesi); sürüm belgesinde ayrışma BİLİNEN SINIR olarak kısmen yazılı (satır 194–195) |
| 3 | "Kesin Değil … nedenleri giderin" | DOGRULANDI (mal satan işletme); "örnek tutmuyor" kısmı kısmen çürüdü |
| 4 | Gider Raporu'nda çek + Alacak Yaz ve Banka Diğer Gider yok | DOGRULANDI (belge eksiği; kapsam S-PG-2 = A) |
| 5 | Stok kartından iadede uyarı yok, alacak gider oluyor | BELIRSIZ: yazılan adımlarla ÜRETİLMEDİ; daha dar sırada üretildi |
| 6 | Görüşme notu kutusu her sektörde yok | DOGRULANDI |

## 1. Alış Fiyatı (100 adet × 10 = 1.000; yanlış alış 5 × 200 iptal, kart 200)
Devir ön izlemesinin stok satırı, iki sürümde de aynı: hiç düzeltme yok 20.000 · Ekim'de düzelt, Ocak'ta kilitle 1.000 · Ocak'ta kilitle, düzelt **20.000** (Stok Durumu 1.000) · Ocak'ta düzelt, kilitle 1.000 ·
Ocak'ta düzelt, kilit yok **20.000** · kilitle, düzelt, kilidi kaldır, yeniden kilitle 1.000. Durduran neden yok. Karar: S-D4B1-1 = A (31.12'deki kart fiyatı) programı açıklar; S-255-30 / GOZ-1 "elle düzeltin" der, sırayı söylemez. Devrin kendisi (takas) koşulmadı, yalnız ön izleme.

## 2. İptal (Ekim 1.000 + KDV, 5 Kasım'da İptal Et; 01–31 Ekim)
Satış Faturaları 1.000 → 0; Cari Bazında Net Satış 1.000 → 0; Cari Mizanı 1.200 → 0; Ürün Satış 1.000 → 0. Gelir Tablosu 1.000, KDV Özeti 200, Hesap Mizanı 1.200 değişmez. Peşinli 200: Ekim Kasa girişi 200 → 0.
v2.5.4: liste raporları aynı; KDV Özeti ve Hesap Mizanı da 0 olurdu.

## 3. Kesin Değil (Bilanço Esası, 10 × 100 alış, 4 × 200 satış)
Ekim mahsubundan önce ve sonra iki raporda da tek neden "Satışların Maliyeti Tahminidir". Bilanço'da mahsupsuz ay yalnız "Bilgi". Örneğin tuttuğu yer: yeni yılın tarihli Bilanço'da (devirden önce) "Önceki Yıl KDV Mahsubu Yapılmamış" nedeni var, mahsup yapılınca kalkıyor.

## 4. Gider Raporu
Kutulu kira 9.000 + Alacak Yaz 7.000 ve çek + 1.000 fatura: Gider Raporu 10.000, Gelir Tablosu faaliyet giderleri 17.000. Banka Diğer Gider 5.000 (659) + 5.000 (770): Gider Raporu 0,00, not yok; Gelir Tablosu'nda ikisi de var. v2.5.4'te Banka için aynı. Raporun açıklaması kapsamı söylüyor ("faturalarının ve gider ödemelerinin").

## 5. Stok kartından iade (10 × 100 alış, 1.000 ödeme, 2 adet iade, Açık Hesap)
Ödeme iadeden ÖNCE (yazılan sıra; on düzen: ertesi gün, aynı gün, faturadan, peşin, vadeli, avans önce, KDV'li, eşit saat damgası…): bakiye 200, Vade Takip "Tahsil Edilecek Borç" 200, Karşılığını Yaz listesi BOŞ → alacak gider yapılamaz.
Üretilen dar hâl: iadeden SONRA (ya da iade tarihinden sonraki tarihle) borçtan fazla ödeme (ör. alış 1.000 → iade 200 → ödeme 1.000; ya da 400 öde, iade 200, 600 öde): aday 200, uyarı yok, yazılınca bakiye 0.
Fatura iadesinde uyarı 200 çıkıyor. İlgili karar: S-255-42 (3) = A yalnız fatura iadesini ölçüyor; "stok alış iadesi avans değildir".

## 6. Görüşme notu (ekrandan, iki tablo × üç sektör)
Dosya No + Müvekkil + AÇIKLAMA tablosu: varsayılan "Genel" kutu 0; Emlak Ofisi 0; Hukuk Bürosu 1. No + Ad Soyad + Açıklama tablosu: üçünde de 0 (Hukuk Bürosu dahil). Program bu tabloda sektörü kendisi atamıyor. Aynı koşul v2.5.4'ün kodunda da var (kaynakta okundu, ekranda koşulmadı).

## DENENMEYEN
Bulgu 1'de devrin kendisi; bulgu 5'te Tümünü Seç'in ekran davranışı; bulgu 6'nın v2.5.4 ekranı.
