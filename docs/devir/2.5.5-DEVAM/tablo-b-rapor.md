# tablo-b — RAPOR: Büyük Defter + Yevmiye'de hesap süzgeci
ANA YANIT HAZIR: 29810f193 (son kod + test); kanıt commit'i eaeb043a5. SIRA 1–6 bitti. Süren koşu yok.

## Sonuç
İki gövde yazıldı, kabul hücreleri B1–B11 ve B13–B21 yeşil (22 / 22, TZ=UTC ve Europe/Istanbul). B12'nin JSON, PDF ve Excel'i sunucudan okundu; ekran denenmedi.
Dar liste 270 / 272: iki kırmızı raporlar-224'ün katalog testleri; aynı iki test dokunulmamış iskelette de aynı nedenle kırmızı (tablo-m'nin işi).

## Değişen davranış (önce = iskelet)
- Raporlar › Büyük Defter: boş rapor → Devreden satırı, hareketler, Bakiye / Yön, "Dönem Toplamı" ve "Dönem Sonu Bakiyesi". Ör. 120, Bu Yıl: 4.800 B, 15.600 / 2.400, 18.000 B.
- Aynı raporda Cari süzgeci geldi. Cari hesabı olmayan hesapta 400, olmayan caride 404, planda olmayan hesapta 400 (cümleler iş emrindeki gibi). Hesap seçilmezse 100 açılır; cari seçilip hesap 100'de kalırsa da 400 döner.
- Satır kaynakları (rowLinks): fatura, taksit, cari, çek, stok, banka, kasa; yetki ya da kaynak yoksa düğme yok.
- Yevmiye Defteri: hesap süzgeci çalışır (391 → 4 madde, 13 satır). Süzgeçsiz çıktı 4dc6c5185 ile bayt bayt aynı (JSON, PDF, Excel × 3 dönem).

## Dosyalar
server/lib/account-ledger.mjs · server/routes/reports-defter.mjs · test/buyuk-defter-255.test.mjs · test/yevmiye-hesap-suzgeci-255.test.mjs · test/fixtures/buyuk-defter-255.mjs (ortak şirket verisi)

## Madde tablosu
| Madde | Test | Durum |
|---|---|---|
| B1, B5, B6, B8, B15, B16, B19 | buyuk-defter-255, 1. bölüm | yeşil |
| B2, B3, B4 (kilitsiz, iki kilit, bekleyen 2.4.9 koşusu; her hesap Mizan'la) | aynı bölüm | yeşil |
| B7, B9, B13, B14, B17, B18, B20 | 2. bölüm | yeşil; B13'ün Excel satır sayısı ve B14'ün düğmeleri ekranda / dosyada sayılmadı |
| B21 | 3. bölüm (programın kendi devriyle) | sayılar yeşil; arşiv notu ekranda okunmadı |
| B10, B11 | yevmiye-hesap-suzgeci-255 + bayt karşılaştırması | yeşil |
| B12 | tablo-b-b12-cikti.txt | JSON = PDF = Excel; Excel'de tutarlar sayı. Ekran denenmedi, kalıcı test yok |

## Eski kodda kırmızı
t255-iskelet kopyasında 1 / 21 geçti; Büyük Defter'de neden "satır yok" (B8'de hata dönmemesi), Yevmiye'de süzgecin yok sayılması (18 madde ≠ 4). Geçen tek test B11 (değişmez). Sonradan eklenen 22. test
(plan: kimliği, bayat satır) iskelette koşulmadı; dişi M4 ve M7'dir.

## DERS 59 ve mutantlar (10 / 10 yakalandı; mutantsız 22 / 22)
| Beklenen | Yanlış yol → sayı | Mutant · düşen |
|---|---|---|
| B1 son 18.000 | devreden 0 → 13.200 | — |
| B2 devreden 19.200 | yalnız donmuş toplam → 0 / 4.800 / 18.000 | M3 · B2, B3, B4 |
| B3 devreden 4.800 | tarih < başlangıç yok → 18.000 | M2 · B3 ve 6 test |
| B4 770 devreden 5.000 | book({ from }) → 0 | M1 · B2, B3, B4 |
| B6 770.90 = 3.000 | ana hesap gibi → 5.000 | M5 · B6, B3, Yevmiye alt hesap |
| B17 bitiş süzgeci | 500 fazla | M6 · B5, B15, B17 |
| 127 + cari 450 | plan: kimliği yok → satır yok | M4 |
| 127 devreden 450 | bayat donmuş satır → 1.449 | M7 |
| B14 yetkisiz rolde düğme yok | yetki bakılmaz | M8 |
| B10 13 satır, dengeli | yalnız hesabın satırları → 4 | M9 |
| B13 250 satırın toplamı | ilk 200 satırdan | M10 · B13, B17 |

## KOMŞU LİSTESİ (ana oturum / CI)
İş emri §7 listesi + `git grep -lE 'yevmiye"|buyuk-defter|report-center"|hesap-mizani|glAccount' -- test`; başlıcaları: banka-210-gg-cari, banka-210-raporlar, banka-210-rapor-is-parcacigi, banka-210-hiz-esdegerlik,
banka-220-tahsile-ver-dogrulama / -tur2, cari-vade-245, devir-d4a6-kayit-tahsilati, raporlar-209, raporlar-210-banka, raporlar-230-banka, rapor-220, defter-243-ux24-toplam, kullanici-yetki-210, yetki-243-muhasebe-finans,
devir-p345e-matris-253, donmus-defter-esdegerlik-250.mjs, mutabakat/motor.mjs, guvenilirlik/m30-fark.mjs, e2e/senaryo-raporlar.mjs, e2e/senaryo-c7b-kabul-250.mjs.

## tablo-m'ye
raporlar-224'ün katalog listesine buyuk-defter ve glAccount seçenekleri girmeli. Süzgeç taraması Büyük Defter'i cariyle açarken hesap da vermeli (ör. 120); yalnız cari verilirse tasarım gereği 400.

## Hız (yapay 100.000 satır, tek ölçüm, makine yüklüyken; ders 52'ye göre geçerli ölçüm değil)
Sonucun iş parçacığından aktarımı olay döngüsünü en çok 131 ms, satırların biçimlenmesi 161 ms tuttu: iş emrinin 50 ms hedefinin üstünde. Aktarım iskelet sözleşmesinin (satır dizisi) bedeli. Hız İlkesi gereği
düzeltilmedi; kabul ölçümü ana oturumda. Biçimleme istenirse parçalara bölünebilir.

## Başlıklar
- KULLANICIYA SORULMALI: yok. BAŞ MİMAR KARARI GEREKİYOR: yok. İŞ EMRİ EKSİK: yok.
- ALAN DIŞI: test/fixtures/buyuk-defter-255.mjs (iki testin ortak verisi).
- SONRAKİ SÜRÜME: yok.
- EKRAN GÖRÜNTÜSÜ: yok (iş emri §12: ekran tablo-m birleşince ana oturumda).
- DENENMEYEN: ekran, B12'nin kalıcı testi, 100 bin gerçek satır, POS komisyonu / çek tahsile verme / taksit kapatma satırlarının bağı, Windows, tam npm test, e2e, kâhin.

## Commit'ler (yedek dalı claude/ajan-255-tablo-b)
ff51bdd78 testler · b2db2000c çekirdek · 0dba4175a rapor · 71f2537ac rowLinks · 5801bbb4e Yevmiye · 50df1b66e, 29810f193 test ekleri · eaeb043a5 kanıt · bu rapor
