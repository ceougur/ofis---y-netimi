<!-- dk-son-3 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T16:12:05 UTC) -->

YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK, 5 ORTA. Bağımsız dar kontrol, fark t255-birlesim-4..t255-birlesim-5.
Rapor: `docs/devir/2.5.5-DEVAM/dk-son-3-rapor.md`. Betikler ve ham çıktı: aynı klasörde `dk-son-3-betik/` ve `cikti/`. Yedek dalı `claude/ajan-255-dk-son-3`, uç 47688c7ff.

**YÜKSEK**
- **Y1 (Ş2), devir duruyor (s5.mjs).** Kurulum: fatura 1000 ve 500, iade 400, Şüpheliye Al 1100, 31.12 kilidi, 06.01'de ilk faturaya 800, 31.01 kilidi.
  - 10.02'de 2026 devri "Devir Denetimi Tutmadı" ile duruyor: 120 beklenen 0, bulunan alacak 200; 128 beklenen 300, bulunan 500. Öncesinde Mutabakat yeşil.
  - Yalnız 31.12 kilitliyken devir tamam (yol: Ocak kilidini geri çekmek).
  - 2.5.4 bu tahsilatı baştan reddediyor (409, öneri 600). Kök neden kesin saptanmadı.

**ORTA**
- **O5 (Ş1), `server/lib/bank/doubtful.mjs:324-334`.** 2.5.4'te Mutabakat'ı yeşil dosya yeni kodda kırmızı (sizde de üretildi). Aynı tahsilatı yeni kod 409 ile reddediyor. Öneri: S-255-7 payı, sonradan çözülen / Değersiz yazılan kısma dokunmasın.
- **O1 (F2, bu farkla geldi), `client/assets/hof-invoices.js:2908-2913`.** İptal Et'e çift tıklanınca iki pencere açılıyor. Belge iptal olduktan sonra ikincisi "İptal Edilsin mi?" diye ekranda kalıyor. Öneri: istek sürerken ikinci tıklama yok sayılsın.
- **O2 (F2, bu farkla geldi), aynı satırlar.** Bağlantı kopuk ya da sunucu hatalıyken İptal Et sessiz: pencere de bildirim de yok. Önceki kodda pencere açılıyordu. Öneri: try / catch + `HOF.toastError`.
- **O3 (F2).** Pencere açıkken gün dönerse 31.03 yazıyor, veri tabanına 01.04 yazılıyor. Öneri: görülen gün istekle gitsin, farklıysa 409.
- **O4 (K1), `iletiler.mjs` 'kart-yeni-yilda-kaldi'.** "Eksikse taksit ekleyin" yolu işe yaramıyor: eklenen 200'ün Kalan'ı 0, kart toplamı 400'de kalıyor. Çalışan yol: cari kartında + Taksit Planı → Carinin Mevcut Borcu. Cümle birlesim-4'te de var.

**DÜŞÜK (5, ayrıntı raporda)**
- D1: canlı yenileme kopukken başkasının düzenlediği belgede pencere yine açılıyor.
- D2: PDF'te "Temmu / z" bölünüyor, kesilme yok.
- D3: devirden sonra, yalnız iptal faturası olan carinin türü değişebiliyor; defter bozulmuyor.
- D4: üreteçte bir istek 2.5.4'te ret, yenide kabul (tohum 704).
- D5: 5'ten çok kartta kalanlar adsız.

**Hükümler**
- F1 doğru: kilitli dönemde 23 carinin 23'ü bağımsız kâhinle aynı; devirli ayakta D3.
- F3, A1, A2 doğru: 2.5.4 ve 2.5.1 dosyaları, devir ve Devri Yenile dahil; fark yalnız KALAN (1).
- F2, K1, Ş1, Ş2 çürüdü. K1'de yazılan nedenler doğru, yol yanlış. Ş1'de kilitsiz 30 tohumda yanıt, cümle ve şüpheli tutar farkı yok. Kilitli 30 tohum koştu, 508 süre sınırında yarım.
- T1: P24 / P25'te normal borç, Şüpheliden Çıkar / Değersiz ve 31.01 kilidinden sonra devir yok; Y1 ve O5 testlerden geçer. e2e D2 çift tıklamayı ve kopuk bağlantıyı denemiyor.

**Karar çelişkisi:** S-255-7 = A ("kilitlenince geri çıkmaz") ile baş mimarın "önce normal borçtan" yorumu.

**KULLANICIYA SORULMALI**
- Müşterinin 500 normal borcu da varken 31.12 kilitlenince şüpheli 300'den 500'e çıkıyor; kilit açılınca ya da devirde 300. 2.5.4'te de böyle.
- A (önerim): 300 kalsın. B: 2.5.4'teki gibi 500. C: uç durum böyle kalsın (BİLİNEN SINIR).

**DOĞRULANMADI:** Y1 ve O5'in birlesim-4'te de olup olmadığı.

**DENENMEYEN:** tahsilatı kilitten önce girilmiş 2.5.4 dosyasının Ocak kilitliyken devri; 2.5.4 ile devredilmiş dosyada O5; mahsup, banka / POS tahsilatı; gerçek e-Belge servisi; S-255-28'in kendi hücresi; toplu iptalin ekranı.

**Ortam:** geçici veri silindi (3,6 GB → 46 MB; sonra 6 küçük s5 klasörü kaldı, klasör toplam 221 MB). Süren koşum yok. Yük 5,13 / 4 çekirdek, bellek 12 GB kullanılabilir, disk boş 14 GB.
