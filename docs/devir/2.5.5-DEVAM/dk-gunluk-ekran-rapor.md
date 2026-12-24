YÜKSEK YOK · ORTA VAR (1) · DÜŞÜK 2

# DAR KONTROL — gunluk paketi, EKRAN yarısı (348032878; önceki kod t255-taban)

Betikler ve ham çıktı: `/root/destek-ortam/dk-gunluk-ekran/b/*.mjs`, `…/g/*.log`, ekran görüntüleri `…/g/*.png`. Sahte saat 08.12.2026, 1360 × 900 ve 390 × 844, yazım 25 ms.

## BULGULAR

### ORTA-1 — "Kredi Kartına İade"de cümle, sunucunun reddedeceği kaydı "görünür" diye anlatıyor (E5'e aykırı)
- Adımlar: kredi kartının açılışı 24.11.2026 → tedarikçi carisi › Tahsilat → yol POS, "Kredi Kartına İade" işaretli → 10,00 → tarih 20.11.2026.
- Yeni kod, tek kart: "Kartın açılış tarihi 24.11.2026. Bu tarihten önceki tahsilat karta yazılmaz; Banka › Hesabı Atanmamış Eski Hareketler'de görünür." Kaydet → **400** "Kredi Kartına İade için etkin bir kredi kartı hesabı gerekir; …" (kayıt yok).
- Yeni kod, iki kart: "…; listeden “Hesapsız (Açılıştan Önce)” seçin." O seçilince Kaydet → yine **400**, aynı ileti. Kullanıcı cümleye uyunca da çıkış bulamıyor.
- Eski kod: "Bonus kredi kartına yazılır." + aynı 400. Yani ret eskiden de vardı; yanlış olan yeni cümle.
- Yer: `client/assets/hof-bank.js:3183` (`syncOpening` durumu; `cardRefund` kutusuna bakmıyor). Sunucu kuralı `server/routes/accounts.mjs:1494` (`assertCardTarget`).
- Eski karar: Yargıç 2.3.0 #6 — "“Kredi Kartına İade” (cardRefund) kart hesabı ister; tanımlı etkin kart yoksa 108.00'a sessiz yazım yok (400)". Aynı türden yanlış cümle 2.4.9'da da ORTA sayılmıştı (`docs/2.4.9-IS-LISTESI.md:188`, ORTA-2).
- En küçük düzeltme: `linked`e `|| (box.dataset.bankPick === "card" && Boolean(form.querySelector('input[name="cardRefund"]')?.checked))` eklemek → "…; tarihi düzeltin.". Ayrı kopyada denendi: tek ve iki kartta doğru cümle çıktı, kutu işaretsizken cümle yok, çek / senet ödemesinin cümlesi aynı kaldı (`g/e7-duzeltme.log`).
- Betik: `b/e7.mjs iade` (yeni `g/e7a.log`, eski `g/e7-eski.log`).

### DÜŞÜK-1 — Tamamı peşin taslakta geçersiz vade görünüyor (E7; bu farkla geldi)
- 12 gün vadeli cari, 120,00 fatura, Nakit 120,00, Taslak Olarak Kaydet → kart "VADE 20.12.2026"; aynı taslak kaydedilince "VADE 08.12.2026". Eski kodda taslakta Vade satırı yoktu.
- Yer: `client/assets/hof-invoices.js:2868`. Öneri: ödenmemiş kalan yoksa Vade yazılmasın. Betik `b/e10.mjs pesin`.

### DÜŞÜK-2 — Tedarikçiye İade formunun yardım yazısında birim fiyat iki hane (E6'nın komşusu; eskiden de böyle)
- Alış fiyatı 0,0745 olan üründe kutu "0,0745", altındaki yazı "Alış fiyatı ₺0,07". Yer: `client/assets/hof-stock.js:381` (`money` → `priceMoney`; aynı satırdaki "Satış fiyatı" da). Betik `b/e9.mjs iade2`.

