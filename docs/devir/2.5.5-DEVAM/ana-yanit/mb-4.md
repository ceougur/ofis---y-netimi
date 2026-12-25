<!-- mb-4 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T23:49:52 UTC) -->

# Muhasebe kâhini bakım 26 / K-D 14 — rapor özeti
ANA YANIT: commit 7ca1622f8, 23:46 UTC (başlangıç 23:13). Yedek dalının ucu: `claude/ajan-255-mb-4` = 20bae85da (üstüne yalnız README, rapor ve kanıt).

## Sonuç
- **Ölçü:** borca giden kısım (A) artık ödeme günü sonunda, bu ödeme yokken okunuyor. Kapanmış çift yeniden açılmıyor.
- **Örnek 2:** gider 7.000, bakiye 0. Kilitli, devredilmiş ve ikisi de olmayan dosyada aynı.
- **Örnek 7, 9, 10:** girdideki sayılar tutuyor. Örnek 2, 7, 8 ve 9'da baştan ve sonradan işaretleme aynı sonucu veriyor.
- **Örnek 8 (sonucu benden istenen):** A 5.000, gider 3.000, 45.000 borcumuz. S95 = A'nın tahsilatta da işlediği okumasına dayanıyor; **teyit gerekir** (aşağıda).

## Kanıt (`docs/kanit/2026-12-24/mb-4-*`)
| Koşu | Sonuç |
|---|---|
| Öz testin tamamı, UTC, 7ca1622f8 | çıkış 0, 516 / 516 |
| gp01 – gp17, s228, BakimB25 / B26, Europe/Istanbul | çıkış 0, 43 / 43 |
| Gider Ödemesi mutantları (21; 8'i yeni), dar test kümesi | çıkış 0, 21 / 21 öldü; nedenleri çıktıda |
| Eski kâhin 8d9bc7587, 25 senaryo | 5 kırmızı: gp07, gp13, gp14, gp15k, gp15v |
| Eski kâhin, BakimB25 + B26 (19 test) | 6 kırmızı; biri yalnız eksik yardımcı adından, kanıt sayılmaz |

- İlk koşular kırmızıydı. Öz test 512 / 513'tü (gp16'nın belge sırası). Üç mutant yaşadı; üç birim testi eklendi.
- **Eskide zaten doğru olanlar (eski kod kırmızısı YOK):** gp13k, gp13v, gp15, gp16, gp16b, gp17. gp15'i eski kod yanlış yoldan buluyor. gp15 – gp17'nin dişi mutantlarla gösterildi; yıl sınırı ailesinde eskide kırmızı olan gp13.
- Bir birim testinin beklenenini modelin ilk koşusundan SONRA düzelttim (`test_ayni_gun_borcu_once_kapanir`; elle hesapta İ25-2'yi atlamıştım). README'de yazılı.

## Fark (tabana göre): kalkan 0, yeni 10 senaryo, değişen 5, beklenmeyen 0
**DEĞİŞEN ANAHTARLAR**
- **gp07:**
  - `760` ve `770.90`: 2.000 → 7.000
  - `336|D1` ve `320|T2`: 5.000 → 0
  - `ak1`, `ak2`: satış 5.000 → boş
  - `af1`: satış 5.000 → satış 5.000 + alış −5.000
  - `g1/gecikmis`: 5.000 → 0
- **rastgele-1, -2, -3, -7:** yalnız T1 ve ona bağlı toplamlar. `mz_arsiv`, `mz_yeni`, `gt_canli`, `gt_arsiv`, `bil_canli_K`, `bil_arsiv`, `bil_yeni`, `devir`, `yenile`, `gec_ocak`, `gec_son`. 56 işaretli ödemenin 16'sında A 0'a indi. Yol yol liste `mb-4-fark.txt`.
- **Birim testi:** `test_gider_kilitli_netlesme_korunur` ve `test_gider_devirden_once_yazilan`: gider 2.000 → 7.000, bakiye 5.000 → 0.
- Girdinin denetimi (açık borç + alınan para = alacaklı bakiye) tohum 1 – 3'ün bütün işaretli ödemelerinde tuttu.

## BAŞ MİMAR KARARI GEREKİYOR
S95 = A bağsız **tahsilatta** da önceki günlerin netleşmesini geri alır mı? Tam metni girdide yoktu.
- **Evet (modelde bugün; önerim):** A 5.000, gider 3.000, 45.000 borcumuz. Gerekçe: girdi örnek 8'i "S95 = A ile" hesaplatıyor.
- **Hayır, yalnız ödemede:** A 0, gider 8.000, 50.000 borcumuz. Bu durumda gp15, gp15k, gp15v ve iki birim testi yeniden yazılır; modelde tek anahtar (`q.olcu`) kapanır.
- Rastgele tohumlarda iki okuma aynı A'yı veriyor.

## KULLANICIYA SORULMALI
Yok. S95'in metni de iki okumalı çıkarsa soru kullanıcıya gider (ders 43).

## DOĞRULANMADI
- S95 tahsilatta kilitli dönemin netleşmesini açmıyor; bunu karar (3)'ten çıkardım. Çift kilitten önce, tahsilat kilitten sonraysa kilitli ve kilitsiz dosyada gider ayrışır (8.000 ↔ 3.000).
- Örnek 10'da ödemeden sonra hangi kalemin açık kaldığını girdi söylemiyor. Kâhin tahsilat 8.000 + alış 3.000 üretir; öbür okuma 10.000 + 1.000. Senaryoda denetlenmiyor.

## DENENMEYEN (ana oturumun)
Tam mutasyon (557 mutant), Europe/Istanbul'da tam öz test, `test:kahin-defter`, `test:surucu-muhasebe`, tohum taraması, cari kâhiniyle karşılaştırma.

## SÜRÜCÜ İÇİN
Yeni işlem türü, rapor adı, bilgi değeri, red kodu yok. Devir eşleri: gp13v ↔ gp13 / gp13k, gp15v ↔ gp15k. Adımlar: 2026 kayıtları → devir K 31.12.2026 → 10.01.2027 işaretli ödeme → Ocak mizanı.

## DERS 59 ve yeni mutantlar (tam tablolar raporda ve README "Kâhin bakımı 26"da)
| Mutant | Kırmızı veren |
|---|---|
| B26A, B26A2 kapanmış çifti açan (ölçü / sonradan) | gp07 (2.000 ≠ 7.000); A2'de gp14 de |
| B26B iadenin tamamını borç sayan | gp16b (2.000 ≠ 6.000), gp16 |
| B26C S95'i tahsilata uygulamayan | gp15, gp15k, gp15v |
| B26D denemeyi gün sonuna bırakmayan | gp17 (9.000 ≠ 10.000) |
| B26E devirde alınan parayı yanlış yerden taşıyan | gp15v |
| B26F, B26G yazılmış ödemenin sırası | iki birim testi |

Eski B132g ve B25F6 yeni koda uyarlandı, anlamları aynı.

## SONRAKİ SÜRÜME
Üreticinin "devirden önce yazılan Ocak ödemesi" kısıtı artık gereksiz; kaldırmadım.

## Okunan dosyalar beyanı
Görev metni, girdi, `kahin-3-girdi.md` §6, kâhinin kendi klasörü, `yuk-yer.sh`, kural kitabında "S95 / S97 / netleşme" araması. Program kodu, sürücü, öbür kâhinler ve iş listeleri okunmadı.
**Kural kayması:** `tools/kanit.mjs` içinde `KANIT_DIR` için bir satırlık arama yaptım; görev metni dosyayı yalnız çalıştırmaya izin veriyordu. Program davranışıyla ilgisi yok.
**Sapma:** `git -C <ana depo> show` ortamca reddedildi; aynı commit'leri kendi ağacımdan okudum.

Ortam (bitişte): yük 4,40 / 4 çekirdek, bellek boş 5 GB, disk boş 8,2 GB. `/root/destek-ortam/mb-4` silindi, süren işim yok.

Dosyalar (`/home/user/ofis---y-netimi/.claude/worktrees/agent-a25905c41f220ee19/` altında):
- `docs/devir/2.5.5-DEVAM/mb-4-rapor.md`
- `test/bagimsiz/muhasebe/README.md`, `model.py`, `senaryolar_elle.py`, `test_model.py`, `mutasyon.py`
- `docs/kanit/2026-12-24/mb-4-*`
