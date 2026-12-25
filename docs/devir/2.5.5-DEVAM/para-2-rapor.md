# para-2 — ikinci yıl devri: rapor
ANA YANIT HAZIR: aab36339f (17:34 UTC). SIRA 1–8 bitti; H34 ve H35 yeniden üretildi, KODLANMADI (aşağıda).

## Sonuç
- İki yıl devredilmiş dosya, H1–H33 ve H36'da hiç devredilmemiş ikiziyle aynı; ilk devri v2.5.4'ün gerçek koduyla yapılmış dosyada da (H17, H18, H25, H27, H28, H33).
- Kabul testi: yeni kodda 43 / 43 (UTC ve Europe/Istanbul); eski kodda (59d5c7281) 34 kırmızı / 9 yeşil, nedenler okundu.
- **Kırmızı kalan 5 eski beklenti** (`test/devir-p5-ikinci-devir-253.test.mjs`: V1, V4, V2, Yenile, Geri Al): S-255-21 = A'nın kendisi (590 birikmez, 570 / 580'e iner). İş emri "başka beklenti değişecekse DUR" dediği için DEĞİŞTİRİLMEDİ; hazır öneri `docs/devir/2.5.5-DEVAM/para-2-p5-beklenti.patch` (uygulanmış kopyada 12 / 12).

