# `tablo` — KABUL BETİKLERİ VE İŞ EMRİNİN İLK BAĞIMSIZ OKUMASI (23.12.2026; program 4dc6c5185)
| Betik | Hücre | Bugün (`--bugun` çıkış 0) | Taklitte (`kopya/`, ürün kodu değil) |
|---|---|---|---|
| kabul-gelir.mjs | 43 | 6 DEĞİŞMEZ yeşil, 37 kırmızı (rapor yok) | 43 / 43 |
| kabul-bilanco.mjs | 33 | 2 yeşil, 31 kırmızı | 33 / 33 |
| kabul-buyuk-defter.mjs | 38 | 3 yeşil, 35 kırmızı (Yevmiye'de: süzgeç yok sayılıyor) | 38 / 38 |
| kabul-ekran.mjs | 38 | 2 yeşil, 36 kırmızı | 35 / 38 (E06-E08: taklitte PDF / Excel girintisi ve dipnotu yok) |
Ortak: `kabul-ortak.mjs` (senaryo ve elle dökümü). Koşu: `[KOK=<ağaç>] bash kos.sh tablo <betik> [--bugun]`. Taklit yalnız betikleri denemek içindir: `proto-uygula.py`, `proto-ekran-uygula.py`, çıktılar `proto-*.out`.
Yanlış kod denemesi (kopyada): arşivi bulamayan sütun → gelir 7, bilanço 3 kırmızı; cariyi adla süzen + aynı günü kimlikle sıralayan → B15, B21, B22 kırmızı.

## ÇELİŞKİ (iş emri ↔ program ya da eski karar)
1. `tablo-b` B18 (ve M'de fatura silme): Silinenler'den dönen KESİLMİŞ fatura 'Etkisiz, "İptal Edildi"' olarak döner (server/routes/trash.mjs:217) → bakiye ilk hâline GELMEZ. Cümle: "Fatura silinince satır yok, geri yüklenince de yok (etkisiz döner); ilk hâline dönüş cari Borç Yaz ile denenir."
   Ayrıca S-255-3 gelince KDV'si mahsup edilmiş ayın faturası silinemez: "Deneme faturası mahsupsuz ayda olur."
2. `tablo-b` B17: ileri tarihli Borç Yaz'ı program 400 `date-future` ile reddeder (D03'te koşuldu). Cümle: "Kayıt sunucu saati 15.01.2027'deyken yazılır, sonra 2026 aralığı okunur."
3. `tablo-m` 3.1 `choices.glAccount` "banka seçenekleri olmayan kullanıcıda da döner" ve adlarda "102.01 Örnek Bank · Ana Hesap" var ↔ eski karar 2.4.3 C14 (report-center.mjs:3413): banka hesabı seçenekleri yalnız Banka Raporları yetkisine. Finans Raporları izni verilmiş Personel banka adlarını görür.
   Cümle: "`bank.reports` yoksa banka ve POS alt hesapları seçicide ve alt başlıkta yalnız kodla (102.01) yazılır."
## EKSİK
4. Mali tabloda alt satırın kodu ana hesapsa (600: 8.700; 770: 2.000) düğme ana hesabın Büyük Defter'ini açar ve orada BAŞKA sayı görünür (9.900; 4.500). Cümle: "Kodu ana hesap olan alt satırda düğme yok; düğme üst satırdadır."
5. Defter Türü penceresi: hiçbir seçenek seçilmeden Kaydet'e basılırsa ne olacağı yazılmamış; `HOF.formModal`'ın `select`i boş seçenek verilmezse İLKİNİ seçili getirir. Cümle: "Başta boş 'Seçin' seçeneği vardır; seçmeden Kaydet 'Defter türünü seçin.' der, istek gitmez."
6. M20, M21'in kural kancası ve M26'nın test kancası (`__testLedgerRule`) iş parçacığına geçmez (financial-statements-worker.mjs'te adı yok, 0 eşleşme) → rapor ucundan görünmez. Cümle: "Bu üç hücre `compute` yerine yerinde yoldan (`inline`) ya da veri tabanındaki fişle denenir."
7. Arşiv cümlesinde `<neden>` nokta ile biten iki cümledir → "…geri yükleyebilir.). Cari Dönem etkilenmez." Cümle: "Nedenin sondaki noktası atılır."
8. 120'deki çek alışı satırının maddesi `account:`tır → Kayda Git çeki değil CARİYİ açar (B14 yalnız çek tahsilini dener). Tabloya uygun; hücrem (B06) böyle bekler. Cümle: "Çek alış / veriş satırı cariyi, tahsil / ciro satırı evrakı açar."
## BELİRSİZ
9. Mali tablo `footers`ında adın hangi sütuna yazılacağı ("Hesap" mı "Kalem" mi) yazılmamış. Cümle: "Ad Kalem sütununda, Hesap boş." (Betik ikisini de kabul eder.)
10. "Alıcılar — 3 Cari Alacak Bakiyeli": hesabın tam adı "Alıcılar (Müşteri Carileri)"; tek caride "1 Cari" yazılıp yazılmayacağı da açık değil. Cümle: "Hesap planındaki tam ad kullanılır; cari sayısı 1 iken de yazılır." (Betik iki adı da kabul eder.)
11. Defter Türü Seçilmedi / İşletme'de Önceki Dönem her zaman "Önceki Dönem de kesin değil: Bilgi Amaçlı." yazar. Cümle: "Önceki Dönem satırında Bilgi Amaçlı sayılmaz."
12. "340" satırının kendi düğmesi mi, altındaki "120" kaynak satırınınki mi? Cümle: "Düğme kaynak satırdadır; 340 satırında yok." (Betik yalnız kaynak satırı dener.)

## AYRIŞMA
- Beklenen sayılar iş emrine bakılmadan kendi senaryomdan hesaplandı; bugünkü hesap ucu, Mizan, Yevmiye (25 madde, 61 satır, 79.730) ve KDV Özeti ilk koşuda tuttu. Kendi hatalarım: mizan satır sayısı (17 değil 19: 191 ve 391 sıfır bakiyeyle listede), çek alışının bağı (8).
- İş emrinin M1, M3-M6, M17, B1, B2, B5 (120, 190, 191, 391, 600, 770), B10, B15, B16 sayılarını elle yeniden hesapladım: hepsi tutuyor.
- Mahsup fişi 190'ı iki satır yazar (yeni devreden + kullanılan; general-ledger.mjs `vatOffsetLines`), kural kitabı V-01 tek net satır der. Bakiye aynı; B5'in 5.400 / 4.000'i ve B10'un 13 satırı programın yazımına göredir. Defter değişmez → sonuç yalnız gösterim.

## KULLANICIYA SORULMALI
Yok. (3. madde eski kararla çözülür; ana oturum aksini isterse sorulur.)

## DENENMEYEN
- M20, M21 (kural farkı nedenleri), "Onay Bekleyen Açılış Kaydı" (M19'un yarısı; API ile üretilemiyor), M23 (kapanışta canlı iş parçacığı, 10 kullanıcı), B4 (bitmemiş eski kurallı dondurma koşusu), M25 / B11 (öbür raporların PDF / Excel'i önce ↔ sonra bayt bayt), hız (§11).
- B14'ün "`bank.view`'i olmayan rol" parçası; ikinci yıl devri; 002'nin devri (M13); Windows. K31 (Aktif ≠ Pasif) veri tabanına elle yazılmış tek yanlı fişle: EK denetimdir.
- Ekran betiği gerçek ürün ekranı görmedi; yalnız taklitte koştu → seçici uyuşmazlığı çıkarsa önce ekran görüntüsüne (`tmp/ekran/`) bakılmalı.
