# 2.5.2 Mİ-2 (d) — Rapor Merkezi'nde Gruba Göre Rapor: Ajan Raporu

Tasarım notu ve NASIL BOZULUR listesi: `docs/devir/2.5.2-DEVAM/mi2d-tasarim.md`. Taban `t252-mi2d-taban` (7e139a31). Yedek dalı `claude/ajan-252-mi2d`.
RAPOR / OKUMA YOLU — para yazımı, tek borç sırası, defter, göç DEĞİŞMEDİ.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)
1. **Raporlar → Tüm Raporlar → Cari → YENİ "Grup Bazında Tahsilat ve Gecikme"** (önce yoktu). Her cari grubu bir satır, alt grupları altında girintili
   (`› 1. Sınıf`), görünen grubu olmayanlar "Grupsuz", eski veride carisiz / silinmiş carinin kartı varsa "Carisiz Taksit Kartları"; altta TOPLAM (yalnız grup
   satırlarından). Sütunlar: Grup, Cari, Net Bakiye, Taksitlerden Kalan, Gecikmiş Borç, Geciken Taksit, Geciken Taksit Tutarı, Tahsilat, Nakit, POS, Havale / EFT,
   Çek, Senet (+ değer varsa Diğer, Önceden Ödenen (Açılış)). Süzgeç: dönem + Cari Türü. Ekran = PDF = Excel. Örnek (ekran senaryosu, Bugün): A Grubu 3 cari,
   Tahsilat ₺1.500 = Nakit 100 + POS 200 + Havale / EFT 300 + Çek 400 + Senet 500; Geciken Taksit 1 / ₺700; TOPLAM Tahsilat ₺1.570.
2. **Cari Bazında Tahsilat, Geciken Taksitler, Taksit Tahsilatları**: önce grup süzgeci yoktu (adresteki `group` sessizce yok sayılıyordu) → sonra "Grup" ve
   "Alt Grup" seçicileri (Tüm Gruplar varsayılan; "Grupsuz"; Alt Grup seçilen grubun alt grupları + "Alt Grupsuz", grup seçilmeden pasif). Seçim alt başlığa
   ("Grup: A Grubu › 1. Sınıf"), PDF'e ve Excel'e yazılır; rapor başına tarayıcıda hatırlanır. Örnek: Cari Bazında Tahsilat, Bugün, A › 1. Sınıf → Ela 300 + Elif 300
   = ₺600 (süzgeçsiz ₺1.570). Süzgeç carinin BUGÜNKÜ grubuna bakar; taksit raporlarında da kartın değil carinin grubu.
3. **Dönem düğmeleri**: üç tahsilat raporunda (yeni rapor, Cari Bazında Tahsilat, Taksit Tahsilatları) önce "Bu Ay, Geçen Ay, Son 30 Gün, Bu Yıl, Tüm Zamanlar" →
   sonra başa "Bugün, Dün, Bu Hafta" eklendi (üst küme; hatırlanan dönem geçerli; ilk açılış yine Bu Yıl). Tarih kutularına dokunulmadı.
4. **Mobil**: rapor kataloğu DEĞİŞMEDİ (grup süzgeci mobil sözleşmede yok, katalogdan çıkarılıyor; Geciken Taksitler telefonda yine kendiliğinden açılır).
5. **Cari ekranı (Liste / Grup Özeti)**: davranış aynı; "Grupsuz / Alt Grupsuz" kuralı ortak yardımcıya taşındı (`lib/account-groups.mjs`).
6. **Mİ-1 tek numara**: Rapor Merkezi'nde taksit numarası gösteren her yer 2.5.1'de zaten `lib/plan-item-no.mjs`'te (tarama §3); bu turda kod değişmedi, grup
   süzgeçli Geciken Taksitler'de de numaranın kart penceresiyle aynı olduğu teste bağlandı (1. taksiti silinmiş kart → "1. taksit", "2. taksit").

## 2. Değişen dosyalar
- `server/lib/account-groups.mjs` (YENİ): `NO_GROUP`, `matchesGroup` (Cari ekranının kuralı), `groupTreeOf`, `accountGroupIndex` (tek SQL), `groupChoice` (doğrulama, 404 / 400).
- `server/routes/report-center.mjs`: `groupFilterOf`, `groupScope`, `groupCollectionReport` (yeni rapor); `installmentReport` → satır üreticisi `installmentRows` ayrıldı
  (`planFilter`); cari-tahsilat / geciken-taksitler / taksit-tahsilatlari süzgeci + alt başlık; `queryOf` `group`, `subgroup`; katalogda `groups`.
