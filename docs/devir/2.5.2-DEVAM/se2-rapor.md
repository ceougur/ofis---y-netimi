# SE2 — KC-35 köprüsü (cari koşucu + muhasebe sürücüsü) — rapor taslağı

Taban: `t252-se2-taban` = d207d1d20. Yedek dalı: `claude/ajan-252-se2`. Kâhinin beklentisine ve programın koduna DOKUNULMADI.

SÜREN KOŞU: YOK (bütün koşular bitti; muhasebe kâhini mutasyon.py 30 dk sınırında yarıda kaldı — §7, §14).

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

## 5. MUHASEBE SÜRÜCÜSÜ — SONUÇ (kod a529ffd2d + da2653580 + 9d0170ddf; koşu commit 824bb2d)

- `kos.mjs` 78 süzgeç (gp01–05, s152, s157–s162, rastgele-1/2/3/7 + 64 devir senaryosu) × 2 TZ, `--paralel 2` — kanıt `se2-surucu-muhasebe-son`: 15140 test, 14696 geçti, 120 başarısız, 324 atlanan, çıkış 1.
- 120 başarısızın HEPSİ tabanda da olan, bu işin dışındaki eski sınıflar: rastgele-7 P 3 × 2 TZ, s138a / s149a / s149b K (devir ekstre — K = kâhin önde), s137d R. Normalize gerileme (§4) bu senaryolarda AYNI.
- Yeni senaryolarda (gp01–05, s152, s157–s162, rastgele-1/2/3/7; iki TZ) **SINIFLANMADI 0, adım sınıfsız 0** (kabul G) — tablo Ek B.
- s157 tabanda da AYNI çıkıyordu; eşleme tablosu (§1.2) 'U KİLİT TUR 4b-2: S-KLDK-1' bekliyordu → programın bugünkü davranışı bu senaryoda kâhinle uyuşuyor (fark yok; etiket gerekmedi). s162 ÖLÇÜLEMEDİ 2 tabanda da vardı (değişmedi).
- `devir_oz_denetim.py` — kanıt `se2-devir-oz-denetim`: 26/26 GEÇTİ; yeni iki bozma KIRMIZI: `poskod` (s161, aşan POS iadesinin kodu 'period-locked' okunursa RED KOD_FARKLI) ve `olayatla_go` (gp01, GÖ olayı atlanırsa api_yok). gp04 / gp05'te işaret / vade bozmaları da SINIFLANMADI verdi (elle deneme, not defteri `se2/boz-go`).

## 6. DİŞ — MUTANTLAR

### 6.1 Cari koşucu (ayrı kopya `/dev/shm/se2-mut/w`, commit 824bb2d; TZ=UTC; `kos.mjs --mutasyonsuz`)
| # | Mutant | Sonuç | Yakalayan |
|---|---|---|---|
| M1 | `tahsilat_iade` hiçbir şey göndermez, başarı sayar | KIRMIZI — 17 başarısız (29762/29779) | d76 i3 ok ↔ ret, C1 bakiye 61763 ↔ 62763 … |
| M2 | aşan iade reddi (`pos-refund-exceeds`) başarı sayılır | KIRMIZI — 2 başarısız | d76 i3 durum / neden |
| M3 | POS tahsilatı havale ucuna (POS kurulmaz) | KIRMIZI — 26 başarısız | d76 / d77 i1 / i2 hata (satış bulunamadı) + bakiyeler |
| M4 | GÖ işareti GÖ olmayan adıma (`tahsilat_iade`) | KIRMIZI — 20 başarısız; ayrıca `go_denetim.py` GÖ OLMAYAN 6 (çıkış 1) | listede olmayan GÖ farkları |
| M5 | ret nedeni `code` yerine `error` alanından | KIRMIZI — 23 başarısız | b12e / b14i1 / e2e … `kod:<metin>` |
- Kanıt `se2-mutant-cari-1` … `-5` (+ `*-konsol-son.txt`), `se2-go-denetim.txt`. Kopya her mutanttan sonra geri kondu (`cmp` aynı).

