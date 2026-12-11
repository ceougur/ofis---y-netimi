# D4c — DEVRİ YENİLE: tasarım notu ve "Nasıl bozulur?" (2.5.2; D4c TUR 2'nin girdisi — bu turda KOD YOK)

Yazan: D4c tur 1 (devam) ajanı, 03.12.2026. Taban: `t252-d4c1-kesik` üstündeki D4c tur 1 kodu (D4b tur 2 ucu + Devri Geri Al). Dayanak: plan G7 (DEVIR-PLANI.md satır 106–114), madde 24 (satır 134),
G14 (4); D3-D4-TASARIM §4.6, §4.13; C2 §11 / §11a (D4'ün dört kısıtı); C3 §11 (D4'e kısıtlar (1)–(4)); P-D B-5 (yeniden yazılan fiş AYNI numara — KABUL); kâhin olayının ARAYÜZÜ
(`devri_yenile {duzeltmeler[], bugun?, ad}` — yalnız olay imzası okundu, kâhin modeli OKUNMADI). Plan metninde "s28" ve "G10.24" diye anılan maddelerin tam metni bu turda OKUNMADI; içerikleri
D3-D4-TASARIM §4.13'teki özetinden ("Devri Yenile (G10.24, çakışma, devirden sonra açılan banka hesabının açılışı korunur)") ve plan madde 24'ten alındı — D4c tur 2 görev metni ikisini AYNEN
vermeli (DOĞRULANMADI).

## 0. Bağımlılık (neden tur 2 D4a TUR 2'den SONRA)
Yenile yeni yılın devir satırlarını D3 planı + D4b uygulayıcısıyla YENİDEN ÜRETİR. Plan, ≤K verisini (düzeltilmiş arşiv) ve K sonrası kullanıcı kayıtlarını (yeni yıl dosyası: Mahsup Et,
Kapatılacak Fatura bağı, K sonrası ödemeler — S-T2-1 = B, S-T5-1 = A) BİRLİKTE okur. Bugünkü plan okuyucusu devirsiz TEK dosya okur; iki dosyalı okuma (arşiv + yeni yıl) D4a TUR 2'nin şartıdır
(BM-K2-1). Ayrıca netleşme / kart → net pay / 519 / KG-5 (tek borç sırası) D4a TUR 2'de oturur; Yenile o kurallarla yeniden üretmeli. → D4c TUR 2 = D4a TUR 2 ana dala girdikten sonra.