## İDDİALAR
- E1 DOĞRU: 0 / 1 / 1 + pasif / 2 POS; yalnız 3 ve 6 taksit oranı olan POS'ta kutu 3'ten başlıyor; POS → Nakit → POS → Havale; önizleme tutarla değişiyor; Enter ile kayıt; `pos_sales` satırında POS, taksit, provizyon, son 4 ve komisyon okundu; SMM ve zilden (gerçek tıklama); "POS Tanımla" ile forma dönüş. Alışta 0 / 1 / 2 kart, havale, nakit, çek yolu çalışıyor.
- E2 DOĞRU: 400 / 300, borç yok, karşı alış, SMM; kısmi tahsilat, mahsup ve arka planda yazılan alacaktan sonra güncel; yol değişince duruyor; alışta yok; mahsup yetkisi olmayana yalnız borç yazılıyor.
- E3 DOĞRU: iki oturum, ikinci denemede de ret, yazılanlar duruyor, yeniden açıp kayıt 200. Tek kişide ret yok: art arda 3 kayıt, stok ve Kasa onayı, onaydan vazgeçip yeniden, taslak → kes, tahsilat / mahsup / çek düzeltmesinden sonra Düzenle, arada başkasının tahsilatı.
- E4 DOĞRU: tuş tuş ve boş tarih, cari gidiş dönüş, peşin / açık / taksitli geçişleri, Kopyala, Düzenle, alış, elle yazılan ve silinen vade.
- E5 KISMEN: cari, stok, taksit, çek / senet, fatura formu, satıştan ve alıştan iade, dar yetkili kullanıcı doğru; titreme yok (1,5 sn'de 0 yeni değişim). ORTA-1 dışında cümle ile kaydın yazıldığı yer aynı.
- E6 DOĞRU: fatura kartı (TL ve USD), stok listesi, kartı, PDF'i, Excel'i 0,0745. Gelen belge ön izlemesi yalnız koddan okundu.
- E7 DOĞRU, DÜŞÜK-1 dışında: karışık ödeme, vadesiz çek, iki iade / iptal, vadesiz evrakta odak ve hata satırının temizlenmesi.
- E8: denenen formlarda bozulma YOK; Kasa penceresi ayrıca denenmedi. Her bölümün sonunda Mutabakat Testi temiz.

## TESTLERİN DİŞİ (senaryo-gunluk-255)
Üç mutant birden konan kopyada G1 G5 G9: 69 geçti, 1 kaldı; kalan, bilinen üst açıklama maddesi. Yani üçü de YAŞIYOR (koşuyu ana oturum yaptı, çıktıyı ben okudum; etkilerini kendi betiklerimle gördüm):
- M1 `dueOf`ta tam tarih koruması yok → tarih boşaltılınca sayfa hatası "Invalid time value".
- M2 Düzenle'de bağlı peşin satır bağsız sayılır → "tarihi düzeltin" yerine "listeden “Hesapsız” seçin" (sunucu 409 veriyor).
- M3 mahsup yetkisi olmayana "₺0,00'yi Mahsup Et ile…".
Senaryoda ayrıca Kredi Kartına İade ve iade faturası satırı yok.

## KARAR ÇELİŞKİSİ
Bulunmadı (terim aramasıyla: GECMIS-KARARLAR, 2.* iş listeleri, banka planı, C7B). ORTA-1 eski karara değil, o kararı anlatan yeni cümleye aittir.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME
M1–M3 için sınama; DÜŞÜK-2; telefonda fatura formu penceresinden geniş (497 / 352 piksel, eskide aynı); Düzenle'de "Vazgeç" karta değil listeye dönüyor (Düzenle yolu bu farkta değişmedi).

## DOĞRULANMADI
Yok.

## DENENMEYEN
Gelen e-Fatura ön izlemesi ekranda; Tahsilat Takvimi şeridinden tıklama (zille aynı işlev, koddan okundu); Devir Kapanışı'ndan önceki tarih; e-Belge açıkken Düzenle / kesim; kayıt kartından tahsilat düzeltme; Kasa penceresi.