- `server/routes/accounts.mjs`: `rowMatches` → `matchesGroup`; `groupSummary` dışa açıldı (Rapor Merkezi kullanır).
- `server/lib/finance-report.mjs`: `presetRange` → `today`, `yesterday`, `thisWeek` (pazartesi–pazar).
- `server/lib/mobile.mjs`: mobil katalogdan `group` / `subgroup` süzülür.
- `client/assets/hof-report-center.js`: Grup / Alt Grup seçicileri, hatırlama (`hof.rc.group.v1`), `COLLECTION_PRESETS`, alt grup satırının girintisi.
- `client/assets/hof-ui.css`: `.hof-rc-sub`.
- Testler: YENİ `test/mi2d-grup-raporu-252.test.mjs`, YENİ `test/e2e/senaryo-grup-raporu-252.mjs`; beklentisi genişleyen `test/raporlar-224.test.mjs`, `test/banka-rapor-243.test.mjs`.


## 3. TARAMA tablosu (ders 10 — `git grep` ile; komşu = aynı yardımcıyı / aynı rapor işlevini kullanan her yol)
| Değişen yer | Kullanan yollar (tarama) | Denendi |
|---|---|---|
| `installmentReport` → `installmentRows` | Geciken Taksitler, Taksit Vade Listesi, yeni rapor | `raporlar-224` (iki rapor her süzgeçle, bağımsız defter), `mi2-tek-numara-251`, yeni API testi |
| `rowMatches` → `matchesGroup` (accounts.mjs) | Cari Liste, Grup Özeti, PDF / Excel, seçici araması | `mi2-grup-ozeti-251` (her süzgeç), `cari-243`, `accounts-stock`, e2e `senaryo-mi2-251`, `senaryo-cari-243` |
| `presetRange` (finance-report.mjs; yeni adlar) | Rapor Merkezi, overview (Finans), whatsapp dönem | eski adlar değişmedi; `raporlar-224`, `rapor-220`, `raporlar-209`; yeni adlar API testinde |
| Rapor kataloğu (`groups`, `presets: "collection"`, `params`) | Rapor Merkezi ekranı, mobil katalog (`lib/mobile.mjs`), e2e `run.mjs` (rapor sayısı) | `banka-rapor-243`, `raporlar-224`, `mobil-247`, e2e `run`, `senaryo-mobil-247`, yeni API testi (mobil katalog) |
| `cellHtml` / CSS `.hof-rc-sub` / Grup seçicileri | Rapor Merkezi'nin bütün raporları | Rapor Merkezi'ne dokunan 35 e2e (aşağıda) |
| Mİ-1 numara (Rapor Merkezi) | `report-center.mjs:1946` Tüm Cari Hareketleri (`numbered`), `:2716 / :2726` Taksit Tahsilatları (`planItemNumbers`), `:3222 / :3249` Geciken Taksitler + Taksit Vade Listesi (`itemNumbers`); Cari Ekstre `accounts.detail` (`numberedLines`) | 2.5.1'den beri tek kaynak; bu turda grup süzgeçli Geciken Taksitler'de ayrıca test |