## 1. Akış ve kod yeri (bugünkü koda eşleme)
| # | Adım | Kod yeri (bugün) | Tur 2'de yapılacak |
|---|---|---|---|
| 1 | Ön koşullar: system.manage; gerekçe (≥ 3 harf, iz — G7); G14 (4) uyarı metni AYNEN ("Bu yılın beyannamesi verildiyse ya da e-Defter beratı yüklendiyse burada yapacağınız düzeltme yasal defterinizi ve beyannamenizi değiştirmez; düzeltme beyannamesi gerekebilir. Mali müşavirinizle görüşün.") + bugün > (K+1)-04-30 ise İKİNCİ ONAY; yalnız EN SON arşiv; sonraki yılın devri varsa DURUR; arşiv doğrulaması; bakımda değil; kurulumda tek devir işlemi | `undo.mjs` `undoTargetOf` (son arşiv + kayıt ↔ devir.years), `routes/devir.mjs` `applyRunning` / `undoRunning` (tek iş), `archive-open.mjs` `verifyArchive`, D2 bakım kapısı | `renew.mjs` (yeni): `renewTargetOf` = `undoTargetOf` + "sonraki yıl" kontrolü; üç iş için ORTAK tek kilit (`devirIsi`) — bugün iki ayrı değişken |
| 2 | Zorunlu yedek `devri-yenile-oncesi-<yıl>` (kalıcı sınıf; yeni yıl + arşiv + belgeler + mesaj arşivi + secret.key) | `devir-backups.mjs` `createDevirBackupFor` | aynen (etiket yeni) |
| 3 | Bakım kipi (şirket; neden `devri-yenile` — bakım kapısının cümlesi `iletiler.mjs` BAKIM_NEDENLERI'nde VAR) + ön izleme iş parçacıkları sonlanır | `maintenance.enter`, `terminatePreviews` | aynen |
| 4 | YAZILABİLİR ARŞİV ÖRNEĞİ (bakım kipinde): arşiv dosyasının ÇALIŞMA KOPYASI üzerinde şirket örneği; kapalı olması gerekenler: GET'te yazan yollar — tekrarlayan fatura (`routes/invoices.mjs` `runRepeats`), test serisi başlangıcı (`ensureTestStart`); arka plan yazıcıları — Mutabakat taraması (`context.integrity.start` / `scanTimer`), WhatsApp işçisi (`whatsapp.scheduler.register`), POS kuyruğu (`posQueue.start`), mobil özet (`mobileSync.start`), uyarı zamanlayıcısı (`alertScheduler.start`), sohbet arşivi (`archiveChat` zamanlayıcısı), veri tablosu (`dataset.start`); e-Belge gönderimi / durum sorgusu (arşivde yeni e-Belge YOK — kullanım kaydı SIFIR değişmezi) | `app.mjs` `archiveGate` (bugün arşivi SALT OKUNUR açar: her yazma 403; integrity / WhatsApp zaten kapalı) | `app.mjs`'e üçüncü kip: `archive: { year, writable: "yenile", runId }` — writeGate yalnız İZİNLİ yazma uçlarına açılır (bkz. §3 BAŞ MİMAR KARARI GEREKİYOR 1); öbür zamanlayıcılar archiveGate gibi KAPALI |
| 5 | Kullanıcının düzeltmesi (geç gelen Aralık faturası, Aralık KDV mahsubu, KG-7 "KDV İndirim Dönemi") yazılabilir arşivde, tarih ≤ K | olağan uçlar (`routes/invoices.mjs`, `routes/tax.mjs`) — arşivde 403 | izinli uç listesi + `?hofArchive=<yıl>&yenile=<id>`; tarih > K reddi (arşiv yılı dışı) |
| 6 | Arşiv kopyasında kilit DAR geri çekilir, kapanış fişleri DAR silinip AYNI numarayla yeniden yazılır, arşiv yeniden kilitlenir ve donar | `ledger-vouchers.mjs` `withTriggersLifted` (modül içi), `pruneVouchersThrough`; `ledger-snapshots.mjs` `freezeSync`, `lockChanged`, `pruneThrough`; `apply.mjs` `prepareArchive` (kapanış fişleri + kilit K — D4b) | `ledger-vouchers.mjs`: dışa açık TEK dar işlev `rewriteDevirVouchers(store, { runId, build })` (C2 kısıt 1–4: aynı işlem, iz Değişiklik Geçmişi'nde, rowid sırası korunur, "company.reset" benzeri iz YOK, numaralar silinen fişlerinkiyle AYNI — B-5); `ledger-snapshots.mjs`: kural kaydıyla yeniden donma (§3 BAŞ MİMAR KARARI GEREKİYOR 2) |
| 7 | Yeni yıl KOPYASINDA yalnız devir satırları (G-2 alanı `devir_run` = önceki devrin çalışması — göç 55 `v2.5.2 D4a G-2`; plans ve doubtful_receivables aynı göçte) deterministik kimlikle (`devir-<yıl>-<varlık>`) YERİNDE güncellenir; yeni olanlar eklenir, artık olmayanlar silinir; K sonrası kullanıcı kayıtları (devir_run = '') KORUNUR — devirden sonra açılan banka hesabının açılışı dahil (plan madde 24) | `apply.mjs` `writeOpenings` (bugün YALNIZ boş yeni yıla yazar), `pruneNewYear` | `apply.mjs` `writeOpenings`'e "yerinde" kipi (eşleme: kimlik → eski satır; tutar / vade / bağ farkı); D3 planı iki dosyalı okuyucuyla (D4a TUR 2) |
| 8 | ÇAKIŞMA (M9): yenilenen planda TAMAMEN kapanan ya da YOK OLAN bir devir kalemine K sonrası bağ varsa (Mahsup Et, Kapatılacak Fatura, taksit / çek ödemesi, Ödeme Sözü) DURUR, liste (cari, kalem, bağlı K sonrası kayıt, tarih, tutar) — DEVİR NEDEN DURDU dört alanı | yok | `renew.mjs` `conflictsOf(oldPlan, newPlan, newYearStore)` |
| 9 | Değişmezler (iki kopya); Kasa / banka günlük bakiyesi yenilemeyle EKSİYE düşüyorsa UYARI (durdurmaz — plan madde 24) | `apply.mjs` `measureInvariants` | eksi bakiye denetimi (gün gün, hesap hesap; yalnız yenilemenin değiştirdiği hesaplar) |
| 10 | Takas: İKİ dosya (yeni yıl + arşiv) tek mantıksal adım; 002 canlı, 001 hazırlık + yeniden başlatma; kayıt defteri `updateArchive` (yeni sha256, aynı runId? → §3 BAŞ MİMAR KARARI GEREKİYOR 3) | `swap.mjs` (D4b — yalnız yeni yılı takaslar; arşiv ilk devirde YENİ yerleşir), `company-backups.mjs` `stageRootDevir` | `swap.mjs`'e yenileme dalı: arşivin yerinde değişimi (önce arşiv → sonra yeni yıl, günlükle; her kesme noktasında YA önceki çift YA yeni çift) |
| 11 | Devir Raporu önceki ↔ yeni ("Bağı Değişen Ödemeler", "Gecikmiş Tutarı Değişen Cariler", açılış farkları, Kasa / banka eksi uyarıları); önceki rapor `arsiv/<yıl>/devir-raporu-<önceki runId>.json` olarak saklanır | `routes/devir.mjs` `writeDevirReport`, `report.mjs` | iki raporlu karşılaştırma; ekran = PDF = Excel; alt TOPLAM |
| 12 | İz `devir.renewed` (yıl, gerekçe, önceki / yeni çalışma, değişen satır sayıları, ikinci onay) + `devir.lastRenew`; kip kapanır | `undo.mjs` `writeUndoTrace` deseni | aynen |

## 2. Kesme noktaları (D4b / Geri Al deseni; her noktada şirket YA önceki devir çifti YA yenilenmiş çift — ARA DURUM YOK)
`kip`, `yedek`, `arsiv-ac` (yazılabilir örnek), `duzeltme` (kullanıcı oturumu — süre aşımında yedekten dönülür), `geri-cek`, `fis-yaz`, `donma`, `yeni-yil`, `cakisma`, `degismez`, `gunluk`,
`arsiv-takas`, `yeni-yil-takas`, `kayit`, `rapor`, `iz`. Günlük (`devri-yenile.json`) `arsiv-takas`tan ÖNCE yazılır; açılışta: arşiv takaslanmış + yeni yıl takaslanmamışsa arşiv GERİ alınır
(önceki arşiv kopyası günlükte adıyla) — iki dosya birlikte değişir. 001: iki dosya da hazırlıkla (yeniden başlatmada sırayla, günlükle).

## 3. BAŞ MİMAR KARARI GEREKİYOR (tur 2'den önce)
1. **Düzeltme oturumu mu, tek istek mi?** (a) ÖNERİ — oturum: `POST /yenile` arşivi yazılabilir açar (bakım), kullanıcı olağan ekranlardan düzeltir, `POST /yenile/:id/bitir` yeniden üretir;
   "Vazgeç" `devri-yenile-oncesi` yedeğinden döner; süre aşımı (ör. 2 saat) → Vazgeç. (b) tek istek: düzeltmeler gövdede (kâhinin `duzeltmeler[]` biçimi) — ekran yok, ama geç gelen fatura
   gibi karmaşık girişler için ikinci bir giriş yolu demek (abartma). Öneri (a); kâhin sürücüsü düzeltmeleri oturumda olağan uçlarla yazar.
2. **Arşivin yeniden donması (C3 kısıt (1)).** Düzeltme (geç gelen Aralık faturası) ≤K'de fiş DIŞI defter maddeleri de üretir → yalnız voucher-* satırlarını değiştiren dar işlev YETMEZ.
   ÖNERİ: arşivin kural sürümü kayıt defterinde tutulur (`archives[].ledgerRule`), geri çekme bütün dönemi kaldırır, yeniden donma `freezeSync({ rule: <arşivin kuralı> })` ile — arşiv yılı
   sessizce yeni kurala geçmez; kural sürümü farklıysa (program güncellenmiş) ruleDiff Devir Raporu'nda gösterilir.
3. **Yenilenen arşivin kimliği.** Kayıt defterindeki `runId` aynı mı kalır (yalnız sha256 değişir) yoksa yeni çalışma kimliği mi? ÖNERİ: YENİ çalışma kimliği (`devir-<yıl>-<yeni>`), yeni yıl
   satırlarının `devir_run`'ı da yeni kimlik; Geri Al'ın "yalnız son devir" ve "devir öncesi yedek" kuralı: Yenile'den sonra Geri Al `devri-yenile-oncesi` yedeğine DEĞİL, ilk devrin
   `devir-oncesi` yedeğine döner (Yenile'yi geri almak = Geri Al + yeniden devir); `pickDevirBackup` çalışma kimliği zincirini (`renewedFrom`) izler.
4. **Ortak devir işi kilidi.** Bugün `applyRunning` ve `undoRunning` iki değişken; Yenile üçüncüsü olursa unutma riski → tek `devirIsi` değişkeni (D4b DÜZELTMESİNE de yazıldı).

## 4. KULLANICIYA SORULMALI (para / kapama kuralı — ders 43; tur 2 KODLAMADAN önce)
- **S-YEN-1 (kısmen ödenmiş kalemin tutarı düzeltmeyle ödenenin ALTINA iniyor).** M9 yalnız "tamamen kapanan / yok olan" kalemde durur. Örnek: Aralık faturası 1.000,00 TL açık kalem
  olarak devredildi; 10 Ocak'ta 800,00 TL tahsilat bu kaleme bağlandı (Kapatılacak Fatura); Şubat'ta Devri Yenile ile fatura 600,00 TL'ye düzeltildi.
  A (ÖNERİ): devir DURUR, çakışma listesine girer ("10.01.2027 tahsilatı 800,00 TL, düzeltilen kalem 600,00 TL") — kullanıcı önce tahsilatın bağını düzeltir; cari bakiye ve kalem tutarları
  kullanıcı karar verene kadar değişmez. B: kalem kapanır, 200,00 TL carinin alacağına (avans) düşer, Devir Raporu'nda "Bağı Değişen Ödemeler"de gösterilir — cari bakiye −200,00 TL (alacak).
  C: uç durum böyle kalsın (BİLİNEN SINIR) — bugünkü kapama okuması ne verirse. Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz).
- **S-YEN-2 (Yenile'den sonra Ödeme Hatırlatma'nın "daha önce gönderildi"si).** KURAL YOK — WHATSAPP DEVİRDE kararı + genel ilke (3) ile İLKEYLE: aynı dönemde elenir (tutar değişse de); soru değil.

## 5. Nasıl bozulur? (en az 20; testler buradan)
1. Yenile arşivin ESKİ kapanış fişlerini bırakıp yenilerini ekler → yevmiyede iki kapanış (N-14 "önceki devir maddesi kalmaz" bozulur).
2. Yeniden yazılan fiş "en büyük + 1" numara alır → B-5 (AYNI numara) bozulur; ya da aynı numara İKİ fişte.
3. Dar silme modül dışından (`withTriggersLifted` dışa açılır) → başka yollar fiş silebilir.
4. Fiş izleri (`ledger.voucher.created`) budanır / rowid sırası değişir → C2 §11b onarımı kuşkuya düşer.
5. Geri çekme bütün donmuş satırları kaldırıp YENİ kuralla dondurur → arşiv yılı sessizce kural değiştirir (C3 kısıt 1).
6. Bekleyen eski kurallı dondurma koşusu varken `freezeSync` çağrılır → göç dönemi yanlış kuralla donar (C3 kısıt 3).
7. Yazılabilir arşivde GET'te yazan yol (tekrarlayan fatura) arşive yeni fatura yazar; ya da test serisi başlangıcı yazılır.
8. Arka plan yazıcısı (WhatsApp işçisi, POS kuyruğu, Mutabakat taraması) yazılabilir arşivde çalışır.
9. Düzeltme tarihi > K ile arşive yazılır (arşiv yılının dışı) ya da yeni yıla ≤ K tarihli kayıt.
10. Yeni yılın devir satırları deterministik kimlik yerine yeni kimlikle yazılır → K sonrası bağlar (Mahsup Et, Kapatılacak Fatura) kopar (s28 / G10.24).
11. K sonrası kullanıcı kaydı (devir_run = '') yenilemede silinir / değişir — özellikle devirden sonra açılan banka hesabının açılışı (plan madde 24).
12. Tamamen kapanan kaleme K sonrası bağ varken sessizce sürer (M9 çakışması yakalanmaz) → bağlı tahsilat boşa düşer.
13. Kısmen ödenmiş kalem ödenenin altına düşer (S-YEN-1) → eksi kalan / sessiz avans.
14. Kasa / banka günlük bakiyesi eksiye düşer, uyarı yok.
15. Yalnız arşiv takaslanır, yeni yıl takaslanmadan süreç ölür → arşiv yeni, açılışlar eski (iki dosya tutarsız).
16. Yenile sırasında ikinci istek (Yenile / Geri Al / devir / öbür şirket) → çift işlem.
17. En son olmayan arşiv yenilenir / sonraki yılın devri varken yenilenir → zincir kopar.
18. 30 Nisan'dan sonra ikinci onay istenmez; G14 (4) uyarısı metni değişir.
19. Zorunlu yedek alınamadığı hâlde sürer.
20. Önceki Devir Raporu kaybolur (yeni rapor üzerine yazar) → "önceki ↔ yeni" karşılaştırması yapılamaz.
21. Yenile'den sonra Geri Al yanlış yedeğe döner (`devri-yenile-oncesi` → yenilenmiş ama devirli hâl; ya da zincir kopuk) — §3 karar 3.
22. Yenile'den sonra kayıt defterinin sha256'sı güncellenmez → arşiv doğrulaması "değişmiş" der (D2).
23. Yenile kâhinle uyuşmaz: yeni yıl Gelir Tablosu ≠ 0 (G14 değişmezi), Geçmiş Yıllar kârı (S-1 = A) yeni sonuçla güncellenmez.
24. e-Belge: yazılabilir arşivde "Kes ve Gönder" açık kalır → arşiv yılına yeni e-Belge / kullanım kaydı (değişmez: kullanım sayısı aynı).
25. 001: iki dosyanın hazırlığı yeniden başlatmada yalnız birini uygular (güncellemenin deneme açılışı).
26. Windows: arşiv dosyası (açık arşiv örneği tutamağı) takas anında kilitli → yeniden denemesiz düşer; "açmayı denedi → sonra dosya değişti".
27. Ödeme Hatırlatma / gecikmiş tutar Yenile'den sonra eski tutarla kalır (önbellek) — rapor "Gecikmiş Tutarı Değişen Cariler" boş.
28. DEVİR NEDEN DURDU: çakışma / ret iletisi İngilizce, iç kodlu ya da sayısız.

## 6. Test planı (tur 2)
- Kâhin: `devri_yenile` olayları muhasebe kâhiniyle (sürücü eşlemesi §8); uzmanın ilk kabul testi + "geç gelen Aralık faturası" (KG-7) + Aralık KDV mahsubu; Gelir Tablosu (yeni yıl) = 0.
- Program kendi API'sinden (ders 17): devir → K sonrası kayıtlar (Mahsup Et, Kapatılacak Fatura, banka hesabı açılışı) → Yenile (düzeltme oturumu) → sayılar (açılışlar deterministik kimlikle,
  K sonrası kayıtlar aynen, fiş numaraları aynı, yevmiyede tek kapanış / tek açılış) → Geri Al (zincir) → yeniden devir.
- Çakışma (M9) ve S-YEN-1 yanıtına göre kısmi ödeme; Kasa eksi uyarısı; 30 Nisan sınırı (sahte saat: 30.04 / 01.05; ders 13); yalnız son arşiv / sonraki yıl varken ret.
- Kesme noktaları §2 × (002 ölüm / hata, 001 ölüm / hata); Windows yeniden denemeli takas (CI × 2 — ders 18, 48); yazılabilir arşivde kapalı yollar (her biri ayrı test: GET tekrarlayan
  fatura 0 yazım, test serisi 0, WhatsApp / POS / Mutabakat zamanlayıcısı çalışmaz, e-Belge isteği 0).
- Eski kod kırmızısı (D4c tur 1 ucu), mutasyon (dar silme atlanır, numara + 1, kural kaydı yok sayılır, çakışma denetimi kaldırılır, K sonrası satır silinir, ikinci onay atlanır, yalnız arşiv
  takası, önceki rapor üzerine yazılır — en az 8).

## 7. Hacim bütçesi (ders 47, 53)
Olay döngüsü en çok 50 ms (bütün ağır iş iş parçacığında — D4b deseni); 100 bin satırda Yenile süresi ≤ devir süresinin 1,5 katı; 1 M'de ≤ 5 dk (D4b'nin 1 M tahmini 8–9 dk — BM-D4B2 (7)
ölçülünce karar); yerinde güncelleme toplu SQL (kimlik eşlemesi tek sorgu), satır başına okuma yok.

