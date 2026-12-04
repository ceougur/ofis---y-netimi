# BKT-3 küçük tur (2.5.2): rapor (TASLAK — adım adım yazılır)

SÜREN KOŞU (04.12 02:35 UTC): sıralı sürücü `scratchpad/bkt3/surucu.sh` (ekran görüntüleri → kâhin cari / defter yeni + taban → e2e parçaları 1–4) ve hız ölçümü (ABBA, ölçüm kilidinde bekliyor). Sırada: mutasyonlar (`mut-surucu.sh`, üç parça). Kopmada yalnız yarım kalan parça yeniden koşulur.

Taban: t252-bkt3-taban = 01c8a75d4 (doğrulandı; d2d4ae1ad..taban yalnız docs/). Taban kopyası: `/dev/shm/bkt3-k/eski` (git archive; etiketten yeniden kurulur). Tasarım: docs/devir/2.5.2-DEVAM/bkt3-tasarim.md (d788a5b5b).

## Biten adımlar (kanıt docs/kanit/2026-12-04/bkt3-*)

1. Kod (81bc309c1): S-BKT2-1 = A — sunucu `list()` carinin Tahsilat'ına Excel açılışını katar (lib/account-collections.mjs yeni `withOpening`; mevcut işlevlerin anlamı DEĞİŞMEDİ, `collectionsByAccount().total` açılış hariç kalır); `groupSummary()` yalnız Liste'nin kartını toplar (yerel ikinci kural kalktı → ORTA-2 kökten kapandı); ORTA-1 — `hof-core.js` sendApi GET okumasının ağ / 5xx başarısızlığını yol bazında işaretler (403 / 4xx / çağıranın iptali işaretlenmez; başarılı okuma işareti siler), `hof-live.js` hello'da işaret varsa TEK `live:resync`.
2. Yeni birim testi `test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs` (12 test): yeni kod iki TZ 12/12 GEÇTİ; taban iki TZ 2/12 (10 kırmızı — NEDEN okundu: Liste A Grubu kartı 300 (beklenen 600), 'Ödeme Yapanlar'da Ayşe yok, Grup Özeti işaretli 600 ≠ işaretsiz 1.255, kılavuz cümlesi yok).
3. Ders 28 — beklentisi BİLEREK değişen testler: `test/mi2-grup-ozeti-251.test.mjs` (7 test; Excel Velisi 300 Tahsilat'a dahil, kart 1.630 → 1.930, 4 → 5 cari, Hafta / Ay 1.680 → 1.980, Tümü 1.640 → 1.940, Grup Özeti = Liste kartı, Excel TOPLAM 1.930, Diğer testi 1.675 → 1.975) ve `test/bkt2-grup-tahsilat-acilis-252.test.mjs` (1 test; Liste [300, 450, 2] → [750, 450, 3]). Yeni kod iki TZ yeşil; taban iki TZ yalnız bu testlerde kırmızı (7 / 1 — neden okundu).
4. Kılavuz PDF'i (3588dc6f5): pdf-uret + client/kilavuz'a kopya + pdf-denetle 39/39; kılavuz-pdf-surum, kilavuz-metin-denetle, kilavuz-surum, yazim-duzeni iki TZ GEÇTİ.
5. Komşular parça A (yeni iki TZ): mi2d-grup-raporu-252 19/19, devir-d4a1-uzman 8/8, devir-d4a1-modul 9/9. Parça B (yeni iki TZ): rapor-tablodaki-kisiler-f1 8/8, reports 6/6, raporlar-224 53/53, tablo-raporlari-u3-244 10/10, cheques-overview 22/22, banka-210-kapi 10/10, banka-210-tek-kaynak 9/9, supheli-230-ayni-gun-degersiz 2/2, tyk-kapanis-dis-250 5/5, mi2-tek-numara-251 12/12, acilis-isareti-246 6/6.
6. Kuru birleşimler (geçici ağaç /dev/shm/bkt3-k/kuru, `merge --no-commit --no-ff`): beşi de ÇAKIŞMASIZ (tablo aşağıda).
