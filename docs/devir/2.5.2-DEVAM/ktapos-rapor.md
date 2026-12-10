# KTA-POS — rapor taslağı (adım adım yazılır; son hâli ajanın son iletisidir)

SÜREN KOŞU: cari kâhini taban (/root/destek-ortam/ktapos-eski) + yeni, iki TZ — /root/destek-ortam/ktapos/kahin.sh cari; sonra defter ve muhasebe sürücüsü. Kesilirse yalnız yarım kalan (kâhin × taraf × TZ) yeniden.

## Durum
- Adım 0 tasarım notu: 387be0e7b (docs/devir/2.5.2-DEVAM/ktapos-tasarim.md); taban yeniden üretimi: b37552c90 (docs/kanit/2026-12-10/ktapos-taban-yeniden-uretim/).
- Madde 1 (fatura peşini) + 2 (kısmi aktarım): 46a92bdd5 — test/devir-ktapos.test.mjs ilk describe (13/13 iki TZ); tabanda kuru koşu 409 'on-denetim' (13 iptal).
- Madde 5 (dürüst iletiler): b3a7fbee8 — 'devri bekletin' kalktı; valörü K ve öncesinde olan tahsilatta "bankaya geçişini işleyin" (işlenince durdurmanın kalktığı sınamayla
  kanıtlı), sonrasında "beklemek bu nedeni gidermez"; ekrandan giderilemeyen türde destek cümlesi nedeniyle. Kanıt 678489785 (iki TZ 54/54; tabanda 5/6 beklenen nedenle kırmızı).
- Madde 6 (Devir Raporu 'Bekleyen POS' bölümü): 32d566556 — sunucu satırları (istemci değişmedi); yeni ekran senaryosu senaryo-ktapos-devir-252 18/18 (ekran görüntüleri
  not defterinde, kanıt commit'inde depoya); madde 5 kodunda bölüm boş → kırmızı (iki TZ).
- Madde 7 (POS iadesi ölçümü): a48c1e61e — dört iade devirli = devirsiz; kısmi kaydın iade tavanı AYRIŞIYOR (devirsiz 1.200'e göre kabul, devirli 400'e göre ret) → S-KTAPOS-1.
- Madde 3 (kayıt tahsilatı) + 4 (stok satışı): KODLANMADI → 'SONRAKİ DEVİR TURUNA' + BAŞ MİMAR KARARI GEREKİYOR (stok izi ya Mutabakat'ın "miktar > 0" kuralına ya da
  Devri Yenile'nin devir_run silmesine (renew.mjs — yazılmaz) çarpıyor; ayrıntı son raporda). İletileri dürüst (madde 5).
- v2.5.1 gerçek kod verisi + Geri Al → yeniden devir: 549fb423f (tabanda 409 ile kırmızı).
- Mutasyon: 9a8864b75 — 11 mutant iki TZ'de öldü (docs/kanit/2026-12-10/ktapos-mutasyon/).
- Komşu parçaları 00–03 (156 dosyalık taramanın 120 birim dosyası): a087e18d7 — 199+171+212+405 iki TZ geçti (5ea6d43). Parça 00'ın ilk koşusu K6 statik taramada kırmızıydı (carryPartialPos izinli listede yoktu) → 5ea6d43.
- Komşu parça 04 (ders 60): d9f9f5ea6 — iki TZ 172/172. Kuru birleşim (dört dal, çakışmasız) + etkileşen 26 dosya: 0c8d8a9ec — iki TZ 202/202.