## 8. SÜRÜCÜ EŞLEMESİNE (kâhinin olayları → program uçları)
- `devri_geri_al {ad}` → `GET /api/admin/devir/geri-al/on-bilgi?company=<id>` (nedenler boş olmalı; `sonrakiKayit.toplam`) → `POST /api/admin/devir/geri-al` { company, confirm: <şirket kodu>,
  onay: "GERİ AL", password, gerekce: <ad>, kayitSayisi: <toplam> } → `GET /api/admin/devir/geri-al/:id` (state done); 001'de `yenidenBaslatma: true` → sürücü sunucuyu aynı klasörlerle
  yeniden açar (açılışta `stagedRestore.geriAl` + arşiv kaydı kalkar).
- `devri_yenile {duzeltmeler[], bugun?, ad}` → (öneri §3-1 (a)) `POST /api/admin/devir/yenile` { company, year?, gerekce: <ad>, uyari: true, ikinciOnay? } → { id } → her düzeltme olağan uçla
  `?hofArchive=<yıl>&yenile=<id>` → `POST /api/admin/devir/yenile/:id/bitir` → `GET /api/admin/devir/yenile/:id` (state, nedenler, cakisma[], rapor { onceki, yeni }); sahte saat `bugun`.

## 9. D4c TUR 2'nin dosya sınırı önerisi
YAZAR: yeni `server/lib/devir/renew.mjs`; `server/lib/devir/apply.mjs` (yerinde kip), `swap.mjs` (iki dosyalı takas), `devir-worker.mjs`, `iletiler.mjs` (Yenile iletileri), `report.mjs`
(önceki ↔ yeni), `routes/devir.mjs` (yalnız yönetici uçları), `server/app.mjs` (yazılabilir arşiv kipi), `server/lib/ledger-vouchers.mjs` (yalnız `rewriteDevirVouchers`),
`server/lib/ledger-snapshots.mjs` (yalnız kurallı yeniden donma / dar geri çekme), `server/lib/companies.mjs` (`archives[].ledgerRule`, `renewedFrom`), testler `test/devir-d4c2-*`.
DEĞİŞMEZ: tek borç sırası dosyaları (D4a TUR 2'nin), plan*.mjs (D4a TUR 2 plan okuyucusu hazırsa yalnız ÇAĞRILIR), preflight.mjs (Yenile'nin ön denetimi renew.mjs'te). GÖÇ: §3-2 kural kaydı
kayıt defterinde (şirket dosyası değil) → göç gerekmez; gerekirse ana oturum numara verir.
