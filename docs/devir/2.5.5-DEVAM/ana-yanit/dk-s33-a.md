# dk-s33-a — ana oturum 17:32 UTC 24.12.2026'da durdurdu (kullanıcı kararı: uç durum bilinen sınır); son iletisi YOK, aşağıdaki rapor TASLAĞI aynen

HÜKÜM (taslak, 24.12.2026 17:06 UTC): YÜKSEK bulgu VAR — X1 çürütüldü.

## B1 — YÜKSEK (X1): 2.5.4'te TEMİZ dosya bu kodda KIRMIZI açılıyor (Değersiz satırı + önceden yazılmış, daha ileri tarihli bağsız tahsilat)
Sıra (hepsi 2.5.4'ün gerçek koduyla, her istek 200): 01.10.2026 Borç Yaz 500 · 02.10 fatura A 1.000 · 05.10 A'dan iade 400 · 06.10 Şüpheliye Al 500 · 14.01.2027 A'ya bağlı nakit 800 · 15.01 Borç Yaz 1.000 ·
20.01 Dönem Kilidi 31.12.2026 · 22.01 bağsız nakit 300 · 25.01'de, 21.01 tarihli Değersiz 200 (w1; 100'lükte de aynı: w1b).
2.5.4: bakiye 800, Mutabakat Testi yeşil. Bu kod (aynı dosya): bakiye 800, KIRMIZI "Değersiz Alacak satırı 21.01.2027 200,00 TL: yazıldığı andaki sınırı (0,00 TL) aşıyor … (S270)". 25a09cc5f de kırmızı.
Neden: server/lib/bank/doubtful.mjs writtenAmountsFit yalnız Değersiz'in kayıt dışına taşan kısmını (outsideMinor) ve çıkarma başlığını okur; Mutabakat'ın S270 değişmezini (writeOffInvariantProblems, koşul i) okumaz.
En küçük düzeltme: writtenAmountsFit, kesintili dünyada writeOffInvariantProblems'in (i) koşulunu da sağlamalı (aynı işlev, aynı `linked`).
SÜREN KOŞU: tohumlu 2.5.4 üreteci (tohum 101+), devir yolları.
