# DAR KONTROL H1 — rapor taslağı (2.5.3; fark t253-d3c..t253-h1, d715b3cf2)

DURUM: TASLAK (bölümler bitince güncellenir).

SÜREN KOŞU: eski kod (t253-d3c) karşılaştırması — dar-h1.mjs BOLUM=T,D,K,B,R,W,X,A; başlangıç ~09:00 UTC; çıktı docs/kanit/2026-12-12/dk-h1/eski-*.txt

## İlk bulgu (üretildi — yeni kodda)

**H1-DK-1 — ORTA — Banka Ayarları → Hesap Eşlemeleri'nde Diğer Gider / Diğer Gelir varsayılanı AYNI SEKMEDE değiştirilince, + Diğer İşlem formu eski varsayılanı kurar ve kayıt deftere o hesapla gider.**
- Madde: KAPSAM (1) ("Banka Ayarları'nda değiştirilmişse ayardaki" — D BM-253-H1-0 (c), NE ARA (a)).
- Betik: `docs/kanit/2026-12-12/dk-h1/dar-h1.mjs` BOLUM=A; çıktı `docs/kanit/2026-12-12/dk-h1/yeni-A-X.txt`.
- Çıktı (yeni kod t253-h1): ilk açılışta Gider kutusu 659; ekrandan kaydedilen ayar Diğer Gider 770 / Diğer Gelir 642 (sunucu okuması); sonra + Diğer İşlem: Gelir kutusu **649** (beklenen 642), Gider kutusu **659** (beklenen 770); defter `BNK-2026-000006 expense 659 D 4.321,00` (istek gövdesi gl=659). Bir banka yazımından sonra yeniden açılan formda 770 (önbellek boşalınca doğru).
- Ekran: `docs/kanit/2026-12-12/dk-h1/ekran-yeni/ayardan-sonra-diger-gider.png`.
- Kök neden: `client/assets/hof-bank.js` `voucherMeta()` (satır ~1492) formun varsayılanlarını (meta.defaults) modül önbelleğinde (`metaCache`) tutar; önbellek yalnız banka yazımında (`afterWrite`, ~2368) ve BAŞKA kullanıcının canlı değişikliğinde (~3382; sunucu `changed(user, …)` yayını `except: user.id`) boşalır. `saveSettings` (~747) ayarı kaydedince önbelleği BOŞALTMAZ. H1 farkı tür değişiminde değeri `meta.defaults.otherExpense / otherIncome`'dan kurar (~2164) ve formun gönderdiği `gl` sunucunun ayar varsayılanını ezer → kayıt eski varsayılana yazılır.
- Eski kodda durum: (eski kopya koşusu sürüyor — sonuç aşağıya yazılacak).
- En küçük düzeltme: `saveSettings` başarıyla döndüğünde (ve "Tümünü Varsayılanlara Dön" / ayar sıfırlama yolunda) `metaCache = null` (+ gerekirse `choicesCache = null`); kalıcı test: ayarı ekrandan değiştir → aynı sekmede + Diğer İşlem → Gelir 642 / Gider 770 ve defter 770.