### 6.2 Muhasebe sürücüsü
- `devir_oz_denetim.py` bozmaları 26/26 KIRMIZI (yukarıda); yeni `poskod`, `olayatla_go`.
- Taban sürücüsü (GÖ eşlemesi YOK) aynı senaryolarda 1260 başarısız (§2.2) — yeni eşlemenin kaldırılması kırmızı verir (kırmızı önce).

## 7. KOMŞULAR (ci.yml kâhin adımları yerelde)
| Komşu | UTC | Europe/Istanbul | Kanıt |
|---|---|---|---|
| `npm run test:kahin-cari` | GEÇTİ 29777/29777 | GEÇTİ 29777/29777 | `se2-kahin-cari-U` / `-I` |
| cari `oz-test.py` | GEÇTİ 17717/17717 | GEÇTİ 17717/17717 | `se2-cari-oz-test-<TZ>` |
| muhasebe kâhini `test_model.py` | GEÇTİ 310/310 | GEÇTİ 310/310 | `se2-kahin-muhasebe-model-<TZ>` |
| `npm run test:kahin-defter` | GEÇTİ 187/187 | GEÇTİ 187/187 | `se2-kahin-defter-<TZ>` |
| muhasebe kâhini `mutasyon.py` | BELİRSİZ — 30 dk arka plan sınırında kesildi (M55'e kadar 40 ÖLDÜ, 0 YAŞADI) | aynı | `se2-kahin-muhasebe-mutasyon-<TZ>-yarim.txt` |
- `mutasyon.py` yeniden koşulmadı: kâhinin dosyalarına dokunulmadı (kabul E boş) → sonucu bu işle değişemez; DENENMEYEN'de.

## 8. KABUL
| Kabul | Sonuç |
|---|---|
| A — tabanda 'koşucu işlemi bilmiyor', sonra 0 | tabanda d76 çöküş (`se2-taban-kahin-cari-U`); yeni iki TZ 0 |
| B — kâhin-cari iki TZ yeşil; AYRIŞTIRILMADI 0; GÖ işareti yalnız GÖ | GEÇTİ 29777/29777 × 2; yapım 640 kayıt, AYRIŞTIRILMADI 0; GÖ 34 adım, GÖ OLMAYAN 0 (iki TZ) |
| C — mutantlar yakalanır | 5/5 cari KIRMIZI; muhasebe bozmaları 26/26 KIRMIZI |
| D — `git diff t252-se2-taban -- server client` | BOŞ |
| E — cari (kos.mjs / YAPIM-ASAMASI.json dışı) ve `test/bagimsiz/muhasebe` diff | ikisi de BOŞ |
| F — iki öz test + kahin-defter iki TZ | GEÇTİ: cari oz-test 17717/17717 × 2, muhasebe test_model 310/310 × 2, kahin-defter 187/187 × 2 |
| G — muhasebe yeni senaryolarda SINIFLANMADI 0; devirde gerileme yok | SINIFLANMADI 0 / adım sınıfsız 0; normalize gerileme 128 AYNI + 14 beklenen fark (yalnız GÖ ve s152 bilgi satırı) |

## 9. KULLANICIYA SORULMALI
- YOK (para / defter ayrışması bulunmadı; GÖ farkları program özelliği olmadığından, kilit farkları yanıtlanmış S-KLDK-2 / S-K3-1 kararlarından).

## 10. BAŞ MİMAR KARARI GEREKİYOR
1. **Mahsup Et reddi KODSUZ** (d71 mm; d74 n1m / n3m / n4m1 / n5m1 / n7m): program 409'u yalnız iletiyle veriyor; koşucu ileti metnine bağlanmadı (NB-4) → "kod:yok"; 6 kayıt 'eşleme' paketinde kalır. Seçenek: (a) programa ret kodu eklemek (Mahsup Et turu — kod değişikliği) ya da (b) eşleme kaydı olarak kalsın. Öneri (a): ileti metni kilit tur 4b-1'de değişiyor, kodsuz ret her ileti değişiminde kayar.
2. **`cari_ac {tur: "diger"}`** koşucu "customer" gönderiyor (program `other` var): değiştirmek d63 Ödeme Hatırlatma "kime" sayılarını oynatır (bakım 31'den açık). Değiştirilmedi.
3. **d71 KIK toplam (k1 / k2 / k3)** elle 'K1–K5 birleşik tur' etiketli kaldı; fark artık K1–K5 (30000 ↔ 60000) + S-KLDK-2 (60000 → 90000) karışımı — ana oturum ayrıştırmalı (iki pakete bölünemiyor: tek kayıt).

## 11. PROGRAM BULGUSU
- YOK. d76 aşan iade programda `pos-refund-exceeds` 409 ile reddediliyor (NB-6 tuttu); kilitli dönem reddi `period-locked` (NB-7).

## 12. SONRAKİ SÜRÜME (2.5.1'E 20.11 kuralı — program davranışını değiştirmez)
- Yapım üreticisi elle etiketi yalnız kendi sonucu AYRIŞTIRILMADI iken korur: d64 / d79 gecikmiş kayıtları sonraki `--yapim-asamasi-yaz`'da yeniden 'Ç5-B tur 2' olur (araç sınırı; ana oturum fark dökümünde görür).
- Muhasebe `gerileme.py` devir senaryolarında kullanılamıyor (cari sırası kayıt kimliğine bağlı; aynı kodun iki koşusu FARKLI) — normalize karşılaştırma araca alınmalı (bu işte not defterindeki `ger_fark.py` kullanıldı; araç bakımı bu işin kapsamı dışında tutuldu).

## 13. DOĞRULANMADI
- s157 'KİLİT TUR 4b-2: S-KLDK-1' farkı beklenirken AYNI çıktı — kâhinin s157'de bugünkü davranışla örtüşen bir yol seçmiş olması mümkün; kâhin kodu OKUNMADI (kural), nedeni doğrulanmadı.
- gp04 `karsiligini_yaz` devirden SONRA olduğu için 'bekleyen D4' (D4-YENI-YIL-KAYIT) sınıfına düştü, GÖ değil — iki iş birlikte; ayrıştırma GÖ turunda.

## 14. DENENMEYEN
- `test:kahin-tutar`, `test:kahin-ebelge`, `test:kahin-maliyet`, mobil kâhin koşulmadı (bu işin dosyalarına dokunmuyor).
- Muhasebe kâhininin `mutasyon.py`'si iki TZ'de 30 dk arka plan sınırında yarıda kaldı (BELİRSİZ; tamamlanan 40 mutantın hepsi ÖLDÜ); kâhin dosyaları değişmediği için yeniden koşulmadı.
- Tam `npm test` (görev metni gereği YOK), e2e, Windows (CI'de).
- Muhasebe sürücüsünün devir dışı eski senaryoları (s01–s120 devirsiz) yeniden koşulmadı — değişen kod yalnız devir karşılaştırması, GÖ olay işaretleme, POS iade satırı ve red kodu eşlemesi; GÖ / POS iade olayı yalnız yeni senaryolarda ve rastgele-1/2/3/7'de.

## 15. CI LİSTESİNE EKLENECEK
- Muhasebe sürücüsü (`node test/bagimsiz/muhasebe-surucu/kos.mjs` + `devir_oz_denetim.py`) CI'de YOK — eklenecek (iki TZ).
- `go_denetim.py` (GÖ işaretinin yalnız GÖ adımlarında olduğu) koşucunun içine ya da CI'ye.

## 16. KILAVUZ ÖNERİSİ
- YOK (program davranışı değişmedi).

## Ek A — Sınıflama tablosu (CARİ; yapım aşaması listesi, 640 kayıt)
| Paket | Kayıt | Senaryolar |
|---|---|---|
| Gider Ödemesi (GÖ) | 245 | gp01 32, gp02 106, gp03 82; Y35-7 etiketi 25 (c14a 3, c14e 3, d17 5, d18 5, d22 2, d23 2, d26 1, d33 2, d63 2) |
| Ç5-C | 353 | (değişmedi; d64 SA / SD gecikmiş elle geri) |
| KİLİT TUR 4b-2: S-KLDK-2 | 17 | d71 6, d79 11 |
| KİLİT TUR 4b-2: S-K3-1 | 12 | d75 |
| eşleme | 6 | d71 mm, d74 n1m / n3m / n4m1 / n5m1 / n7m (Mahsup Et kodsuz) |
| K1–K5 birleşik tur | 5 | d71 KIK toplam k1 / k2 / k3 + KIK ödenen k1 / k3 (elle etiket korundu; tabanda 6 idi — k2 ödenen kapandı) |
| Cari kâhini 36 | 2 | d77 projeksiyon / takvim sayaçları (kâhin sızıntısı) |
| AYRIŞTIRILMADI | 0 | |

## Ek B — Sınıflama tablosu (MUHASEBE; yeni senaryolar, iki TZ; son sütun satır + olay U'larının işleri)
| Senaryo | TZ | AYNI | U | P | K | R | ÖLÇÜLEMEDİ | SINIFLANMADI | adım sınıfsız | U'nun işleri |
|---|---|---|---|---|---|---|---|---|---|---|
| gp01-b15-gider-odemesi-temel | UTC | 17 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 7; GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok) 1 |
| gp02-b15-gider-odemesi-duzelt-sil-kilit | UTC | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 10 |
| gp03-b15-karsiligini-yaz | UTC | 18 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 3; GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok) 1 |
| gp04-b15-devir-bilgi | UTC | 42 | 26 | 0 | 0 | 0 | 0 | 0 | 0 | D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 1; Gider Ödemesi (GÖ) 27 |
| gp05-b15-gider-odemesi-komsular | UTC | 116 | 43 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 44; GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok) 1 |
| rastgele-1 | UTC | 352 | 50 | 0 | 0 | 0 | 34 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 46; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 57 |
| rastgele-2 | UTC | 329 | 65 | 0 | 0 | 0 | 34 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 50; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 74 |
| rastgele-3 | UTC | 371 | 41 | 0 | 0 | 0 | 34 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 44; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 54 |
| rastgele-7 | UTC | 310 | 56 | 3 | 0 | 0 | 50 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 47; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 66; Ç5-C 1 |
| s152-kd3-bm6-odeme-kalemi-devir | UTC | 94 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 1; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 1; Gider Ödemesi (GÖ) 2 |
| s157-b15-kldk1-kilidi-ac-duzelttigi-gun | UTC | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  |
| s158-b15-kldk2-kilitten-sonra-bagli-iade | UTC | 12 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | KİLİT TUR 4b-2: S-KLDK-2 2 |
| s159-b15-sk31-mahsup-kilitten-sonra | UTC | 16 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | KİLİT TUR 4b-2: S-K3-1 2 |
| s160-b15-sk32-geri-alinmamis-kilit | UTC | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  |
| s161-b15-pos-iade-asimi | UTC | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  |
| s162-b15-kldk2-kilit-sonra-kalkar | UTC | 13 | 0 | 0 | 0 | 0 | 2 | 0 | 0 |  |
| gp01-b15-gider-odemesi-temel | Europe-Istanbul | 17 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 7; GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok) 1 |
| gp02-b15-gider-odemesi-duzelt-sil-kilit | Europe-Istanbul | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 10 |
| gp03-b15-karsiligini-yaz | Europe-Istanbul | 18 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 3; GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok) 1 |
| gp04-b15-devir-bilgi | Europe-Istanbul | 42 | 26 | 0 | 0 | 0 | 0 | 0 | 0 | D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 1; Gider Ödemesi (GÖ) 27 |
| gp05-b15-gider-odemesi-komsular | Europe-Istanbul | 116 | 43 | 0 | 0 | 0 | 0 | 0 | 0 | Gider Ödemesi (GÖ) 44; GÖRÜNÜM-YOK (açık kalemler: programda okunacak uç yok) 1 |
| rastgele-1 | Europe-Istanbul | 352 | 50 | 0 | 0 | 0 | 34 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 46; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 57 |
| rastgele-2 | Europe-Istanbul | 329 | 65 | 0 | 0 | 0 | 34 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 50; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 74 |
| rastgele-3 | Europe-Istanbul | 371 | 41 | 0 | 0 | 0 | 34 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 44; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 54 |
| rastgele-7 | Europe-Istanbul | 310 | 56 | 3 | 0 | 0 | 50 | 0 | 0 | 2.5.1-Ç7b-B1 (F-06 finansman 780) 4; D4-ARSIV (arşiv dosyası raporu) 3; D4-DEVRI-YENILE (N-14 / M9) 1; D4-YENI-YIL-BILANCO (KD1 / S-1 gösterimi) 1; D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 47; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 4; Gider Ödemesi (GÖ) 66; Ç5-C 1 |
| s152-kd3-bm6-odeme-kalemi-devir | Europe-Istanbul | 94 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | D4-YENI-YIL-KAYIT (yeni yıl dosyasına kayıt) 1; D4-YENI-YIL-RAPOR (yeni yıl dosyası) 1; Gider Ödemesi (GÖ) 2 |
| s157-b15-kldk1-kilidi-ac-duzelttigi-gun | Europe-Istanbul | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  |
| s158-b15-kldk2-kilitten-sonra-bagli-iade | Europe-Istanbul | 12 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | KİLİT TUR 4b-2: S-KLDK-2 2 |
| s159-b15-sk31-mahsup-kilitten-sonra | Europe-Istanbul | 16 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | KİLİT TUR 4b-2: S-K3-1 2 |
| s160-b15-sk32-geri-alinmamis-kilit | Europe-Istanbul | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  |
| s161-b15-pos-iade-asimi | Europe-Istanbul | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |  |
| s162-b15-kldk2-kilit-sonra-kalkar | Europe-Istanbul | 13 | 0 | 0 | 0 | 0 | 2 | 0 | 0 |  |

