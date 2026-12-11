# D4b TUR 1 — rapor (2.5.2, devir yeri; kopyada üret → doğrula, TAKAS YOK)

Görev metni `docs/devir/2.5.2-DEVAM/d4b1-istem.txt`; tasarım notu `d4b1-tasarim.md` (Nasıl bozulur? §6). Taban `t252-d4b1-taban` (cff5ded6, D4a tur 1 ucu — doğrulandı).
Kanıtlar `docs/kanit/2026-12-02/d4b1-*`. Bu turda canlı şirket dosyası HİÇBİR yolda değişmedi (her testte testin kendi sha256'sı + ucun özeti).

## 0. Değişen gözlenebilir davranışlar (önce → sonra)
1. YENİ yönetici ucu `POST /api/admin/devir/uygula-dene` + `GET /api/admin/devir/uygula-dene/:id` (system.manage; ekran YOK — D5). Önce: devri uygulayan uç yoktu. Sonra: ONAYLI ön
   izlemeyle (`previewId`; aynı şirket / K / Cari Bakiye Tipi, bitmiş, DURDURUR maddesi yok) başlatılan KURU KOŞU: şirket açılır (bekleyen göç) → bakım kipi → kalıcı devir yedeği
   (`devir-oncesi-<yıl>`, Yönetim › Yedekler › Devir Yedekleri'nde görünür) → boş alan denetimi → iş parçacığında `<şirket klasörü>/devir-calisma/<çalışma kimliği>/arsiv.sqlite` ve
   `yeni-yil.sqlite` → iki dosyada değişmezler → kip kapanır. Başarıda iki çalışma dosyası takas için KALIR (TUR 2); durmada silinir.
2. Program açılırken `devir-calisma/` altında kalan yarım çalışma klasörleri (çalışma kimliği biçimindeki: `devir-<yıl>-<8 hane>`) silinir; başka klasöre dokunulmaz.
3. Devir BAŞLAMAZ (409, DEVİR NEDEN DURDU; yedek alınmaz, kip açılmaz): ön izleme yok / başka seçeneğin; ön izlemeden sonra kayıt girildi ("Ön İzlemeden Sonra Kayıt Girildi");
   ön denetim durdurdu ("Ön Denetim Devri Durdurdu" + ön denetimin kendi iletileri, ör. "Açılış Olabilir").
4. Örnek (testin senaryosu, K = 31.12.2026, işlem günü 05.01.2027): yeni yıl dosyasında Kasa açılışı 54.200,00 TL (01.01.2027; elle: 50.000 + 400 − 600 + 400 + 4.000); uzmanın
   carisinde açılış 6.000,00 TL (Borç Toplamı 4.000 + Alacak Toplamı 4.000 + açık kalem 6.000, vadesi 05.12.2026); Sadece Bakiyeyi Aktar'da yalnız açık kalem 6.000; stok "Devir Ürünü
   Bir" 7 Adet / 840,00 TL (DOĞRULANMADI-1); taksit kartı 400,00 TL tek açılış + kalan 800,00 TL; K'de açık altı evrak tek "Devir" olayıyla (Ocak'ta tahsil edilen çek: Devir → Tahsil);
   arşivde 31.12.2026'dan sonra satır / madde yok, kilit ve donmuş defter kapsamı 31.12.2026, oturumlar boş, örnek kimliği yeni, günlük kipi DELETE.
5. Arşiv kopyasında WhatsApp iş satırının telefon / içerik / PDF adı boşalır, PDF tablosu ve gönderim kaydının telefonu / metni boşalır (B-1); satırlar (iz) kalır.
6. Arşiv kopyası K'DEKİ hâli taşır: K'den sonra tahsil / ciro edilen evrak arşivde K'deki durumunda (son ≤K olayından), K'den sonra kapatılan taksit kartı açık, K'den sonra kapanan
   tahsile verme "Bankada Tahsilde", K'den sonra ters kaydedilen ≤K banka işlemi etkin, K'den sonra kapanan şüpheli kayıt açık, K'den sonra bankaya geçen POS kalemi bekleyen.

## 1. Değişen dosyalar
| Dosya | Ne |
|---|---|
| `server/lib/devir/apply.mjs` (YENİ) | tablo kuralı `APPLY_RULES` + `tableRuleProblems`, boş alan, kopya, arşiv (`pruneArchive`, `scrubArchive`, `prepareArchive`), yeni yıl (`pruneNewYear`, `writeOpenings`, `floorRowsOf`), değişmezler (`measureInvariants`, `pendingRuleAccount`), çalışma klasörü (`workDirOf`, `removeWorkDir`, `cleanStaleWork`) |
| `server/lib/devir/devir-worker.mjs` (YENİ) | iş parçacığı `runApplyDry` (kopya → plan → arşiv → yeni yıl → değişmezler), `servicesFor`, YALNIZ TEST kancaları |
| `server/routes/devir.mjs` | uygula-dene uçları, `runApplyWorker`, `__devirUygulamaTest` (YALNIZ TEST), açılışta yarım klasör temizliği |
| `server/lib/devir/iletiler.mjs` | `devirUygulamaIletisi` + `DEVIR_UYGULAMA_KODLARI` (9 neden) |
| `server/lib/ledger-vouchers.mjs` | yalnız `pruneVouchersThrough` (dar; tetikleyici kaldırma deseni, izler kalır) |
| `server/lib/ledger-snapshots.mjs` | yalnız `pruneThrough` (dar; kapsam K, satırsız tek koşu, kilit izi açılışlardan SONRA) |
| `test/devir-d4b1-uygula.test.mjs`, `-durma.test.mjs`, `-sinif.test.mjs`, `test/fixtures/devir-d4b1-ortak.mjs` (YENİ) | 33 test |
| `test/devir-d4b1-hiz-olcum.mjs` (YENİ, CI dışı) | hız ölçümü |
| `test/mi2-grup-ozeti-251.test.mjs` | İLK İŞ: bellek içi fikstüre `devir_run` (yalnız fikstür) |
| `test/banka-210-post-statik.test.mjs`, `test/bank-post-izinli.json` | BİLEREK DEĞİŞTİ (kendi değişikliğimin komşusu — §3) |

## 2. İLK İŞ — D4a tur 1'den kalan komşu kırmızısı
`test/mi2-grup-ozeti-251.test.mjs` '(d) dönem sınırı': fikstürün `account_entries` ve `plan_entries` tablolarına göç 56'nın tanımıyla `devir_run TEXT NOT NULL DEFAULT ''` eklendi;
amaç ve sayılar aynı. Eski hâlinde 13/14 ('no such column: e.devir_run'), yeni hâlinde 14/14 UTC ve Europe/Istanbul (`d4b1-ilkis-mi2-*`). Benim komşu koşum D4a'nın 380 dosyalık
listesini kapsadı (§3): D4a tur 1'in değişikliğinden kaynaklanan BAŞKA kırmızı YOK.

## 3. TARAMA (komşular — ders 10) ve komşu koşusu
Liste = D4a tur 1 komşu listesi (`d4a1-komsu-liste.txt`, 380) ∪ `git grep -l -E "routes/devir|devir/iletiler|ledger-vouchers|ledger-snapshots|devir-worker|devir/apply|admin/devir" -- 'test/*.test.mjs'`
(45; 6'sı D4a listesinde yok) = 383 dosya (`d4b1-komsu-liste.txt`), dört parça, UTC:
| Parça | Dosya | Sonuç | Süre | Not |
|---|---|---|---|---|
| p1 | 96 | 997 / 999 (2 başarısız) | ~14 dk | ikisi de `banka-210-post-statik` (K6 statik): yeni dosyanın ham yazımları izinli listede değildi; 'devir' olayını `cheques.mjs` dışından yazan yer → BİLEREK DEĞİŞTİ (izinli listeye 5 girdi `ayri-baglanti`; testte devir uygulayıcısının yalnız düz dize 'devir' yazabildiği denetimi). Düzeltilmiş hâli iki TZ 6/6 (`d4b1-komsu-statik-yeni-*`) |
| p2 | 96 | 852 / 852 | 12 dk | |
| p3 | 96 | 1023 / 1023 | ~10 dk | |
| p4 | 95 | 1048 / 1049 (1 başarısız) | 9,5 dk | `whatsapp-b3-pdf-249` T8: arşiv hazırlığı eski `wa_jobs.pdf_blob` sütununu anıyordu → ÜRÜN KODU düzeltildi (sütuna dokunulmaz; PDF zaten `wa_job_pdfs`'te silinir). Düzeltilmiş hâli iki TZ 9/9 (`d4b1-komsu-wab3-yeni-*`) |
| Toplam | 383 | 3920 / 3923 → üçü düzeltildi | ~46 dk | parçalar tam; yarım parça yok |
Not: p1–p4 bu iki düzeltmeden ÖNCEKİ commit'lerde koşuldu; düzeltmelerden sonra yalnız iki kırmızı dosya yeniden koşuldu (tam komşu yeniden koşusu YOK — ana oturum tam `npm test`'te görür).

## 4. Yeni testler — eski kod kırmızısı ve yeşil (iki TZ)
| Test dosyası | Eski kodda (t252-d4b1-taban, ayrı kopya) | Kırmızının nedeni (okundu) | Yeni kodda UTC / İstanbul |
|---|---|---|---|
| `devir-d4b1-uygula` (7) | 0 geçti (4 iptal — `before` düştü) | "kuru koşu: 404 Endpoint bulunamadı" (uç yok) | 7/7 · 7/7 |
| `devir-d4b1-durma` (19) | 0 / 19 | test kancası yok ("Cannot set properties of undefined (setting 'kes' / 'diskDolu' / 'bosBayt' / 'boz')" — `__devirUygulamaTest` dışa verilmemiş), "uygulayıcı yok (eski kod)" | 19/19 · 19/19 |
| `devir-d4b1-sinif` (7 → 10) | 0 / 7 | "uygulayıcı yok (eski kod)", "dar işlev yok (eski kod)", "uygulayıcının iletileri yok (eski kod)" | 7/7 · 7/7 |
Kanıt: `d4b1-yeni-UTC` / `-Europe-Istanbul` 33/33 (f1c0a40), düzeltmeden sonra `d4b1-yeni2-*` 34/34 ve son `d4b1-son-*` 64/64 (yeni testler 36 + komşular; iki TZ), `d4b1-eski-*` 0/32 (+ `d4b1-eski-sinif-*` 0/7; sınıf dosyasının sonradan eklenen üç testi de eski kodda "uygulayıcı yok"). Eski kodda "uç yok" kırmızısı
tek başına dişi kanıtlamaz (ders 7 / D3 §3.12) — diş mutasyonla (§6).

## 5. Kabul koşullarının sayıları
### 5.1 Değişmez tablosu (senaryo; Borç ve Alacakları Aktar, kilitsiz — `uygula` testi)
| Değişmez | Arşiv | Yeni yıl | Tek borç sırasına / defter rotasına bağlı mı |
|---|---|---|---|
| Kesim gününden sonra satır yok (B tabloları) | TAMAM | — | hayır (kabul) |
| Kesim gününden sonra Ana Defter maddesi yok | TAMAM | — | hayır (kabul) |
| Kesim günü ve öncesi satır yok (B tabloları) | — | TAMAM | hayır (kabul) |
| Kesim günü ve öncesi Ana Defter maddesi yok | — | BOZUK: 7 madde (≤K açık evrakın `free-in / free-out` maddeleri, 01.10.2026) | EVET (§4.4 madde 2 ≤K bastırma, defter rotası) — bekleyen |
| Kapanıştan sonra 6 / 7 sınıfı 0 | TAMAM | — | hayır |
| 590 / 591 = planın dönem sonucu | TAMAM | — | hayır |
| Hesap bakiyeleri (1–5, alt hesap, cari) = planın kapanış bakiyeleri | TAMAM | — | hayır |
| Kilit = kapsam = K (arşiv); kilit, kapsam, devir tabanı (yeni yıl) | TAMAM | TAMAM | hayır |
| Şemadaki her tablonun devir kuralı | TAMAM | TAMAM | hayır |
| Tablo sayıları (arşiv ≤K + yeni yıl >K = devir öncesi; dokunulmazlar aynı) | TAMAM | TAMAM | hayır |
| Stok ürün ürün (arşiv K miktarı = açılış miktarı; değer = plan) | TAMAM | TAMAM | hayır |
| Devirli = devirsiz (tek borç sırasına bağlı OLMAYAN hesaplar: 100, 102, 108, 153, 300, 309, 5xx (519 hariç)…) | — | TAMAM | hayır (kabul) |
| Devirli = devirsiz (cari, evrak 101 / 103 / 121 / 321, 127–129, 519, KDV, 6 / 7) | — | BOZUK: 7 anahtar — 101.01 +5.000 (≤K evrak maddesi + devir olayı), 120 (Evrak Müşterisi) +800 (kart → net pay), 519 +11.500, 600.90 −1.200, 602.90 −9.100, 649.90 −7.500, 770.90 +500 | EVET — bekleyen |
| Mutabakat Testi | TAMAM (bütün maddeler) | BOZUK: `gl:101`, `ledger:rule-diff` (7 madde — ≤K evrak maddeleri kapsam içinde), `cheque:collections` | EVET (aynı kök: ≤K evrak maddesi) — bekleyen |
Kilit K'de ve K'den sonra (02.01.2027), Sadece Bakiyeyi Aktar: kabul değişmezlerinin hepsi TAMAM (testler). Kilit K'de / sonrasında: arşivde kilit önce 30.12.2026'ya çekildi, kapanış K'de
yazıldı; yeni yılda kilit = canlı kilit, kapsam = kilit ((K, kilit] yeni yılın verisiyle yeniden dondu).

### 5.2 Tablo sınıflaması (senaryo; satır sayıları — canlı / arşiv / yeni yıl)
Kural tablosu tam: şemadaki 84 tablo + koşullu 2 (backup_meta, edoc_usage_defter) = 86; iki liste (plan `DEVIR_TABLE_CLASSES`, uygulayıcı `APPLY_RULES`) aynı küme (test). Sınıflar
tasarım notu §2'de. Senaryoda değişen satırlar (sonuçtaki `budama`): arşivde `cash_entries` −1, `account_entries` −3, `stock_moves` −1, `fin_events` −4, `cheque_events` −1 (Ocak tahsili),
`cheques.durum` 1 geri kuruldu, `sessions` boşaldı; yeni yılda ≤K budama + yazım: cari 8 satır, kasa 1, stok 1, kart 1, evrak 6 olay, N-13 fişi 1, ayar 1. Tam sayılar her koşunun
sonucunda (`sonuc.tablolar.canli` + `arsiv.budama` + `yeniYil.budama` / `yazilan`); "tablo-sayilari" değişmezi hepsini karşılaştırır.

### 5.3 Kesme noktası tablosu (`durma` testi; her satırda testin kendi sha256'sı + ucun özeti)
| Nokta | Canlı sha256 aynı | Çalışma klasörü temizlendi | Kip kapandı | Neden |
|---|---|---|---|---|
| kip, yedek, alan (ana iş parçacığı) | evet | evet | evet | Devir Yarıda Kesildi |
| kopya, plan, arsiv, yeni-yil, degismez (iş parçacığı ölür) | evet | evet | evet | Devir Yarıda Kesildi |
| boş alan 0 bayt | evet | evet (klasör açılmadı) | evet | Diskte Yer Yok ("en az … MB boş yer gerekiyor, 0,00 MB var") |
| disk dolu: kopya, arşiv, yeni yıl budaması (SQLITE_FULL zorlaması) | evet | evet | evet | Diskte Yer Yok |
| değişmez tutmadı (yeni yıl kasa / arşiv kasa satırı kopyada bozuldu) | evet | evet | evet | Devir Denetimi Tutmadı (+ bozuk denetimlerin adları) |
| süreç ölümü (yarım klasör kaldı) | — | açılışta silindi | — | (günlük) |

## 6. Mutasyon (UTC; `d4b1-mutant-UTC/`, `d4b1-mutant2-UTC/`) — 19 / 19 YAKALANDI (ikisi ilk koşuda YAŞADI → test eklendi)
| Mutant | İlk kırmızı |
|---|---|
| M1 yeni yıl budama sınırı `<=` → `<` | uygula: iş durdu (değişmez) |
| M2 arşiv budama sınırı `>` → `>=` | uygula: iş durdu |
| M3 cari açılış tutarı +1 kuruş | uygula: "uzman: açılış 6.000" |
| M4 kasa açılış tutarı +1 | uygula: iş durdu (devirli = devirsiz) |
| M5 stok açılış miktarı +1 | uygula: iş durdu (stok ürün ürün) |
| M6 çalışma kopyası silinmez | durma: kesme noktası "kopya" |
| M7 değişmez denetimi atlanır | durma: değişmez tutmadı |
| M8 kesintide canlıya yazım | durma: kesme noktası "kopya" (canlı sha256) |
| M9 evrak devir olayının anı (K+1 gün başı → devir anı) | uygula: devir olayı K sonrası olaydan önce |
| M10 fiş budama sınırı `<=` → `<` | sinif: pruneVouchersThrough |
| M11 donmuş defter kilit izi boş | sinif: pruneThrough |
| M12 arşivde kilit geri çekilmez (`>=` → `>`) | uygula: kilit K |
| M13 yeni yılda kilit K'ye inmez | uygula: Yeni Yıl Kilidi değişmezi |
| M14 ön izleme damgası denetimi yok | durma: ön izlemeden sonra kayıt |
| M15 arşivde evrak durumu geri kurulmaz | uygula: iş durdu |

Ek (100 bin verisinde bulunan açıkların düzeltmesi, §7): M16 arşivde K sonrası kapatılan kart açılmaz → YAKALANDI; M17 tahsile verme geri kurulmaz → YAKALANDI; M18 ters kaydın
sınırı `>` → `>=` → ilk koşuda YAŞADI (eksik test: ters kaydı TAM K günü olan işlem) → test eklendi → YAKALANDI; M19 stok birim fiyatı yuvarlanmış kalır → ilk iki koşuda YAŞADI
(senaryoda çarpım zaten tutuyordu; sonra 3 × 33,3333 de tutuyordu) → 1.000 × 33,3333 = 33.333,30 ≠ 33.333,33 örneği eklendi → YAKALANDI. TOPLAM 19 / 19 (`d4b1-mutant-UTC/`,
`d4b1-mutant2-UTC/`). Mutasyon yalnız UTC.

## 7. Hız (iş 7; ders 47, 52, 53) — ana oturumun temiz 100 bin verisinin KOPYASI (001: 404.871 satır, 82.429 para satırı; K = 31.12.2025, bugün 10.10.2026)
Ölçüm `flock -x scratchpad/olcum.lock`, `test/devir-d4b1-hiz-olcum.mjs` (uygulayıcı iş parçacığı DOĞRUDAN; ön denetim ölçümde atlanır — eğitim verisi durdurabilir). Kanıt
`d4b1-hiz-olcum-1.json` (düzeltmeden önce), `-2.json` (düzeltmeden sonra).
| Koşu | Yük (başta → sonda) | Göç (v45 → 57, bir kez) | Kopya | Kopyada plan | Arşiv | Yeni yıl | Değişmezler (2 × Ana Defter + 2 × Mutabakat) | Toplam | Olay döngüsü en çok / p99 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 1,65 → 1,28 (geçerli: < 2) | 22,3 sn | 0,9 sn | 16,5 sn | 7,7 sn | 3,3 sn | 16,9 sn | 45,5 sn | 108 ms / 12 ms |
| 2 | 1,82 → 1,29 (geçerli) | 23,1 sn | 1,0 sn | 17,2 sn | 8,1 sn | 3,2 sn | 17,8 sn | 47,5 sn | 159 ms / 11 ms |
BÜTÇE: olay döngüsü ≤ 50 ms → AŞILDI (en çok 108 / 159 ms; p99 11–12 ms). Olası neden (OKUNMADI — ölçülmedi): iş parçacığının sonucunun / durma ayrıntısının ana iş parçacığına
yapılandırılmış kopyayla gelmesi ve `JSON.parse` (ayrıntı tüm değişmez + tablo sayımı nesnesini taşıyor). Çözüm önerisi (TUR 2): sonuç ve ayrıntı iş parçacığında JSON METNİNE
çevrilir, ana iş parçacığı metni ayrıştırmadan iletir (D3 ön izlemesinin `resultJson` deseni); durma iletisi için yalnız bozuk değişmez adları ayrı ve küçük gönderilir. 1 M ≤ 5 dk
bütçesi TUR 2'de (tam akışla); 100 bin'de toplam ~47 sn, aşamaların payı: plan %36, değişmezler %37.
GERÇEK VERİDE SONUÇ (önemli): koşu 1 ARŞİVDE üç açık buldu (K sonrası kapatılan kartın >K "plan-close" maddesi 297, K sonrası kapanan tahsile vermenin >K "cheque-withdraw" maddesi 5,
K sonrası ters kaydedilen ≤K işlem "ters kaydı yok" 8; arşiv Mutabakatı kırmızı) + stok açılış değerinde 6,35 TL yuvarlama kayması — hepsi bu turda DÜZELTİLDİ (44012a3; kalıcı test
`devir-d4b1-sinif` "K'deki hâlin geri kurulması" + "stok birim fiyatı"; düzeltmeden önceki kodda kırmızı: `d4b1-duzeltme-once-UTC` — kart 'closed' kalıyordu). Koşu 2'de arşiv
değişmezlerinin HEPSİ yeşil; devir yine DURUR (doğru davranış): "Devirli = Devirsiz (tek borç sırasına bağlı olmayan)" 102.00 −1.086.409,65 TL ve 108.00 −53.479.096,07 TL —
HESABI ATANMAMIŞ banka / POS bakiyesinin açılışı bu turda YAZILMIYOR (`yazilmadi`: "banka-atanmamis", TUR 2). Yani eski sürümden gelen atanmamış hareketi olan müşteride devir
TUR 2'ye kadar "Devir Denetimi Tutmadı" ile durur (veri değişmez).

## 8. DEVİR NEDEN DURDU — bu turda eklenen cümleler (`iletiler.mjs devirUygulamaIletisi`; hepsi iletiDenetimi'nden temiz, tablo adı yok, en az iki adım, güvence)
- Önce Ön İzleme Gerekli: "Devir, onaylanmış bir ön izleme olmadan başlatılmak istendi (ön izleme yok, bitmemiş ya da başka bir şirketin, tarihin veya Cari Bakiye Tipi'nin). Devir yalnız
  incelediğiniz ön izlemenin sayılarıyla yapılır. Yapılacaklar: (1) Yıl Sonu Devri'nde Ön İzleme'yi başlatın. (2) … (3) … Gidilecek yer: Ayarlar › Yıl Sonu Devri. Verileriniz değişmedi."
- Ön Denetim Devri Durdurdu: "Ön denetimde devri durduran N neden var (her biri aşağıda ayrıca yazılı). … devir başlatılmadı, yedek de alınmadı." (+ ön denetimin kendi iletileri)
- Başka Bir Devir Sürüyor: "“002 · Örnek Ltd.” şirketinde şu anda bir yıl sonu devri yapılıyor. Aynı anda yalnız bir devir yapılır …"
- Şirket Bakımda: "“001 · Merkez” şirketi şu anda bakımda (devir, devri yenileme ya da devri geri alma sürüyor). Bakımdaki şirkette yeni devir başlatılmaz …"
- Diskte Yer Yok: "Devir için diskte en az 3,00 GB boş yer gerekiyor, 512,00 MB var" / "Devir kopyaları hazırlanırken disk doldu. Devir önce şirket dosyasının iki kopyasını hazırlar … Verileriniz
  değişmedi; hazırlanan kopyalar silindi."
- Devir Denetimi Tutmadı: "Hazırlanan kopyalarda devrin denetimi tutmadı: <ilk beş denetimin adı> ve N denetim daha. … devir uygulanmadı." (Gidilecek yer: Mutabakat Testi)
- Devir Yarıda Kesildi: "Devir kopyaları hazırlanırken işlem beklenmedik biçimde durdu (program kapandı ya da bilgisayar yeniden başladı). Yarım kalan kopya kullanılmaz …"
- Açılış Kayıtları Yazılamadı; Devir Tamamlanamadı (beklenmeyen) — iç hata iletisi gövdeye girmez, sunucu günlüğüne.
- Ön İzlemeden Sonra Kayıt Girildi: D3'ün `onIzlemeBayatIletisi` AYNEN kullanıldı.
NOT (yasak dosya): bakımdaki şirket / ikinci istek ÖNCE D2'nin yazma kapısına takılır (503 "… yıl sonu devri yapılıyor; bu sırada kayıt girilemez. Birkaç dakika sonra yeniden deneyin." —
tek cümle, dört alanlı DEĞİL); uygulayıcının 409'u yalnız kapının açılmadığı yarış penceresinde. Kapının iletisini dört alana çevirmek `app.mjs`'te → D4b TUR 2'YE.

## 9. D4a TUR 2'YE
1. ≤K AÇIK EVRAKIN ≤K MADDESİ: yeni yılda kalan ≤K tarihli açık evrak kaydı (`cheques.issue_date` ≤ K) defter rotasında kendi `account:free-in / free-out:cheque-…` maddesini ≤K
   tarihinde üretmeye devam ediyor; buna devrin K+1 "devir" olayı eklenince 101.01 iki kez sayılıyor (senaryoda +5.000) ve Mutabakat `gl:101`, `cheque:collections`, `ledger:rule-diff` (7)
   kırmızı. Kural: tasarım §4.4 madde 2 (≤K kaynaklı türetme kapalı; etkisi yalnız devir olayından). Yer: `routes/ledger.mjs` (evrak maddesinin türetildiği yer) — sınayan: bu turun
   `devirli-devirsiz-bekleyen` ve `yeni-k-oncesi-madde` değişmezleri (kanıt: `uygula` testinin sonucundaki `degismezler`), TUR 2'de kabul sınıfına alınmalı (`apply.mjs`
   `PARTY_LIKE`'tan 101 / 103 / 121 / 321 çıkar).
2. KART → NET PAY (D4a raporu §6 B (2) — burada da ölçüldü): Evrak Müşterisi 120 +800.
3. 519 / 600.90 / 602.90 / 649.90 / 770.90 farkları: açık kalem 519 rotası, carisiz evrak karşı hesabı ve ≤K bastırma (D4a TUR 2 listesi AYNEN).
4. Ödeme Sözü: uygulayıcı `expected_date`'i planın `beklenenTarih`'inden yazıyor; plan alanı D4a TUR 2'de gelince dolar (bugün boş).

## 10. D4b TUR 2'YE
0. HESABI ATANMAMIŞ 102.00 / 108.00 ve POS bekleyen (108.NN) açılışları (100 bin verisinde 102.00 1.086.409,65 TL, 108.00 53.479.096,07 TL — yazılmadığı için devir duruyor; §7) ve
   olay döngüsü bütçesi (en çok 159 ms > 50 ms; §7 çözüm önerisi). Yeni yılda K sonrası ters kaydın asıl işlemi budanınca (≤K) "ters kaydın asıl işlemi yok" olup olmadığı ÖLÇÜLMEDİ
   (yeni yıl Mutabakatı bu turda "bekleyen").
1. TAKAS (§4.1 adım 8–9), 001 hazırlığı + yeniden başlatma, `addArchive`, Devir Raporu'nun kalıcı yazımı, BM-4 (takastan önce ön izleme iş parçacığının sonlanması), Windows'ta yeniden
   denemeli taşıma (ders 48, CI iki koşu).
2. Değişmezlerin "bekleyen" sınıfı D4a TUR 2'den sonra kabul sınıfına (yukarıda madde 1); yeni yılda tam Mutabakat kabul koşulu olur.
3. YAZILMAYANLAR (sonuçta `yazilmadi` listesi): KDV açılışı (`vergi` — G-3 / göç 58 gerekir), öbür alt defter (`digerAltDefter`), POS bekleyen 108 ve hesabı atanmamış 102.00 / 108.00
   açılışı, şablon taslakları (`sablonlar`), mahsup ayırımları (`mahsupAyirmalari`), arşiv başvurusu tablosu (G-4 — bağ bugün '' yapılır, listede).
4. Devir Raporu'na "plan ↔ ölçüm" sütunu (rapor modülü bu turda yasak; ölçüm `degismezler`'de).
5. `docs` / D5: kuru koşu sonucunun ekranı.
6. Ters kaydı K'den sonra yazılmış ≤K fişi: yeni yılda asıl fiş budanınca Mutabakat "ters kaydın asıl fişi yok" diyecek (ÖLÇÜLMEDİ — senaryoda yok) → BAŞ MİMAR KARARI GEREKİYOR (aşağıda).
7. D2 yazma kapısının bakım iletisi dört alanlı değil (§8 NOT).

## 11. D4a DÜZELTMESİNE
Yok (D4a tur 1'in dosyalarında ürün davranışı gerektiren kırmızı görülmedi).

## 12. KULLANICIYA SORULMALI
- SK-D4b1-1 (stok değeri; DOĞRULANMADI-1 — D3 / Ç6 kuralı, bu turda değişmedi): faturasız (elle) girişle alınmış ve alış maliyeti bilinmeyen üründe dönem sonu değeri ürün kartının
  alış fiyatından hesaplanıyor (`stock-valuation.mjs` taban "kart"); kart fiyatı K'den SONRA değişirse (senaryoda 03.01.2027 alışı kartı 120 TL'ye çekti) arşivin K değeri devrin yapıldığı
  andaki kart fiyatıyla donuyor (7 × 120 = 840 TL; K'deki fiyatla 700 TL). Seçenekler: A) K değeri K'deki (≤K son) kart fiyatıyla — ÖNERİ (değer devrin yapıldığı güne bağlı olmaz);
  B) bugünkü gibi devir anındaki kart fiyatıyla (Ç6 S236 = A "kilit anının kartları"nın devirdeki sonucu); C) Uç durum böyle kalsın (BİLİNEN SINIR). Etki: A'da arşiv 153 ve yeni yıl stok
  açılışı 700 TL, B / C'de 840 TL. (Ana oturum ders 43 ile değerlendirsin — para kuralı; bu tur kodlamadı.)

