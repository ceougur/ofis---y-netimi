# SE2 — KC-35 köprüsü (cari koşucu + muhasebe sürücüsü) — rapor taslağı

Taban: `t252-se2-taban` = d207d1d20. Yedek dalı: `claude/ajan-252-se2`. Kâhinin beklentisine ve programın koduna DOKUNULMADI.

SÜREN KOŞU: (1) muhasebe TABAN sürücüsü 71 devir senaryosu × 2 TZ (/dev/shm/se2-ger/eski; başlangıç ~17:35 UTC; çıktı not defteri se2/muh-ger-taban; kanıt ad se2-ger-taban); (2) cari `--yapim-asamasi-yaz` TZ=UTC (başlangıç ~17:40 UTC; konsol se2/cari-yaz-U.konsol; kanıt ad se2-kahin-cari-yapim-yaz-U). BİTTİ: muhasebe YENİ (78 süzgeç, iki TZ; se2/muh-ger-yeni; kanıt se2-surucu-muhasebe-yeni).

## 0. NASIL BOZULUR (koddan ÖNCE yazıldı)

| # | Bozulma | Nasıl yakalanır |
|---|---|---|
| NB-1 | Adım yanlış kayda eşlenir: aynı caride iki POS tahsilatı (`tahsilat_iade` yanlış satışı iade eder) | POS satışı tahsilat adımının KENDİ hareket kimliğinden (`account_entries:<id>`, not = adım id) aranır, cari / tutar ile değil; d76'da p1 / p2 ayrı carilerde, d77'de üç tahsilat — iade sonrası her tahsilatın kalanı kâhinle karşılaştırılır; mutant M3 (POS tahsilatı havale ucuna) ve kimlik karışması kırmızı vermeli |
| NB-2 | Aynı adlı iki cari: adım ad ile eşlenir | koşucu cariyi senaryodaki ANAHTARLA (`ids.cari[a.cari]`) tutar, adla aramaz (değişmedi); c14d aynı ad senaryosu tabanla aynı sayı vermeli |
| NB-3 | Program reddeder ama koşucu başarı sayar (ders 3) | `durum()` HTTP kodundan yazılır (200 → ok, 409 → ret); iade adımında satış bulunamazsa adım "hata" + okuma hatası yazılır, "ok" YAZILMAZ; mutant M2 (aşan iade reddi başarı sayılır) kırmızı vermeli |
| NB-4 | Ret nedeni ileti METNİNDEN okunur, metin değişince kayar (KİLİT TUR 4b-1 Dönem Kilidi iletisini değiştiriyor) | neden YALNIZ yanıtın `code` alanından (`pos-refund-exceeds` → "S-SUR-1", `doubtful-writeoff-balance` → "S-DKM2-2"); kodsuz ret → "kod:yok" (metne bağlanmaz — BAŞ MİMAR KARARI GEREKİYOR'a yazılır); mutant M5 (neden yanlış alandan) kırmızı vermeli |
| NB-5 | 'program özelliği yok' işareti gerçek eşleme hatasını gizler | işaret YALNIZ Gider Ödemesi adımlarına (`odeme {gider: true}`, `odeme_duzenle`, `karsiligini_yaz`, `<ödeme>:k` hedefli ve GÖ ödemesini hedefleyen silme / düzeltme / geri yükleme); işaretli adım programa GÖNDERİLMEZ ve çıktıda senaryo / adım / paket görünür; GÖ paketi etiketi yalnız o senaryoda ilk GÖ adımından SONRAKİ farka ya da Y35-7 etiketine verilir; mutant M4 (işaret GÖ olmayan adıma) kırmızı vermeli |
| NB-6 | Aşan POS iadesi: program kabul eder, kâhin RET | d76 i3 (180 > kalan 179) — program `pos-refund-exceeds` 409 vermeli; vermezse PROGRAM BULGUSU |
| NB-7 | Kilitli dönemde adım | d77 (kilitli tahsilatın > L iadesi — kâhin SUSAR); kilitli tarihli iade programda `period-locked` 409 → "ret" yazılır, başarı sayılmaz |
| NB-8 | İki saat dilimi | her koşu UTC + Europe/Istanbul; gün sınırında POS satış günü / iade günü kayması iki TZ'de aynı sayıyı vermeli |
| NB-9 | Sunucu yeniden başlatma / yedek geri yükleme sonrası kimlik eşlemesi | POS / banka kimliği senaryo başına bir kez kurulur ve `ids` içinde tutulur; yeniden başlatmada (yedek geri yükleme adımları) satış yine hareket kimliğinden aranır (önbellekte satış kimliği TUTULMAZ) |
| NB-10 | GÖ adımı sonraki adımların kimliğini kaydırır | GÖ adımı gönderilmediği için `ids.hareket[<gö>]` YOK; ona dayanan adım (sil / düzelt / geri yükle / `:k`) da GÖ işaretlenir (zincir) — "okuma hatası" ya da yanlış hareketi silme olmaz |
| NB-11 | Muhasebe: yeni olay türü sürücüde atlanır ya da düz ödeme gönderilir | `odeme {gider_odemesi}`, `duzenle`, `karsiligini_yaz` olay türleri ayrı durumla ("uygulanmadi", iş `Gider Ödemesi (GÖ)`; taslakta "bekleyen" yazıyordu — uygulamada `uygulanmadi` seçildi: "bekleyen" devirden sonraki olayların durumudur, karıştırılmasın) yazılır; öz denetim bozması "yeni olay türü atlanır" kırmızı vermeli |
| NB-12 | Muhasebe: `POS_IADE_ASIMI` reddi programın başka bir 409'uyla AYNI sayılır | ikisi de ret olduğunda kâhin kodu `POS_IADE_ASIMI` ise program kodu `pos-refund-exceeds` olmalı; değilse KOD_FARKLI (kırmızı); bozma "eşleme bozulur" kırmızı vermeli |

## 1. EŞLEME TABLOSU (koddan ÖNCE yazıldı)

Kaynaklar: cari kâhini KARARLAR §47 (Y35-1 … Y35-15, SÜRÜCÜ İÇİN), muhasebe kâhini README bakım 15 (İ15-1 … İ15-9, SÜRÜCÜ İÇİN); programın uçları `server/routes/accounts.mjs`, `server/routes/bank-pos.mjs`, `server/lib/bank/pos.mjs`, `server/lib/period.mjs` (OKUNDU, DEĞİŞTİRİLMEDİ).

### 1.1 Cari koşucu (`test/bagimsiz/cari/kos.mjs`)

| Kâhin dili / çıktı | Program ucu / yanıt alanı | Not |
|---|---|---|
| `tahsilat {…, yol: "pos"}` (Y35-10 (a)) | `POST /api/workspace/accounts/:id/entries {kind: "in", method: "card", posId}` — cari kartındaki Tahsilat formu, yol POS | POS terminali senaryoda ilk POS tahsilatında BİR KEZ kurulur: `POST /api/workspace/bank/accounts` (banka hesabı) + `POST /api/workspace/bank/pos` (terminal; muhasebe sürücüsünün `posAc` gövdesi). Tek etkin POS. Kasa'ya girmez (kâhin mizan denetlemez — Y35-10 (a)) |
| `tahsilat_iade {id, tahsilat, tutar, tarih}` (Y35-10 (a)) | POS İşlemleri › İade: satış `GET /api/workspace/bank/pos/sales?row=account_entries:<tahsilatın hareket kimliği>` → `POST /api/workspace/bank/pos/sales/:id/refund {amount, date, note: <adım id>}` (istemci `hof-bank-pos.js` İade penceresiyle aynı gövde) | satış bulunamazsa adım "hata" + okuma hatası (başarı sayılmaz) |
| RET neden "S-SUR-1" (Y35-10 (b), aşan iade) | 409 `code: "pos-refund-exceeds"` (`writeRefund`) → `adim:<id>:neden` = "S-SUR-1" | neden YALNIZ `code` alanından; başka kod → "kod:<kod>"; kabul → "yok" |
| `adim:<id>:neden` — hareket silme / düzeltme, fatura düzenleme, taksit kartı silme (BM-252-YA-1 / -2; d69 b12e, d73 e2e / e3s / e4e / e7s) | 409 `code: "doubtful-writeoff-balance"` → "S-DKM2-2" (bugün yalnız `fatura_iptal` / `iade`'de yazılıyordu; aynı yardımcı bu dört adıma da) | metin değil kod (NB-4) |
| `adim:<id>:neden` — Mahsup Et "S-KSEML-1" (d71 mm, d74 n1m / n3m / n4m1 / n5m1 / n7m) | 409, `code` YOK (yalnız ileti "Mahsup tutarı … aşamaz") | **ÖLÇÜLEMEDİ — BAŞ MİMAR KARARI GEREKİYOR**: program kodu yok; ileti metnine bağlanmak NB-4'e aykırı. Koşucu "kod:yok" yazar; kayıtlar 'eşleme' paketinde KALIR |
| `odeme {…, gider: true, giderTuru?}` (Y35-1 … Y35-4) | program özelliği yok — Gider Ödemesi (GÖ) | programa GÖNDERİLMEZ; `adim:<id>:durum` = "program özelliği yok — Gider Ödemesi (GÖ)"; senaryonun ilk GÖ adımından SONRAKİ her fark 'Gider Ödemesi (GÖ)' paketi |
| `odeme_duzenle {…}` (Y35-5) | program özelliği yok — Gider Ödemesi (GÖ) | aynı |
| `karsiligini_yaz {…}` (Y35-6) ve çıktıları `adim:<id>:yazilan`, `adim:<id>:yazilamayan:<ödeme>` | program özelliği yok — Gider Ödemesi (GÖ) | aynı |
| `hareket_sil` / `hareket_duzenle` / `hareket_geri_yukle` hedefi `<ödeme>:k` ya da GÖ ödemesi (Y35-4) | program özelliği yok — Gider Ödemesi (GÖ) | hedef programda yok (GÖ adımı gönderilmedi) — zincir (NB-10) |
| RET nedenleri "G5", "G9", "G11", "S-PG-1" | program özelliği yok — Gider Ödemesi (GÖ) | yalnız GÖ adımlarında |
| Etiket "Verilen Avans (Karşılığı Girilmedi)" (Y35-7; takvim / Vade Takip `hareket:<ödeme>.label`) | programda yok (etiket bugün "Tahsil Edilecek Borç") | 'Gider Ödemesi (GÖ)' paketi (G8 etiket GÖ'nün parçası); tutar / gün / durum AYNI kalmalı (değişirse fark GÖ DEĞİL) |
| SK-63: `adim:<id>:olusan / tasinanAdet / tasinanTutar / kapsanan / atlanan` (Y35-11, d72 xta) | (karşılaştırılmaz) | kâhin YAZMIYOR → koşucu zaten yalnız kâhinin denetimlerini karşılaştırır; listedeki 3 kayıt KAPANIR |
| Y35-12 S-K3-2 = A (d78) | bugünkü kilit davranışı | A = bugünkü davranış: program = kâhin beklenir; fark olursa ders 6 |
| Y35-13 S-KLDK-2 = A (d71 KIK kartı, d79) | programda yok (kilit 4b-2'de kodlanacak) | paket 'KİLİT TUR 4b-2: S-KLDK-2'; d80 kâhin SUSAR |
| d75 'Kilit paketi' (S-K3-1 sınıfı) | programda yok (kilit 4b-2) | BM-K4B-0: paket adı 'KİLİT TUR 4b-2: S-K3-1' (elle etiket — raporda tek tek) |
| `cari_ac {tur: "diger"}` | program türü `other` VAR; koşucu bugün `tedarikci` dışını `customer` gönderiyor | **DEĞİŞTİRİLMEDİ — BAŞ MİMAR KARARI GEREKİYOR** (bakım 31'den açık; d63 Ödeme Hatırlatma "kime" senaryosunu değiştirir — d01–d75 sayıları aynı kalmalı kuralı; GÖ senaryolarında `diger` cariler yalnız GÖ adımlarının carisi, GÖ'den sonraki her fark zaten GÖ paketi) |

### 1.2 Muhasebe sürücüsü (`test/bagimsiz/muhasebe-surucu/**`)

| Kâhin olayı / rapor / kod | Program ucu | Sınıf |
|---|---|---|
| `pos_iade` | (VAR — değişmedi) `GET /bank/pos/sales?row=…` + `POST /bank/pos/sales/:id/refund` | AYNI beklenir |
| Red `POS_IADE_ASIMI` (İ15-9) | 409 `pos-refund-exceeds` | ikisi de ret + kâhin kodu `POS_IADE_ASIMI` → program kodu `pos-refund-exceeds` olmalı; değilse KOD_FARKLI (kırmızı) — YENİ kod denetimi |
| `odeme {gider_odemesi: true, gider_adi?}` (İ15-1) | program özelliği yok | `uygulanmadi` → U 'Gider Ödemesi (GÖ)' (programa GÖNDERİLMEZ; iki model de uygulamaz — aynı hizada) |
| `duzenle {kaynak: <GÖ ödemesi> | degisiklik.gider_odemesi}`, `sil` / `geri_yukle` kaynağı GÖ ödemesi | program özelliği yok | U 'Gider Ödemesi (GÖ)' |
| `karsiligini_yaz {ad, odemeler, gider_adi?}` → `raporlar[ad]` | program özelliği yok | U 'Gider Ödemesi (GÖ)' |
| Red `GIDER_TURU_YOK`, `GIDER_ODEMESI_MUSTERI`, `GIDER_ODEMESI_EVRAK`, `GIDER_ODEMESI_BAGLI` | program özelliği yok | GÖ olayı uygulanmadığı için red karşılaştırmasına girmez (U) |
| Devir raporu `bilgi: [{kod: "KARSILIGI_GIRILMEMIS_AVANS", …}]` (İ15-2) | ön izlemede karşılığı yok | U 'Gider Ödemesi (GÖ)' |
| `KILIDI_AC_DUZELTME_FISI` anlam değişikliği (İ15-4, S-KLDK-1 = A) | program bugün koşulsuz reddediyor | U 'KİLİT TUR 4b-2: S-KLDK-1' (s157, s148a / s148b) |
| S-KLDK-2 = A kilitten sonra bağlı iade (İ15-6; s158, s162) | programda yok | U 'KİLİT TUR 4b-2: S-KLDK-2' |
| S-K3-1 = A Mahsup Et kilitten sonra (İ15-7; s159) | programda yok | U 'KİLİT TUR 4b-2: S-K3-1' |
| S-K3-2 = A / S19 A (İ15-8; s160) | bugünkü davranış | AYNI beklenir |

## 2. KIRMIZI ÖNCE — TABAN KOŞULARI (t252-se2-taban = d207d1d20; ham çıktılar not defterinde, özet kanıtta)

### 2.1 Cari (`npm run test:kahin-cari` eşdeğeri, TZ=UTC) — kanıt `se2-taban-kahin-cari-U`
- d75'e kadar koştu, d76'da ÇÖKTÜ: `Error: koşucu işlemi bilmiyor: tahsilat_iade` (beklenen neden — POS iadesi eşlemesi yok). Çıkış 1.
- Tutmayanlar: c14a 3, c14e 3, d17 5, d18 5, d22 2, d23 2, d26 1, d33 2 (hepsi takvim etiketi Y35-7: kâhin "Verilen Avans (Karşılığı Girilmedi)" ↔ program "Tahsil Edilecek Borç"; tutar / gün / durum aynı); d63 2 etiket (e1, w3) + Ç5-C 178; d71 10 (KIK kartı S-KLDK-2: taksit1 ödenen 0 ↔ 30000, taksit2/3 "okunamadı" ↔ 0, KIK toplam 30000 ↔ 90000); d72 3 KAPANDI (xta özet — Y35-11 SUS).
- Ret nedeni (taban okuması `kod:…` yok): d69 b12e, d73 e2e/e3s/e4e/e7s → program kodu `doubtful-writeoff-balance` (S-DKM2-2); d71 mm, d74 n1m/n3m/n4m1/n5m1/n7m → program reddi KODSUZ.

### 2.2 Muhasebe sürücüsü (gp01–gp05, s148a, s148b, s152, s157–s162, rastgele-1/2/3/7; iki TZ) — kanıt `se2-taban-surucu-muhasebe`
- 5184 test: 3616 geçti, 1260 başarısız, 308 atlanan; çıkış 1.
- Eski sürücü GÖ olaylarını DÜZ ÖDEME olarak gönderiyordu (gp01 SINIFLANMADI 27 + red farkı 4, gp02 22, gp04 41, gp05 81, rastgele-1/2/3 ~91–93 SINIFLANMADI, rastgele-7 P 3); gp03 `karsiligini_yaz` api_yok 3; s158 SINIFLANMADI 2; s159 SINIFLANMADI 1 + red farkı 1; s162 ÖLÇÜLEMEDİ 2; s148a / s148b / s152 / s157 / s160 / s161 AYNI.

## 3. CARİ — SONUÇ (kod deca61c33 + yapım listesi 824bb2d52)

- `npm run test:kahin-cari` TZ=UTC: GEÇTİ, 29777/29777, yapım aşaması 640 (+0 okuma hatası) — kanıt `se2-kahin-cari-U`.
- `npm run test:kahin-cari` TZ=Europe/Istanbul: GEÇTİ, 29777/29777, yapım aşaması 640 (+0 okuma hatası) — kanıt `se2-kahin-cari-I`.
- 'koşucu işlemi bilmiyor': iki TZ'de 0 (tabanda d76'da çöküyordu). d76 59/59 tuttu (POS kurulumu 200/200/200; aşan iade `i3` ret, neden S-SUR-1).
- GÖ işareti: 34 adım (gp01 7, gp02 21, gp03 6); `go_denetim.py` (ozet.json ↔ senaryo dosyası) GÖ OLMAYAN 0, iki TZ.

### 3.1 Yapım aşaması listesi — taban (t252-se2-taban) ↔ yeni
- Eski 385 kayıt (Ç5-C 353, eşleme 11, K1–K5 birleşik tur 6, Cari kâhini 35 3, Kilit paketi 12) → yeni 640 kayıt (Gider Ödemesi (GÖ) 245, Ç5-C 353, KİLİT TUR 4b-2: S-KLDK-2 17, KİLİT TUR 4b-2: S-K3-1 12, eşleme 6, K1–K5 birleşik tur 5, Cari kâhini 36 2; AYRIŞTIRILMADI 0).
- Yeni 264: GÖ 245 (Y35-7 etiketi 25 — c14a 3, c14e 3, d17 5, d18 5, d22 2, d23 2, d26 1, d33 2, d63 2; gp01 32, gp02 106, gp03 82), d71 KIK taksit ödenen 6, d77 2, d79 11.
- Kapanan 9: d69 b12e neden + d73 e2e/e3s/e4e/e7s neden (eşleme — ret nedeni artık `code` alanından: S-DKM2-2), d71 k2 KIK ödenen (K1–K5), d72 xta atlanan / kapsanan / olusan (Cari kâhini 35 — Y35-11 susma).
- Değeri değişen 9: d71 mm + d74 n1m/n3m/n4m1/n5m1/n7m neden "okunamadı" → "kod:yok" (program Mahsup Et reddi KODSUZ — eşleme kalır, bkz. BAŞ MİMAR KARARI); d71 k1/k2/k3 KIK toplam kâhin 60000 → 90000 (Y35-13 S-KLDK-2 = A; program 30000 aynı).
- Ham döküm: kanıt `se2-yapim-fark.txt`.

### 3.2 Elle paket etiketleri (33; beklenen / program / kural DEĞİŞMEDİ — yalnız `paket` + `not`)
| Kayıtlar | Üreticinin verdiği | Elle | Gerekçe |
|---|---|---|---|
| d64 k1:cari:SA:gecikmis, k1:cari:SD:gecikmis | Ç5-B tur 2 | Ç5-C | taban listesindeki ana oturum etiketi geri kondu (değer aynı; üretici kural metnindeki S92/S93 yüzünden Ç5-B tur 2 veriyor) |
| d71 k1/k3 KIK taksit1/2/3 ödenen (6) | AYRIŞTIRILMADI | KİLİT TUR 4b-2: S-KLDK-2 | KC-35 Y35-13 S-KLDK-2 = A kâhinde, program henüz küçültüyor |
| d75 MHA / MHF3 açık · gösterilen · liste gösterilen, k1 + k2 (12) | (eski elle: Kilit paketi) | KİLİT TUR 4b-2: S-K3-1 | S-K3-1 = A yanıtlandı (Y35-12; muhasebe s159 aynı) — kod 4b-2'de; eski not korunarak eklendi |
| d77 k1:projeksiyon:cari, k1:takvim:cariKalemSayisi | AYRIŞTIRILMADI | Cari kâhini 36 (YENİ paket adı) | kâhin sızıntısı — Y35-10 (c) C4 iadesini susturuyor ama genel sayaçları yazıyor; program S-KD3-1 = a ile ayrı kalem gösteriyor |
| d79 bütün 11 kayıt | AYRIŞTIRILMADI (10) + Ç5-B tur 2 (1) | KİLİT TUR 4b-2: S-KLDK-2 | d79 kararın kâhin örneği |
| d71 k1/k2/k3 KIK toplam | K1–K5 birleşik tur (elle korundu; değer değişti notu üretici ekledi) | DOKUNULMADI | ana oturum yeniden ayrıştırmalı: fark artık K1–K5 (30000↔60000) + S-KLDK-2 (60000→90000) karışımı |
- Döküm: kanıt `se2-yapim-elle.txt`. NOT: üretici elle etiketi yalnız kendi sonucu AYRIŞTIRILMADI iken korur — d64 / d79 gecikmiş kayıtları bir sonraki `--yapim-asamasi-yaz`'da yine Ç5-B tur 2 olur (araç sınırı; SONRAKİ SÜRÜME).

## 4. MUHASEBE SÜRÜCÜSÜ — GERİLEME (sürücü bakımı 7 sayıları)
- `gerileme.py` ham program.json karşılaştırması devir senaryolarında KULLANILAMIYOR: AYNI taban sürücüsünün iki koşusu da 6/6 FARKLI (devir planında `newYear.cariler` sırası kayıt kimliğine bağlı) — kanıt `se2-gerileme-taban-taban.txt`; eski ↔ yeni ham sonuç 142/142 FARKLI aynı nedenle (`se2-gerileme-ham.txt`).
- Yerine NORMALİZE karşılaştırma (`ger_fark.py`: senaryo × TZ özet sayıları, red sonuçları, adım farkları, uygulanamayan olaylar, satır kümesi — satır değerleri kâhin adlarıyla): 71 devir senaryosu × 2 TZ = 142 koşu, AYNI 128, FARKLI 14 — farkların HEPSİ beklenen: gp04, gp05, rastgele-1/2/3/7 (GÖ olayları artık `uygulanmadi`, GÖ'süz kâhin geçişi) ve s152 (+2 U satırı: devir raporundaki `bilgi` KARSILIGI_GIRILMEMIS_AVANS — İ15-2, GÖ planının görünümü). Öbür 64 devir senaryosunda (sürücü bakımı 7'nin hepsi) sayı değişmedi — kanıt `se2-gerileme-normalize.txt`.
