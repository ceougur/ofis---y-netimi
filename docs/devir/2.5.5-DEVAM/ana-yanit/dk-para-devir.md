<!-- dk-para-devir ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T09:54:16 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK, 4 ORTA.** Beşi de gerçek programda üretildi; eski kod ayrı kopyada yan yana koşuldu.

**1. YÜKSEK (D2; S11 = A'ya aykırı; gerileme): Boş Devri Yenile, karşılıksız çekli müşterinin borç sırasını değiştiriyor.**
- Örnek (b4 P30B): 2 × 300 kart, 200 fatura, 28.12'de 300 çek, devir, 12.01'de karşılıksız, 20.02'de düzeltmesiz Yenile. Gecikmiş 300 → **0**, kart 0,300 → **300,300**. İkizde ve eski kodda Yenile'den sonra da 300 · 0,300.
- Neden: `obligation-input.mjs` withDevirLocks kilit anını `devir.years[].at`'ten okuyor, Yenile bu anı kendi gününe yazıyor (`apply.mjs:843-845`). `at` elle geri konunca sayı düzeliyor.
- Öneri: Yenile ilk devir anını korusun.

**2. ORTA (D3; gerileme): Devri Yenile hiç açılmıyor.**
- Örnek (b1): Ocak iadesinin iptali devir öncesi kopyada stoku ya da kasayı eksiye düşürüyorsa 500 `yenile:beklenmeyen`, günlükte iz yok, yeniden denemek değiştirmez. Eski kod oturumu açıyor.
- Neden: `app.mjs:607` yalnız `force: { negative: true }` veriyor. Öneri: `stock` ve `cash` da verilsin, ret günlüğe yazılsın.

**3. ORTA (D3, D6; gerileme): "Hem oturumda hem yeni yılda değiştirilmiş" cümlesi gerçek değil.**
- Örnek (b3 S1, S1b): iadesi yeni yılda iptal edilmiş taksitli faturanın kart notu değişince Yenile duruyor (eski kod: tamam). Aynı faturanın iptali de duruyor.
- Neden: `cancelLateReturns` tabandaki kartı büyütüyor, `renew.mjs:574/584` farkı yeni yıl değişikliği sayıyor.

**4. ORTA (D7): Taksit vadesi sonradan değişmişse Yenile iadenin kapattığı taksiti yanlış yazıyor.**
- Örnek (b4 Z2C): 15.03'te Gecikmiş 100 → **0**, kart 0,100,0 → 0,0,100. Neden: rewriteReturnItems bugünkü taksitlerle kuruyor.

**5. ORTA (D8): Yeni yılda iadesi olan devirli kartta tahsilat düğmesi yanlış taksitte.**
- Örnek (b9 FAT): kalanı 100 olan gecikmiş 1. taksitte düğme yok (elle istek 409 "ödendi"), "Ödendi" yazan 3. taksitte var ve 200 dönüyor. Eski kodda düğmeler aynıydı ama kalanlarla uyumluydu.
- Neden: `plans.mjs` withHeld, withPast'in üstüne geçmişsiz hesabı yazıyor; assertRoom da geçmişi okumuyor.

**İddialar**
- D1 doğru (beş carilik dosya; satırlar ve Devir Raporu verisi eski kodla aynı; PDF denenmedi). D4 doğru. D9 doğru (koddan; ağdan izlenmedi).
- D2 yanlış (bulgu 1); tek geçmiş satırı ise doğru: iki Yenile, geri al → yeniden devret, 2027 devri, sıfırlama, 001 ve 002.
- D3 yanlış (2, 3). D6 yanlış (3); öbür okunan cümleler doğru. D7 yanlış (4). D8 yanlış (5); öbür kart türleri ve telefon görünümü doğru.
- D5 kısmen: şüpheli + iadeli fatura birlikte yazılıyor; Ocak tahsilatı + yeni Aralık çeki birlikteyken yalnız ilki yazılıyor (kod yolu eskiden beri böyle).
- D10 kısmen: takasın dört kesme noktası ve yarım oturum temiz; geçmişin yazıldığı an ve disk dolu denenmedi.

**Karar çelişkisi:** S11 = A, AYNEN: "kilitli dönemdeki kapanış değişmez, fatura yeniden açılmaz" (`docs/2.5.0-IS-LISTESI.md:1076`). Arama anahtar sözcükleydi; C7B-FATURA-TASARIM okunmadı.
**KULLANICIYA SORULMALI:** yok. **Paket testleri:** bu beş yanlışın hiçbirini yakalamıyor.
**SONRAKİ SÜRÜME:** silinen (iptal edilmeyen) Ocak iadesi Aralık faturasının iptalini hâlâ engelliyor; Mevcut Borç kartında iade sonrası form sınırı 400 / ikizde 300; iki cümle ayrıntısı; Kapatılacak Fatura ayrıntısı (raporda).
**DOĞRULANMADI:** banka 'Engelle' ayarı ya da Değersiz Alacak varken bulgu 2.
**DENENMEYEN:** POS'lu dosya, gönderilmiş e-Belgeli iade, yedekten geri yükleme, şirket silme, aynı adlı cari, uzun ad, Windows, iki saat dilimi, KDV ve 'iki yerde' neden birleşimleri. 2.5.4 dosyasında yalnız bulgu 1 görüldü; 2, 3 ve 5 orada denenmedi.

Yedek dalının ucu: `claude/ajan-255-dk-para-devir` = 31e1625cc. Rapor `docs/devir/2.5.5-DEVAM/dk-para-devir-rapor.md`, betikler yanındaki `dk-para-devir-betik/`, çıktılar `/root/destek-ortam/dk-para-devir/`. Eski kopyayı ve `tmp`'yi sildim; betikleri yeniden koşmak için ikisi de yeniden kurulmalı. Yük 4,33 / 4 çekirdek, disk boş 7,9 GB.