## Değişen davranışlar (önce → sonra)
| Ekran | 2.5.4 ve birlesim-6 | Şimdi | Eksik · tam · FAZLA · taksitli · iadeli · davalık | Hangi günlük işi bozar / yanıltır? |
|---|---|---|---|---|
| Yıl Sonu Devri (ikinci yıl), faturaya bağlı bekleyen POS | devir durur: "Devir Denetimi Tutmadı … Fatura kapama bağı ve mahsup fişleri" | devir biter; fatura 500, POS 300 → açık 200, POS bankaya 300 geçer | 300 → 200 · 500 → 0 · 700 → −200 · taksitli 200 · iadeli 100 · davalık 200; hepsi ikizle aynı | Hiçbirini: bağ arşiv başvurusuna döner (öteki arşiv bağları gibi) |
| Yıl Sonu Devri, bankada tahsildeki çek | "Devir kopyaları hazırlanırken beklenmeyen bir sorun çıktı" | devir biter, çek Bankada Tahsilde, tahsilde banka 500 | çek faturadan eksik 300 · tam 0 · fazla −200 · davalık 300 = ikiz | Hiçbirini |
| Yıl Sonu Devri, bankadan geri alınmış çek | Ön Denetim'de iki neden (101.01, 101.02) | temiz; portföy 500 | aynı | Hiçbirini |
| Satıştan / Alıştan İade | 2027'de iadesi alınan 2026 faturasına 2028'de yeniden iade kabul (3 Adetlik faturada 4. Adet; bakiye −300) | "en çok 0 Adet iade edilebilir (faturada 3, önce iade edilen 3)"; aramada 1 | kısmi iade 1 · tam iade: listede yok | 2027 arşivi açılamazsa 2026 faturasına iade 503 ile durur (önce sessizce kabul): kullanıcı arşivi geri yükler |
| Açık Faturalar (ekran, PDF, Excel aynı satır) | "Borç Yaz", tutar = kalan (800'lük fatura 300 / 300) | FIS2026…, 800 / 300; açık iade "Borç (Satıştan İade)" satırı kalır | eksik 300 · tam ve FAZLA: satır yok (ikizde de) · iadeli 500 · davalık 800 | Hiçbirini; aranan fatura artık numarasıyla bulunur |
| Bilanço, Mizan, Devir Raporu (ikinci yıl) | 2028'de tek satır "Önceki Yıl Kârı — Dağıtılmamış (2027) 180.000" | 570.2026 100.000 + 590 (2027) 80.000; Devir Raporu'nda "Önceki Yıl 2026 — Önceki Yıl Sonucu Fişi (2026) — 570 Geçmiş Yıllar Kârları 100.000,00 TL" | zarar 580.2026, kârla netleşmez · 0 sonuçta fiş yok | Kâr dağıtımı mali müşavirde kalır; toplam özkaynak değişmez |
| Bilanço, 2.5.4 ile devredilmiş ve 2025'ten 590'ı olan dosya | "(2026) 15.000" | "(2025) 10.000" ve "(2026) 5.000"; 2026 arşivi yoksa "(2026 ve Öncesi) 15.000" | — | Hiçbirini |
2.5.4 sütunu koşuldu (v2.5.4'ün kodu, aynı test ve süzgeç adımları). POS ya da bankadaki çek olan 2.5.4 şirketinde ikinci devir durduğu için o hücrelerin 2028 sayısı yoktur.
**DEVİR NEDEN DURDU:** hiçbir durma cümlesi değişmedi; iki yanlış durma (POS bağı, bankadaki çek) ortadan kalktı.

## Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 3.1–3.3 POS | `posTraceBondsOf` ikinci sorgu (devir kalemine bağ); belge no ve gün `kalemBelgesi`'nden; kesme aynen | H1–H4 | bitti |
| 3.4 iade | `returnedInLaterArchives`, `closedArchives` (dosyası bulunamayan yıl dahil); 503 o yılla | H5–H10 | bitti |
| 3.5 ad | `itemNotes`; kalem eski açıklamasını taşır; önceki devrin iade kalemi net satıra katılmaz | H11, H13, H36 | bitti |
| 3.6 tutar | `KALEM_ID` en içteki yıl | H12 | bitti |
| 3.7 kart | payın `source_id`'si yeni satıra; kart payı sınırına katılmaz (`onceki`) | H18 | bitti |
| 3.8 kâr | `aktarim-<Y>` fişi, `priorResultsOf`, denetim, rapor satırı, "ve Öncesi" | H19–H28 | bitti |
| 3.9 çek | budama ve `chequesAt`: 'bank' → 'portfolio' | H29–H33 | bitti |
| ilkYil | K30, K30b, K30c, K30f'de kaldırıldı | iki-kart-devir-254 yeşil | bitti |
| H34, H35 | yeniden üretildi | — | DURDU |

## BAŞ MİMAR KARARI GEREKİYOR
1. **H34 — iade payı ikinci yıl "Tahsil Edilen"de.** Fatura 600, 3 taksit; 10.03.2027 iade 100. 2027: Ödenen 0, İade ile Kapanan 100, 1. taksitin kendi kalanı 100. 2028: Ödenen 100, İade ile Kapanan 0, kendi kalanı 200 (ikiz 100); bakiye, Kalan 500 ve Gecikmiş aynı. Neden iki yerde, ikisi de DOSYA ALANI dışında: (a) `obligation-queue.mjs:43` `closureTypeOf` kilitli yılın faturasına iadeyi 'tahsilat' sayar, `history.mjs` `writeHistory` (:655 civarı) bunu öyle saklar; (b) taksitin kendi kalanı `routes/plans.mjs` `withHeld` / `ownCardHeld` ile yalnız açık dosyadaki iadelerden okunur, 2027'nin iadesi arşivdedir. İKİNCİ YILA ÖZGÜ DEĞİL: 2026'da kilit konduktan sonra yazılan iade İLK devirde de aynı farkı verir (L1, L2 denendi) → düzeltmek ilk yılın çıktısını değiştirir (§4 yasağı) ve `para-3`'ün aynı anda yazdığı dosyaya girer. Öneri: `para-3` birleştikten sonra tek turda (a) + (b).
2. **H35 — Mevcut Borç kartında taksitlere bölünmemiş kalan.** Borç 900, kart 900 (3 × 300), bir taksit silinir, karttan 350: ikiz Kalan 550, devirli 250; bakiye 550 ve Gecikmiş aynı. Neden: `routes/plans.mjs:427` `shownTotals` devrin açılış ödemesinin taksitleri aşan kısmını (300) bölünmemiş kalanın tahsilatı sayar (`unplannedPaid`); o 300 cari borcunda durur. Faturalı ve elle açılmış kartlarda fark YOK. İLK devirde de var. Öneri: 1 ile aynı turda, `para-3`'ün Kalan işiyle.
3. **UYGULANDI, onay ister — Mahsup Fişi'yle 590'dan alınmış kâr.** İş emri susuyor; var olan V3 testi (mali müşavirin 590 → 570 virmanı) aktarımı ikinci kez yapan kodda 570'i 10.000, 590'ı 3.800 borç yapıyordu. Kullanıcının Mahsup Fişi'nin 590 borcu (591 alacağı) geçmiş yılın payından düşülür, yalnız kalan aktarılır; V3'ün eski sayıları aynen. Bugün bu fişin ekranı yoktur (yalnız defterin iç yolu).
4. **p5 beklentileri:** yukarıdaki yama uygulansın mı? (öneri: evet; dayanak S-255-21 = A).

## Eski kodda kırmızı nedenleri
H1–H3: devir "Devir Denetimi Tutmadı / Fatura kapama bağı ve mahsup fişleri 2 kayıt" · H5, H7, H11, H12, H31: Açık Faturalar'da "Borç Yaz" · H8: 1 yerine 3 · H10: 503 yerine 200, iade yazıldı · H13, H36: iade satırı yok · H18: Gecikmiş 150 yerine 0 · H19, H22, H23, H25: 590 −180.000 / −230.000 / −185.000 tek satır · H20: 591 30.000 · H21: 570.2026 yok · H27, H28: "(2026) 15.000" · H29: "beklenmeyen bir sorun" · H30: Ön Denetim'de iki neden. H5, H7, H31 iş emrinde bekçi: sayıları eskide de doğru, yalnız belge adı yüzünden kırmızı. Yeşil bekçiler: H4, H9, H14, H15, H16, H26, H32.

## DERS 59 (test · beklenen · ayırt ettiği yanlış yollar)
H1 200 · 500 (bağ kesilir, para düşmez), −100 (iki kez) | H2 300 · bağı yitiren | H3 200 · kısmi aktarım | H5 0 ve H7 0 · iptal ya da kesimsiz sayım | H8 1 · 3 | H9 1 · boş liste | H10 503 · 200 | H12 800 / 300 · 300 / 300; bütün bağları silen 800 / 800 | H18 150 · 0 | H19 100.000 / 80.000 · 180.000 tek satır | H20 −30.000 / 80.000 · 50.000 | H21 dönem 80.000 · −20.000 | H22 80.000 (2027) · 180.000 | H23 85.000 · 80.000 ya da 185.000; Mahsup Fişi'yle 60.000 · 100.000 | H24 90.000 ve tek fiş | H27 10.000 / 5.000 · 15.000 | H30 portföy 500 · durma.

## Mutantlar (11 / 11 yakalandı; beklenen hücrede)
M1 devir kalemi bağı okunmaz → H1 · M2 iptal iade sayılır → H7 · M3 oturumdaki yıl arşivden de sayılır → H9 · M4 bulunamayan arşiv boş → H10 (200) · M5 yıl en dıştan → H12 (300) · M6 aktarım kendi yılına → H21 (−20.000) · M7 eski pay tek yıl → H27 · M8 kart düşer → H18 (0) · M9 `chequesAt` eski → H30 · M10 budama eski → H29 · M11 aktarılan pay beklenenden düşülmez → H19 (devir durur). Mahsup Fişi kuralı (5b) mutantlardan sonra eklendi; V3 ve H23 birim hücresi tutar.

## Koşular (TZ=UTC, aab36339f; `docs/kanit/2026-12-24/para-2-*`)
| Koşu | Sonuç |
|---|---|
| yeni-utc, yeni-istanbul (kabul testi) | GEÇTİ 43 / 43, 43 / 43 |
| eski-kod (59d5c7281) | BAŞARISIZ 9 / 43 (beklenen kırmızı) |
| dar-liste (iki-kart, POS, iade, p345e, para-1'in dosyaları, devir-d3, mali tablo, fiş defteri, büyük defter, c6h) | GEÇTİ 616 / 616 |
| mali-ve-kart | GEÇTİ 214 / 214 |
| cek-ve-tarayicilar (13 çek devir dosyası + lisans, platform, yazım, ci-kapı, kanıt aracı) | GEÇTİ 168 / 168 |
| p5-beklenti (depodaki hâliyle) | BAŞARISIZ 7 / 12 — 5 beklenti S-255-21 = A; öneri yamasıyla 12 / 12 |
| kahin-defter | BAŞARISIZ 177 / 187; tabanda (59d5c7281) da AYNI 10 satır (Eylül–Kasım KDV 190 / 360 / 391) → bu paketten değil, nedeni araştırılmadı |

## KOMŞU LİSTESİ (ana oturum / CI)
Çağıranlar: `server/lib/devir/renew.mjs`, `server/routes/{accounts,overview,report-center,invoices}.mjs`. Koşulmayan komşu testler: `git grep -lE "31.12.2027|2027-12-31" -- test`'ten d1-ocak-tahsilati-devir-254, d1-supheli-fatura-devir-254, degersiz-kdv-payi-devir-255, devir-d4a* ve devir-d5* aileleri, devir-p2b / p2c / p2d-kdv, devir-whatsapp-durma-254, donmus-defter-250, eksi-kasa-devir-254, goc69-255, iptal-ters-kayit-devir-255, kural-farki-yil-250, tyk-kapanis-dis-250; bütün mutabakat ve güvenilirlik testleri (ders 60); e2e `senaryo-d5t2-*`. Kâhin: ikinci yıl devri senaryolarının 590 beklentisi (s134, s135, s156) S-255-21'den önce yazılmış olabilir; model dosyaları OKUNMADI.

## ALAN DIŞI
`server/lib/financial-statements.mjs` `rowIn` / `place`: yalnız "(2026 ve Öncesi)" satır adı. `plan.mjs` `closingVouchers` (3.8'in kendisi).
## SONRAKİ SÜRÜME
- Ön İzleme'de ikinci kez devreden fatura "Açık Fatura" değil öbür açık kalemlerde sayılır (tutar doğru; koddan okundu, denenmedi).
- `iki-kart-devir-254`:577 `belgeAdi: true` artık gereksiz (yeşil; dokunulmadı).
- Devirden sonra karşılıksız çıkan çekin borcu faturanın değil çekin kalemidir (H32: 300 + 500; ikizde 800). İlk yılda da böyle; bakiye ve Gecikmiş aynı.
## DENENMEYEN / DOĞRULANMADI
Hız: 100 bin satırlık iki yıl devredilmiş dosyada iade araması ölçülmedi (ana oturum) · tam `npm test`, e2e, gerçek veri, Windows · ekran görüntüsü ve PDF / Excel gözle bakılmadı (ekran kodu değişmedi) · 2026 arşivi ulaşılmazken İKİNCİ DEVRİN kendisi (payın tamamı 570.2026'ya iner) · "Sadece Bakiyeyi Aktar" seçeneğiyle iki yıl.
## Commit'ler
67c0e382f test · 3085d9f5f … 729880820 (2–6; ara hâlleri tek başına çalışmaz: parça parça alınırken satır kaydı) · 45e69bb00 satırları yerine koyar, buradan sonrası çalışır · dc2b40a6d (7) · aab36339f (5b). Yedek dalı `claude/ajan-255-para-2`.