## 4. Yeni / değişen testler — kırmızı nedeni + yeşil (iki TZ)
| Test | Eski kod (taban; ayrı worktree `/dev/shm/mi2d-rk/eski`) | Yeni kod |
|---|---|---|
| `test/mi2d-grup-raporu-252.test.mjs` | UTC 2/18, İstanbul 2/18 geçti (mobil katalog testi eklenmeden önceki 18'lik sürüm). KIRMIZI NEDENİ okundu: yeni rapor `404 "Rapor bulunamadı."`; süzgeçli raporlarda `group` adreste sessizce yok sayılıyor (yanıtta `query: {}`, süzgeçsiz bütün satırlar — ör. Geciken Taksitler A › 2. Sınıf'ta Bora Er satırı); katalogda rapor yok. Eskide geçen 2: ön koşul (yalnız veri kurulumu) ve yetkisiz 403 (finans yetkisi olmayan rol eski kodda da 403). | UTC 18/18 ve İstanbul 18/18 (`mi2d-yeni-api-*`, commit 13cea04); mobil testi eklenince 19/19 (UTC; komşu p2 içinde de) |
| Mobil katalog testi (19.) | mobil düzeltmesinden önceki kodda KIRMIZI: `geciken-taksitler` params `[]` beklenirken `["group","subgroup"]` (telefonda kendiliğinden açılmayı bırakırdı) | yeşil |
| `test/e2e/senaryo-grup-raporu-252.mjs` (32 denetim) | KIRMIZI, neden okundu: `waitForSelector … [data-report="grup-tahsilat-gecikme"]` 15 sn — rapor yok | 32/32 (`mi2d-e2e-yeni`) |
| `test/raporlar-224.test.mjs` (beklenti genişledi: grup seçenekleri, yeni rapor + bağımsız beklenen, boş dönemde yeni raporun dönemden bağımsız sütunları) | — | 73/73 (`mi2d-komsu-katalog`), p2'de yine yeşil |
| `test/banka-rapor-243.test.mjs` (presets: future yalnız Banka Nakit Akış; collection üç rapor) | — | yeşil |

## 5. Kabul sayıları (ELLE beklenen; sahte saat 20.10.2026; veri tabanıyla da)
- Bugün: A Grubu 7 cari / Tahsilat 1.510 (Nakit 110, POS 200, Havale / EFT 300, Çek 400, Senet 500) / Geciken 3 taksit – 500; › 1. Sınıf 4 / 610; › 2. Sınıf 2 / 900;
  › Alt Grupsuz 1 / 0; B Grubu 2 / 70 / geciken 2 – 330; C Grubu (Boş) 0; Grupsuz 5 / 80 (grubu silinen Kemal dahil) + Önceden Ödenen 300; Carisiz Taksit Kartları
  geciken 4 – 850; TOPLAM 14 cari, 9 taksit – 1.680, Tahsilat 1.660 (Nakit 200, POS 200, Havale / EFT 360, Çek 400, Senet 500), Önceden Ödenen 300.
- Dün 50, Bu Hafta 1.710, Bu Ay 1.750 (Deniz'in B'deyken aldığı 40 bugünkü grubunda A › 1. Sınıf), boş dönem 0; geciken sütunlar her dönemde 9 – 1.680.
- Silinen cari sayılmaz (B 2) → Silinenler'den geri alınınca B 3, TOPLAM 15. İki şirket: 002'nin "Z Grubu" 999'u 001'e karışmaz; 001'in grup kimliği 002'de 404.
- Toplam = satırlar: 9 dönem × 4 Cari Türü, her sayı sütunu; alt grup satırlarının toplamı = grup satırı.

### Çapraz denetim tablosu (hepsi eşit)
| Karşılaştırma | Dönemler / seçenekler |
|---|---|
| Grup raporu satırı ↔ Grup Özeti (Cari ekranı, Durum: Tümü, aynı aralık): Cari, Net Bakiye, Taksitlerden Kalan, Gecikmiş Borç, Geciken Taksit, Tahsilat + 5 yol; TOPLAM | Bugün, Dün, Bu Hafta, Bu Ay, Bu Yıl, boş |
| Grup raporu Tahsilat + Önceden Ödenen ↔ Cari Bazında Tahsilat "Toplam" | 9 dönem × 8 grup seçeneği (Tüm, A, A›1, A›2, A›Alt Grupsuz, B, C, Grupsuz) |
| Grup raporu Geciken Taksit / Tutarı ↔ Geciken Taksitler satır sayısı / Kalan | 8 grup seçeneği; parçalar + carisiz = Tüm (9 / 1.680) |
| Taksit Tahsilatları ↔ bağımsız SQL (kart hareketi + carinin bugünkü grubu) | Bugün, Bu Ay, Bu Yıl, boş × 8 seçenek; gruplar + Grupsuz + carisiz / silinmiş = Tüm |
| Grup raporu Tahsilat / Önceden Ödenen ↔ bağımsız SQL | Bugün, Bu Hafta, Bu Ay, Bu Yıl (A, B, Grupsuz) |
| `raporlar-224` bağımsız defteri ↔ yeni rapor | bütün dönemler × Cari Türü × ekran / PDF / Excel |
Gecikmiş Borç ≠ Geciken Taksit Tutarı örneği (ELLE): Ece'nin kartı 300, 1. taksit silinince taksitler 200 → Gecikmiş Borç 300 (cari kartı / Grup Özeti), Geciken Taksit Tutarı 200.

