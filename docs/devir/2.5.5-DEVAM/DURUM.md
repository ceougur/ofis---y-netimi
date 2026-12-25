# 2.5.5 — KALDIĞIM YER (ana oturum; 07:08 UTC 25.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` en alttaki D kayıtları (BM-255-SON-9, BM-255-MODEL-SON, BM-255-KAPI-CANLI, BM-255-DK3-SON, "2.5.6'NIN İLK İŞİ", BM-255-TATBIKAT-1). Son aday kapısının sırası: `SON-ADAY.md` (§4 bitti; §5 sürüyor).

## Kullanıcının süren sözü
- 24.12 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ). 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat".
- Verilen tahmin (TSİ): yerel son testler ≈ 18.00 · GitHub gece yarısına doğru · paket 26 Aralık sabahı, onayıyla. Kayarsa hemen yazılır.
- SÖZ: devredilmiş BÜYÜK dosyayla devir → yedek → geri yükleme tatbikatının sonucu ayrıca yazılır (SON-ADAY §5 madde 15).
- YANIT BEKLEYEN (acele değil; S-255-38 = A yanıtlandı 25.12.2026, 2.5.6'da): iki yayın metnini GitHub'da yapıştırması (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday-son` = SON ADAY (yalnız YEREL, 6ece1a08b = 869a7c801 + mobil kapı b3072f060 + program parçası 285c4bd35 + belge). Ekran kapısı BU ağaçta koşuyor: DOKUNULMAZ, HEAD değişmez. Program parçası 2.5.5 GitHub'a giderken gönderilir.
- `duzelt-255` = dal claude/ajan-255-duzelt-ana, uç 6dd763775 (gönderildi; program parçası yok). `aday9-255` = dal claude/ajan-255-aday-ana, uca `git merge --ff-only 6dd763775` ile alınır.
- `para254-kapi` tam testin ağacı. `eski-8499`, `v254-agac` (v2.5.4) karşılaştırma kopyaları.

## Süren (arka plan)
1. Tam test a16-utc (285c4bd35; `para254-tmp/kapi/a16-utc/ozet-a16-utc.txt`; 06:33 UTC'de başladı, ≈ 80 dk). Ardından aynı commit'in İstanbul koşusu (`tam-ist`, 21:00 UTC'yi geçmez).
2. Ekran kapısı e255-son (6ece1a08b, 172 adım; `/root/destek-ortam/254-kapi/e255-son/ozet-ci-e2e-255.txt`; 07:06 UTC, aynı anda 1; tam test bitince durdurulup aynı komutla 3'e çıkarılır): `YER=4 ONCELIK=6 bash …/yedek-ana/254-kapi/e2e-kapi.sh /root/destek-ortam/ana-yk/aday-son e255-son 1 ci-e2e-255.tsv`. Sonra aynı etiketle `dis-e2e.tsv` (24).
3. Yedek tatbikatı, büyük dosya: b255 (2.5.5 devri + Devri Geri Al; `ek-tmp/tatbikat/b255.txt`); sonra b254 (2.5.4 devri: `kos.sh b254 <duzelt-255> <v254-agac>`). Küçük dosya TEMİZ (28 / 28).

## Sırayla
1. ~~dk-inceleme-3~~ BİTTİ (yalnız belge cümleleri; 6dd763775).
2. SON-ADAY §5: 172 ekran adımı (`255-kapi/ci-e2e.tsv`) + dış senaryolar · DOKUNMADAN KAYDET üçü · banka planlı e2e'leri · komşular (şema kapısı, geri yükleme) · gerçek veri ve zincirleme göç · yedek tatbikatı + devredilmiş büyük dosya · arıza · ekran yürüyüşü.
3. §6 GitHub (CI, UD, windows.yml ×2) → §7 PR ve paket (kullanıcı onayıyla).
