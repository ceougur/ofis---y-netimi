<!-- dk-gunluk-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T10:41:10 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK, 4 ORTA.** Tam rapor yedek dalında, `docs/devir/2.5.5-DEVAM/dk-gunluk-2-rapor.md`. Dal ucu `claude/ajan-255-dk-gunluk-2` = f789f372b. Betikler `/root/destek-ortam/dk-gunluk-2/betik/`, ham çıktılar `/root/destek-ortam/dk-gunluk-2/*.log`.

**Bulgular** (hepsi gerçek programda üretildi)
- **B1 YÜKSEK (K2):** Aynı üründe son kalem bedelsizse alışın fiyatı karta geçmiyor.
  - Kart 100; tek alışta 10 × 150 + 1 × 0. v2.5.4: fiyat 150, değer 3.900, sonraki satışın maliyeti 150. Bu kod: 100 / 2.600 / 100.
  - Yer: `server/routes/invoices.mjs:3719, 3741` (lastLineOf). Kural bu farktan önce, 2714df1aa'da da vardı.
  - Öneri: ürünün fiyatı 0'dan büyük SON kalemi yazsın; `recorded` (3689) de aynı kalemi okusun.
- **B2 ORTA (K5, gerileme):** "Aynı Kayıt İki Yerde Değişti" durağının yazdığı yol sonuç vermiyor.
  - Oturumda fiyat 100'e geri alınıp Bitir'e basılınca v2.5.4 bitiyor, bu kod aynı cümleyle yine duruyor. Kalan yol Vazgeç; oturumun bütün düzeltmeleri gider.
  - Yer: `server/lib/devir/renew.mjs:296`. Öneri: oturum kartının fiyatı devir kopyasındakiyle aynıysa durmasın, elle satırları birleşime girmesin.
- **B3 ORTA (K3, gerileme):** 2.5.4'te iki kalemle alınmış üründe, silinip geri yüklenen girişin fiyatı dönmüyor.
  - Beklenen 335 / değer 9.380, çıkan 900 / 25.200. Gerçek saatle 5 üründen 2'sinde.
  - Yer: `server/routes/stock.mjs:871` (returnPrice, settlePrices çağırmıyor).
- **B4 ORTA (K9):** Kesikken gidemeyen nottan sonra, dokunulmamış kutu başkasının notunu eziyor.
  - Ayşe'nin notu gidemez; Ayşe başka kayda geçip döner; Veli yeni not yazar; Ayşe dokunmadan basınca Veli'nin son notu silinir. İki sekmede de oluyor.
  - Yer: `client/assets/hof-boot.js:152`. Öneri: gidemeyen yazı ve o andaki merkez notu saklansın, ikisi de aynıysa gönderilsin.
- **B5 ORTA, seyrek (K8):** Tamamı ciro edilen evrakla ödenen alış taslağında Vade 23.01.2027 görünüyor, kaydedilince 24.12.2026 (belge günü).
  - Yer: `client/assets/hof-invoices.js:2780` (draftPaid ciroyu saymıyor).

**İddialar**
- **K1 doğru:** 270 rastgele dizi, 258'i sonuna kadar; fiyat, değer, satış maliyeti, gün sonu ve mizan farkı 0.
- **K2 yanlış (B1):** 215 dizi. Kalan 3 fark v2.5.4'ün kendi kaybı; yeni kod doğru.
- **K3 yanlış (B3):** 270 dizi; açılış hiçbir fiyatı değiştirmedi.
- **K4 doğru:** 6 hücre, 2.081,10 ve 2.000,00.
- **K5 kısmen yanlış (B2):** onun dışında 7 koşuda 106 ürün, kart ve açılış farkı 0.
- **K6 doğru**, bakılan kadarıyla. **K7 doğru** (gerçek 1,2 sn EDM gecikmesiyle).
- **K8 kısmen yanlış (B5)**, **K9 kısmen yanlış (B4)**.
- **K10 doğru:** iki çalışma sayfası koşulmadı.
- **K11:** testler beş hatanın beşini de geçirir; nedenleri raporda.

**Karar çelişkisi:** sözcük aramasıyla aykırı eski karar bulunmadı; B2, DEVİR NEDEN DURDU kararına uymuyor. **KULLANICIYA SORULMALI:** yok. **DOĞRULANMADI:** yok.
**SONRAKİ SÜRÜME:** 2.5.4 dosyasında araya yanlış giriş girmiş, birden çok kez Düzenle'nmiş alışta aradaki günün fiyatı eski kalıyor (son fiyat doğru); not gidemese de yeşil "kaydedildi" bildirimi çıkıyor.
**DENENMEYEN:** Şirket Verisini Sıfırla; kilitli dönem ve kilit izi; USD dışı döviz; faturayla alıştan iade; Vazgeç'in izsizliği; Kredi Kartına İade cümlesi ve Stok formunun yardım yazısı (yalnız kod okundu); 200 belgelik toplu silme hızı; Windows.

**Kural notu:** kendi `/root/destek-ortam/dk-gunluk-2/tmp` klasörümdeki geçici veriyi tek tek yolla değil, ad önekli desenle sildim (kural desenle silmeyi yasaklıyor); başka klasöre dokunulmadı. Süren koşum yok.