## 6. Mutant tablosu — 13 / 13 ÖLDÜ (`docs/kanit/2026-12-02/mi2d-mutasyon.log`, betik `mi2d-mutasyon-betigi.py.txt`)
M1 TOPLAM alt grupları da toplar (4 kırmızı) · M2 süzgeç silinmiş cariyi tutar (2; ilk koşuda YAŞADI → test genişletildi) · M3 Geciken Taksitler süzgeci yok (3) ·
M4 carisiz kart Grupsuz'a (3) · M5 Grupsuz kuralı ters — grubu silinmiş cari (1; ilk koşuda YAŞADI → test genişletildi) · M6 alt grup süzgeci yok (5) · M7 Taksit Tahsilatları
süzgeci yok (1) · M8 Cari Bazında Tahsilat süzgeci yok (1) · M9 geciken tutarı Ödenen'den (3) · M10 bilinmeyen grup sessizce süzgeçsiz (2) · M11 Bu Hafta pazar başlangıçlı (1) ·
M12 Cari Türü taksit sütununda yok sayılır (1) · M13 alt başlıkta grup yok (3). (Kanıt aracı bu kaydı "BELİRSİZ (özet satırı tanınmadı)" yazar — çıktı node test biçiminde değil.)

## 7. Hız — GEÇERLİ ÖLÇÜM YOK (ana oturum ölçer)
Yük çalışma boyunca 4–8 / 4 çekirdek (ders 52 sınırı 2). Yalnız KABA GÖZLEM (GEÇERSİZ — yük 4,4–4,6, `flock -s`): `docs/kanit/2026-12-02/mi2d-hiz-kaba-gozlem-GECERSIZ-yuk.txt`.
Veri: ana oturumun temiz-100k'sının kopyası + 10 grup × 3 alt grup, 600 kopya cari → 2.084 cari (1.896 gruplu), 102.295 cari satırı, 13.992 kart, 53.848 taksit.
| Yol | Taban ortanca (ms) | Yeni ortanca (ms) |
|---|---|---|
| YENİ Grup Bazında Tahsilat ve Gecikme (Bu Yıl / Bugün) | — | 1.682 / 1.570 (olay döngüsü en çok ~1,7 sn) |
| Cari Bazında Tahsilat (Bu Yıl): süzgeçsiz / grup / Grupsuz | 2.197 | 1.767 / 1.872 / 1.760 |
| Geciken Taksitler: süzgeçsiz / grup | 604 | 743 / 303 |
| Taksit Tahsilatları (Bu Yıl): süzgeçsiz / alt grup | 186 | 203 / 275 |
| Taksit Vade Listesi (Bu Ay) | 479 | 689 |
| Cari Liste (Tümü) / Grup Özeti (Bugün) | 931 / 912 | 972 / 1.337 |
Okuma: yük altında yeni rapor ~1,6–1,7 sn (bütçe ≤ 2 sn). Cari Bazında Tahsilat TABANDA da ~2,2 sn (süzgeçten bağımsız `allLedgers` yolu). Geciken Taksitler / Vade Listesi / Grup Özeti'ndeki
artışlar yük gürültüsü olabilir (o yollarda değişiklik yalnız bir işlev ayrımı ve bir koşul) — DOĞRULANMADI. Ana oturum: `flock -x <olcum.lock> bash /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/mi2d/olc.sh`
(betikteki taban kökü `/dev/shm/mi2d-rk/eski` — silindiyse ana oturumun taban kopyasına çevrilir); hazır veri `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/mi2d/veri-hazir` (288 MB; ölçümden sonra tam yolla silinebilir).

## 8. Ekran görüntüleri (bakıldı) — `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/mi2d/ekran-yeni/`
- `01-grup-raporu-bugun-masaustu.png`: 8 dönem düğmesi + tarih kutuları + Cari Türü; özet kartları (Grup 2, Cari 5, Tahsilat ₺1.570, Gecikmiş Borç ₺700, Geciken Taksit 1, Tutar ₺700);
  tablo A Grubu, `› 1. Sınıf`, `› 2. Sınıf` (girintili, tek satır), B Grubu, Grupsuz, TOPLAM. İlk koşuda alt grup adı iki satıra kırılıyordu → `white-space: nowrap`.