## 13. BAŞ MİMAR KARARI GEREKİYOR
- BM-D4b1-1: Ters kaydı K'den sonra yazılmış ≤K saklanan fiş (ör. Ocak'ta ters kaydedilen Aralık Açılış Eşleştirme Fişi): yeni yılda asıl fiş budanır, ters kayıt kalır → Mutabakat
  "ters kaydın asıl fişi yok". Seçenekler: (a) ön denetim DURDURUR (yeni neden: "K sonrası ters kaydedilmiş eski yıl fişi"); (b) yeni yılda ters kaydın karşılığı açılışa girer ve ters kayıt
  arşiv başvurusuyla tutulur (G-4); (c) ters kayıt da arşive alınır. Öneri (a) (en dar; Devri Yenile yolu var). Ölçülmedi.
- BM-D4b1-2: Canlı kilit K'den sonraysa yeni yılın kilidi canlı kilit olarak korunur ve (K, kilit] yeni yılın verisiyle (devir açılışları dahil) yeniden donar — tasarım §4.5'in "kilit = K"sı
  yalnız kilit ≤ K iken. Gerekçe: kullanıcının Ocak kilidi sessizce kalkmasın. Uygulandı; değiştirilebilir.
- BM-D4b1-3: Arşivde kilit önceden K'de ya da sonrasındaysa kopyada kilit K−1'e çekilir (yalnız (K−1, K] o anın kuralıyla yeniden donar — C3 §11 kısıt (1)'in en dar hâli). Uygulandı.
- BM-D4b1-4: `banka-210-post-statik` ve `bank-post-izinli.json` BİLEREK DEĞİŞTİ (§3) — ana oturum onaylasın.
- BM-D4b1-5: Uygulayıcının iletileri `iletiler.mjs`'te tablo anahtarıyla (kod düz dize değil) — D3'ün kaynak taraması (`devir-d3-ileti-tum`) yalnız `kod: "…"` kalıbını tarar; bu turun kendi
  taraması `devir-d4b1-sinif`'te (tablodaki her kod üretilir). D3 testine eklenmesi (yasak dosya değil ama kapsam dışı) ana oturuma.

## 14. SONRAKİ SÜRÜME / DÖNGÜYE GİRME
- Mutasyon yalnız UTC (iki TZ'de yeni testler yeşil). Durma testindeki kanca yokluğu kırmızısı "Cannot set properties of undefined" (neden açık, ileti kozmetik).

## 15. DOĞRULANMADI
- DOĞRULANMADI-1: stok değerinin kart fiyatı tabanı (§12) — kod okundu, kullanıcı kararıyla karşılaştırılmadı.
- 002 şirketinde kuru koşu (yol aynı; test yalnız 001). Arşivin `users` okuması (G8) — arşivde kullanıcı satırları aynen (test), arşivin AÇILIŞI D2'de.
- Windows'ta (iş parçacığı `process.exit` ile ölünce tutamakların kapanması, çalışma klasörünün silinmesi) — ana oturum CI ile.
- e-Belge: devir sırasında EDM'ye istek 0 — kuru koşu ağa çıkmaz (kod yolu yok); sahte EDM sayımıyla ÖLÇÜLMEDİ; `edoc_usage` satır sayısı "tablo-sayilari"nda aynı.

## 16. DENENMEYEN
- Gerçek veri (v2.5.0 gerçek koduyla üretilmiş 12+ ay) ve kâhin ↔ iki dosya karşılaştırması (D4b TUR 2 / sürücü).
- 1 M satır devir ≤ 5 dk (TUR 2, tam akışla).
- Döviz hesabı (fxEnabled kapalı; uygulayıcı TRY dışı hesabı `yazilmadi`'ya yazar), eksi stok açılışı (senaryoda yok — yol `out` hareketi).
- Ekran (yok; ekran görüntüsü alınmadı — ders 57 uygulanmaz).

## 17. CI listesine eklenecek
`test/devir-d4b1-*.test.mjs` `npm test` deseniyle kendiliğinden girer. `test/devir-d4b1-hiz-olcum.mjs` CI dışı.

## 18. Kılavuz metni önerisi (son adayda)
"Yıl Sonu Devri'nde devri başlattığınızda program önce şirketin kalıcı bir yedeğini alır (Yönetim › Yedekler › Devir Yedekleri) ve devri bir kopya üzerinde hazırlar; denetimler
tutmazsa ya da diskte yer yoksa devir durur, nedeni ekranda yazar, verileriniz değişmez."

## 19. Commit listesi ve dal ucu
8fa9f58 İLK İŞ (mi2 fikstürü) · 84fb0c1 tasarım notu · 732c55e uygulayıcı (apply / worker / uçlar / dar işlevler / iletiler) · 2f894ac uygula testi · 37e29e6 durma testi ·
e4b5c5f sınıf / ileti / dar işlev testi · 7c71409 K6 statik BİLEREK DEĞİŞTİ + hız betiği + Kanıt p1 · 686a0f5 rapor taslağı · d7eda73 Kanıt p2 · 4b4dd62 Kanıt p3 ·
f1c0a40 B3 komşusunun düzeltmesi (ürün) + Kanıt p4 · cc6fad6 Kanıt yeni / eski · 11bc817 Kanıt mutasyon · 5897d90 rapor · 44012a3 100 bin verisinde bulunan açıkların düzeltmesi ·
d408e5d sınır testleri + Kanıt son koşu / mutasyon ek / hız · (+ bu rapor commit'i). Yedek dalı `claude/ajan-252-d4b1` (son commit raporun sonunda — ana oturum `git ls-remote` ile okur).
Son koşu (`d4b1-son-*`): yeni testler + dokunulan komşular (K6 statik, B3, mi2) iki TZ 64/64 (44012a3 + sınır testleri = d408e5d'nin içeriği).

## 20. Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=<klasör> TZ=UTC node tools/kanit.mjs kos d4b1-yeni-UTC -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/devir-d4b1-uygula.test.mjs test/devir-d4b1-durma.test.mjs test/devir-d4b1-sinif.test.mjs
(aynısı TZ=Europe/Istanbul)
Eski kod: git worktree add --detach <kopya> t252-d4b1-taban; yalnız test/devir-d4b1-{uygula,durma,sinif}.test.mjs + test/fixtures/devir-d4b1-ortak.mjs kopyalanır.
Komşu: docs/kanit/2026-12-02/d4b1-komsu-liste.txt (383 dosya; dört parça ≤ ~15 dk).
Mutasyon: python3 -I docs/kanit/2026-12-02/d4b1-mutant-UTC/mutant.py.txt (yollar betiğin başında; kopya ağaç <not defteri>/d4b1/mut).
Hız: flock -x <not defteri>/olcum.lock node test/devir-d4b1-hiz-olcum.mjs <temiz-100k data KOPYASI> 2025-12-31 2026-10-10
```
