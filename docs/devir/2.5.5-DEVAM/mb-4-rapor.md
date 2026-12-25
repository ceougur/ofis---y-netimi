ANA YANIT HAZIR: 7ca1622f8 (23:46 UTC)

# Muhasebe kâhini bakım 26 / K-D 14 — rapor

## Sonuç
Gider Ödemesi'nin ölçüsü artık ödeme YOKKEN, ödeme gününün sonundaki net görünümden okunuyor; kapanmış çift yeniden açılmıyor. Baştan ve sonradan işaretleme örnek 2, 7, 8, 9'da aynı sayıyı veriyor. Yıl sınırında kilitli, devredilmiş ve ikisi de olmayan dosya aynı: gider 7.000, bakiye 0.
Örnek 8'in sonucu: **A 5.000, gider 3.000, 45.000 borcumuz.** Bu sonuç S95 = A'nın tahsilatta da işlediği okumasına dayanır; S95'in tam metni girdide yoktu, teyit gerekir.

## Kanıt (`docs/kanit/2026-12-24/mb-4-*`)
| Koşu | Sonuç |
|---|---|
| Öz testin tamamı, UTC, commit 7ca1622f8 | çıkış 0, 516 / 516 |
| gp01 – gp17, s228 ve BakimB25 / B26, Europe/Istanbul | çıkış 0, 43 / 43 |
| Gider Ödemesi mutantları (21; 8'i yeni), dar test kümesi | 21 / 21 öldü, kırmızının nedeni çıktıda |
| Eski kâhin (8d9bc7587), 25 senaryo | 5 kırmızı: gp07, gp13, gp14, gp15k, gp15v |
| Eski kâhin, yeni / değişen birim testleri (BakimB25 + B26, 19) | 6 kırmızı; biri yalnız yeni yardımcı adı eskide olmadığından (kanıt sayılmaz) |

İlk öz test koşusu (dd414cd87) 512 / 513 idi: gp16'nın belgeleri tarih sırasında değildi. İlk mutant koşusunda üçü yaşadı (B25F6, B25F8, B25F11); üç birim testi eklendi. Son koşular yukarıda.

**Eski kâhinde zaten doğru olanlar:** gp13k, gp13v, gp15 (aynı 3.000'i yanlış yoldan, çifti ödemeye açarak buluyor), gp16, gp16b, gp17. Bunlarda eski kod kırmızısı YOK; dişleri mutantlarla gösterildi (B25F3, B26B → gp16; B26D, B25F4 → gp17; B26C → gp15).
Eskide yeşil kalan yeni birim testleri: `test_borc_sonradan_silinirse_genel_sira`, `test_borc_silinince_baska_odemenin_kapattigi_acilmaz`, `test_iade_borcu_iki_odemede_bir_kez`, `test_s95_kilitli_netlesme_korunur`, `test_s95_paranin_kapattigi_acilmaz` (değişmeyen davranış).

## Fark (taban 8d9bc7587)
- Kalkan 0; yeni 10 senaryo; değişen 5 senaryo; **beklenmeyen 0**.
- rastgele-1, -2, -3, -7: 56 işaretli ödemenin 16'sında A değişti; hepsi T1'de ve hepsi 0'a indi (kapanmış çift artık açılmıyor; `mb-4-tohum-A-fark.txt`). Tohum 1 – 3'te "açık borç + alınan para = alacaklı bakiye" denetimi her ödemede tuttu.

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ
- **gp07 (elle):** `760` ve `770.90` 2.000 → 7.000; `336|D1` ve `320|T2` 5.000 → 0; `ak1`, `ak2` satış 5.000 → boş; `af1` satış 5.000 → satış 5.000 + alış −5.000; `g1/gecikmis` 5.000 → 0.
- **rastgele-1, -2, -3, -7 (yalnız T1 ve ona bağlı toplamlar):** `mz_arsiv`, `mz_yeni`, `gt_canli`, `gt_arsiv`, `bil_canli_K`, `bil_arsiv`, `bil_yeni`, `devir`, `yenile`, `gec_ocak`, `gec_son`. Yol yol liste: `mb-4-fark.txt`.
- **Birim testi:** `test_gider_kilitli_netlesme_korunur` (ikinci hâl) ve `test_gider_devirden_once_yazilan`: gider 2.000 → 7.000, bakiye 5.000 → 0.

## BAŞ MİMAR KARARI GEREKİYOR
S95 = A tahsilatta da işler mi (bağsız tahsilat, önceki günlerin satış ↔ alış ya da Borç Yaz ↔ Alacak Yaz netleşmesini geri alır mı)?
| Okuma | Örnek 8 |
|---|---|
| Evet (kâhinde bugün) | A 5.000, gider 3.000, 45.000 borcumuz |
| Hayır, S95 yalnız ödemede | A 0, gider 8.000, 50.000 borcumuz |

Öneri: evet; girdi örnek 8'i "S95 = A ile" hesaplatıyor. Yanıt hayırsa `_oynat` içindeki `q.olcu` kapatılır; gp15, gp15k, gp15v ve iki birim testi (`test_s95_satis_alis_ve_ayni_gun`, `test_s95_kilitli_netlesme_korunur`) yeniden yazılır. Rastgele tohumlarda iki okuma aynı A'yı verir.

## KULLANICIYA SORULMALI
Yok. S95 metni teyit edilirken metnin kendisi iki okumalı çıkarsa soru kullanıcıya gider (ders 43).

## DOĞRULANMADI
- S95'in kilitli dönemdeki netleşmeyi tahsilatta da açmaması: karar (3)'ten çıkarıldı, girdide yazılı değil. Çift kilitten önce, tahsilat kilitten sonraysa kilitli ve kilitsiz dosyada gider ayrışır (8.000 ↔ 3.000).
- Örnek 10'da ödemeden sonra hangi kalemin açık kaldığı (tahsilat 8.000 + alış 3.000 ya da tahsilat 10.000 + alış 1.000): girdi yalnız gider ve bakiyeyi veriyor; senaryoda denetlenmedi. Kâhin birincisini üretir.

## DENENMEYEN
Tam mutasyon (557 mutant), Europe/Istanbul'da tam öz test, `test:kahin-defter`, `test:surucu-muhasebe`, tohum taraması, cari kâhiniyle karşılaştırma: ana oturumun.

## SONRAKİ SÜRÜME
Üreticinin "devirden önce yazılan Ocak ödemesi" kısıtı artık gereksiz; kaldırılmadı.

## SÜRÜCÜ İÇİN
Yeni işlem türü, rapor adı, bilgi değeri, red kodu yok. Devir eşi: gp13v ↔ gp13 / gp13k; gp15v ↔ gp15k. Adım: 2026 kayıtları → devir K 31.12.2026 → 10.01.2027 işaretli ödeme → Ocak mizanı.

## DERS 59 ve yeni mutantlar
Ders 59 tablosu README "Kâhin bakımı 26 → Senaryolar". Yeni mutantlar ve kırmızı veren senaryo / test:
| Mutant | Kırmızı |
|---|---|
| B26A ölçü kapanmış çifti açar | gp07 ailesi, `test_gider_kilitli_netlesme_korunur` (2.000 ≠ 7.000) |
| B26A2 sonradan işaretleme çifti açar | gp07 (2.000 ≠ 7.000), gp14 |
| B26B iadenin tamamı borç | gp16b (2.000 ≠ 6.000), gp16, gp08 |
| B26C S95 ölçüde tahsilata uygulanmaz | gp15, gp15k, gp15v (8.000 ≠ 3.000) |
| B26D deneme gün sonunu beklemez | gp17 (9.000 ≠ 10.000), `test_ayni_gun_baska_odeme_once` |
| B26E devirde alınan para açık kalem görünümünden | gp15v (8.000 ≠ 3.000) |
| B26F yazılmış ödeme çifti girişte açar | `test_ayni_gun_borcu_once_kapanir` |
| B26G borcu silinen ödeme S95'i işletmez | `test_borc_sonradan_silinirse_genel_sira` |

İki eski mutantın parçası yeni koda uyarlandı (B132g, B25F6); anlamları aynı.

## Okunan dosyalar beyanı
Görev metni, girdi, `kahin-3-girdi.md` §6, kâhinin kendi klasörü, `yuk-yer.sh`, kural kitabında "S95 / S97 / netleşme" araması. `tools/kanit.mjs` içinde `KANIT_DIR` için tek satırlık arama yapıldı (görev metni dosyayı yalnız çalıştırmaya izin veriyordu; kural kayması, programın davranışıyla ilgisi yok). Program kodu, sürücü, öbür kâhin ve iş listeleri okunmadı.