- `02-cari-tahsilat-a-1-sinif.png`: Cari Türü / Grup / Alt Grup aynı satırda aynı görünüm (hesaplanmış stil: 12.5px, 32px, 1px, aynı yazı ailesi — tarih kutularıyla da aynı); alt başlık "Grup: A Grubu › 1. Sınıf".
- `03-geciken-taksitler-a.png`; `04-cari-tahsilat-390px-suzgecler.png` (390 px: düğmeler sarılır, seçiciler sığar, yatay taşma yok); `05-grup-raporu-390px-tablo.png` (tablo kendi kutusunda kayar, TOPLAM görünür); `06-grup-raporu-390px-suzgecler.png`.

## 9. KULLANICIYA SORULMALI
YOK — para / kapama / defter kuralına dokunulmadı; tahsilat tanımı Cari Bazında Tahsilat ve Grup Özeti'yle aynı ortak yardımcıdan.

## 10. BAŞ MİMAR KARARI GEREKİYOR (öneri uygulandı; değiştirilebilir)
1. "Geciken Tutar" iki tanım: 2.5.1 Grup Özeti "Gecikmiş Borç"u (cari kartının; fatura / borç kaydı dahil) kullandı; görev metni "Geciken Tutar = Geciken Taksitler toplamı" istiyor; veride ayrışıyorlar
   (Ece: 300 ↔ 200). UYGULANAN: iki adlı sütun "Gecikmiş Borç" (= Grup Özeti) ve "Geciken Taksit Tutarı" (= Geciken Taksitler). Seçenek: tek sütun (öneri: kullanıcının dili "geciken taksitler" → Geciken Taksit Tutarı).
2. "Net Bakiye" adı: Rapor Merkezi'nde "Bakiye" yürüyen bakiye ya da mutlak + Durum anlamında (TOPLAM'ı boş kalır — `raporlar-224` kuralı); yeni raporda işaretli grup toplamı → "Net Bakiye" (alt başlık: artı borçlu, eksi alacaklı). Grup Özeti'nde "Bakiye" kaldı.
3. Carisiz / silinmiş carinin kartı: grup süzgeci seçiliyken (Grupsuz dahil) görünmez, yalnız Tüm Gruplar'da; yeni raporda ayrı "Carisiz Taksit Kartları" satırı (yalnız taksit sütunları).
4. Bugün / Dün / Bu Hafta düğmeleri üç tahsilat raporuna eklendi (görev metni "bugünkü dönem seçicisi"; müşterinin sorusu "bugün"); tarih kutularına dokunulmadı; ilk açılış Bu Yıl.
5. Taksit raporlarında kartın değil CARİNİN bugünkü grubu (kullanıcı metni "o grubun carilerinden"); kartın kendi grup alanı süzgeçte kullanılmaz.
6. Yeni rapor mobil listede yok, mobilde grup süzgeci yok (mobil sözleşme genişletilmedi) — istenirse ayrı küçük tur.

## 11. SONRAKİ SÜRÜME (20.11 kuralı)
- `raporlar-224` verisinde grup yok (grup kimlikli seçenekler yeni testte). Kanıt aracının mutasyon kaydını tanımaması.

## 12. DOĞRULANMADI
- Hız (§7). Windows (dosyaya dokunan yeni test yok; CI ana oturumda).
- Ece örneğindeki "kart toplamı 300, taksitler 200 → Gecikmiş Borç 300" mevcut 2.5.x davranışı; doğruluğu bu turun kapsamı dışında.

## 13. DENENMEYEN
- Tam `npm test` (ana oturum). ci.yml'nin Rapor Merkezi'ne dokunmayan e2e'leri. Eski sürüm etiketinin ürettiği VERİYLE koşu (okuma yolu, göç yok).

## 14. CI listesine eklenecek
- `test/e2e/senaryo-grup-raporu-252.mjs` — ci.yml'ye ve package.json'a EKLENMEDİ (yasak yollar). Öneri: `"test:senaryo-grup-raporu-252": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-grup-raporu-252.mjs"` + ci.yml e2e listesine `e2e-senaryo-grup-raporu-252`.