## Ek C — Paketlere düşenler
- **KİLİT TUR 4b-2'YE**: cari d71 KIK taksit ödenen 6 + d79 11 (S-KLDK-2), d75 12 (S-K3-1); muhasebe s158 2 satır (U-KLDK2/s158/gecikmis, /kart — S-KLDK-2), s159 fatura + red mahsup 7 (U-K31 — S-K3-1). s157 (S-KLDK-1) fark vermedi.
- **GÖ'YE**: cari 245 kayıt (34 adım işaretli; gp01 7, gp02 21, gp03 6); muhasebe gp01–05, rastgele-1/2/3/7, s152 olay ve satırları (Ek B), devir raporu `bilgi` KARSILIGI_GIRILMEMIS_AVANS. GÖ turu bitince: koşucudaki `goMu` işareti ve sürücüdeki GÖ'süz kâhin geçişi KALDIRILMALI (yoksa GÖ'nün kendi farkları gizlenir).
- **Ç5-C'YE**: cari 353 (değişmedi; d64 SA / SD gecikmiş elle geri Ç5-C), muhasebe rastgele-7 1.

## Ek D — Kâhin bakımına girdi
- d77 (Y35-10 (c)): kâhin C4 iadesini SUSTURURKEN genel sayaçları (`k1:projeksiyon:cari`, `k1:takvim:cariKalemSayisi`) yazıyor; program S-KD3-1 = a ile ayrı kalem gösteriyor → kâhin bu iki sayacı da susturmalı ya da S-KD3-1 = a'ya göre saymalı (paket 'Cari kâhini 36').

## Ek E — Yapım aşaması fark dökümü
- §3.1 + kanıt `se2-yapim-fark.txt` (yeni 264, kapanan 9, değeri değişen 9), elle etiketler §3.2 + `se2-yapim-elle.txt`.
