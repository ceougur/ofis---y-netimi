# 2.5.5 — KALDIĞIM YER (ana oturum; 06:26 UTC 25.12.2026; her iş sınırında yenilenir, eskisi silinir)

Önce: `docs/devir/2.5.5-IS-LISTESI.md` en alttaki D kayıtları (BM-255-SON-9, BM-255-MODEL-SON, "2.5.6 LİSTESİNE"). Son aday kapısının sırası: `SON-ADAY.md` (§4 bitti; §5 sürüyor).

## Kullanıcının süren sözü
- 24.12 20:55, AYNEN: "Ekran başında olmadığım sürede soruna 5 dk içinde cevap vermezsem baş mimar kararını, önerini uygula" (sınırlar: master, yayın, canlı servisler, müşteri / kimlik bilgisi, para kuralı ve fren sorusu HARİÇ). 05:49, AYNEN: "artık durma devam et, ajanlarıda başlat".
- Verilen tahmin (TSİ): yerel son testler ≈ 17.00 · GitHub gece yarısına doğru · paket 26 Aralık sabahı, onayıyla. Kayarsa hemen yazılır.
- SÖZ: devredilmiş BÜYÜK dosyayla devir → yedek → geri yükleme tatbikatının sonucu ayrıca yazılır (SON-ADAY §5 madde 15).
- YANIT BEKLEYEN (acele değil): S-255-38 (öneri A: 2.5.6'da) · Cloudflare panelinde istek sınırı (isteğe bağlı, kullanıcı yapar) · iki yayın metnini GitHub'da yapıştırması (görev #130).

## AĞAÇLAR (`/root/destek-ortam/ana-yk/`)
- `aday-son` = SON ADAY (yalnız YEREL, 285c4bd35 = 869a7c801 + mobil kapı b3072f060 + program parçası; program parçası 2.5.5 GitHub'a giderken gönderilir). `duzelt-255` = dal claude/ajan-255-duzelt-ana, uç b3072f060. `aday9-255` = ADAY (dal claude/ajan-255-aday-ana, uç hâlâ 8499a3f30): dk-inceleme-3 temizse `git merge --ff-only`, gönderilir.
- `model-255`, `dar-aef` (aef06d96a), `eski-8499`: karşılaştırma kopyaları; iş bitince `git worktree remove`. `para254-kapi` tam testin ağacı.

## Süren (arka plan)
1. Tam test a16-utc (285c4bd35; `para254-tmp/kapi/a16-utc/ozet-a16-utc.txt`; 06:33 UTC'de başladı, ≈ 80 dk). Ardından aynı commit'in İstanbul koşusu (`tam-ist`, 21:00 UTC'yi geçmez).
2. Yedek tatbikatı, 2.5.5 devri yolu (`ek-tmp/tatbikat/a255.txt`; betik ana yedekte `255-ara1/tatbikat/`); sonra 2.5.4 devri yolu (`kos.sh a254 <duzelt-255> <v254-agac>`). `senaryo-kucuk-255` 188 / 188 ve `senaryo-gider-odemesi-255` 123 / 123 BİTTİ.
3. dk-inceleme-3 (Workflow wf_56e65615-f20; dallar claude/ajan-255-dk-inceleme-3-<geri|belge>); yeniden BAŞLATILMAZ.

## Sırayla
1. dk-inceleme-3: yalnız yanlış cümle çıkarsa cümle düzelir (kılavuzsa PDF yeniden); kod DEĞİŞMEZ.
2. SON-ADAY §5: 172 ekran adımı (`255-kapi/ci-e2e.tsv`) + dış senaryolar · DOKUNMADAN KAYDET üçü · banka planlı e2e'leri · komşular (şema kapısı, geri yükleme) · gerçek veri ve zincirleme göç · yedek tatbikatı + devredilmiş büyük dosya · arıza · ekran yürüyüşü.
3. §6 GitHub (CI, UD, windows.yml ×2) → §7 PR ve paket (kullanıcı onayıyla).