## 15. Kılavuz metni önerisi (kılavuza dokunulmadı)
**Gruba göre tahsilat ve geciken taksit:** Raporlar → Tüm Raporlar → Cari → *Grup Bazında Tahsilat ve Gecikme*. Dönemi seçin (Bugün, Dün, Bu Hafta …). Her grup bir satırdır; alt grupları
altında görünür. Bir grubun carilerini tek tek görmek için *Cari Bazında Tahsilat*, *Geciken Taksitler* ya da *Taksit Tahsilatları* raporunda **Grup** ve **Alt Grup** seçin; seçiminiz PDF ve
Excel'e de yazılır, bir dahaki açılışta hatırlanır. Carinin grubunu değiştirirseniz eski tahsilatları da yeni grubunda görünür.

## 16. KDV-7 / BKT-1 ile çakışabilecek satırlar (yeni dosyada)
- `server/routes/report-center.mjs`: 34–35 (içe aktarım), 559–653 (yeni yardımcılar, "Rapor kaydı"ndan hemen önce), 1974–1987 ve 2009 (cari-tahsilat), 2017–2027 (yeni rapor tanımı),
  2629–2633 (geciken-taksitler), 2698–2722 (taksit-tahsilatlari), 3212–3253 (installmentReport / installmentRows), 3274 (`queryOf`), 3329–3330 (katalog `groups`). KDV Özeti bölümüne DOKUNULMADI.
- `client/assets/hof-report-center.js`: 39–42 (`COLLECTION_PRESETS`, `presetsOf`), 55–60 (`presetRange`'e üç dönem — BKT-1 tarih yardımcısı burayı alırsa çakışır), 98–132 (grup yardımcıları),
  163 (`mount`), 257 (`select`), 302–303 (`paramsHtml` döngüsü — tarih kutusu satırlarının altı), 418–419 (`cellHtml`), 578–589 (`onChange`). Tarih kutusu satırlarına ve süzgeç CSS'ine dokunulmadı.
- `client/assets/hof-ui.css`: 8664–8670 (`.hof-rc-sub`).

## 17. Komşu koşuları (parça tablosu; `docs/kanit/2026-12-02/mi2d-*`)
| Parça | Kapsam | Sonuç |
|---|---|---|
| komsu-p1 (birim) | 26 dosya | 322/325 — 3 kırmızı = beklenti değişimi (katalog, presets) → düzeltildi, `komsu-katalog` 73/73 |
| komsu-p2 (birim, son kod) | 18 dosya (yeni test, mobil-247, raporlar-224, banka-rapor-243, Mİ testleri, yazım, rapor, cari, plan, yetki, lisans, platform) | 211/211 |
| e2e p1 | raporlar, mi2-251, banka-rapor-243, suzgec-cubugu-yaris, 211, uiux-a-243, ui251-gorunum | 7/7 GEÇTİ |
| e2e p2 | run (ana e2e), 213, 214, 215, 216, 217, 220, 221, 223, 224 | 10/10 GEÇTİ |
| e2e p3 | banka-210-temel, banka-210, banka-210b, c7b-kabul-250, cari-243, defter-243, ekstre-ayrinti-245 / 247, kasa-acilis-uyari-250 | 9/9 GEÇTİ |
| e2e p4 | kdv-devreden / donemi / mahsup-sonrasi / zincir, mobil-247, pos-220, supheli-230, tahsile-ver-220, ui-ux-217, uiux-ui11-244 | 10/10 GEÇTİ |
Rapor Merkezi'ne dokunan bütün 35 e2e (`git grep "hof-rc|report-center|data-report="`) + yeni senaryo yeşil; eksik / yarım parça yok.

## 18. Ana oturumun yeniden koşacağı komutlar
- `HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC node --test test/mi2d-grup-raporu-252.test.mjs` ve `TZ=Europe/Istanbul` (19/19); eski kodun ayrı kopyasında yalnız yeni test → kırmızı (rapor yok, süzgeç yok sayılıyor).
- `PLAYWRIGHT_BROWSERS_PATH=<pw-1194> node test/e2e/senaryo-grup-raporu-252.mjs` (32/32); eski: `DEPO=<eski kök> node <eski köke kopyalanmış senaryo>` → rapor yok kırmızısı.
- `node --test test/raporlar-224.test.mjs test/banka-rapor-243.test.mjs test/mobil-247.test.mjs test/mi2-grup-ozeti-251.test.mjs`.
- Mutasyon: `python3 -I docs/kanit/2026-12-02/mi2d-mutasyon-betigi.py.txt <kodun hafif kopyası>` (13/13). Hız: §7.
