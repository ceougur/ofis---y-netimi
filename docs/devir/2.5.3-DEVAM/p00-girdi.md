# P00 — Belge yolları ve kanıt aracı — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/girdi-uret.py)

## 1. Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190

### C.0 Her pakette ortak kurallar (görev metnine AYNEN)
- AJAN KOŞAR, yalnız: değişen alanın testleri; eski kodda kırmızı (ders 7; eski kod AYRI kopyada — ders 23 / 51); para çekirdeğinde 3–5 mutant.
- AJANA VERİLMEZ (ana oturum / CI): tam `npm test`, uçtan uca yığını, komşu taraması, ikinci saat diliminde geniş koşu, tohum / mutabakat,
  kâhin karşılaştırması, gerçek veri, hız ölçümü.
- ANA YANIT ≤ 90 dk: düzeltme + çekirdek testler + eski kod kırmızısı commit'lenip yedek dalına (`claude/ajan-253-<ad>`) gönderilir; ana oturum o
  commit'ten yeniden koşuya paralel başlar; kalan maddeler süre hedefiyle; gerekince "bitir ve raporla" (ders 46).
- Model / efor: kuruluş modeli sınıfı, efor high (BM-SORU-45); worktree yalıtımı; her tur yeni ajan (ders 46).
- Ders 5 / 40: kâhin ve program aynı elden kural almaz — beklenen sayı kullanıcı kararından, 2.5.1'in (v2.5.1 = 2525b2f98) ya da 2.5.2'nin gerçek
  kodundan ya da kodu görmeyen kâhinden.

## 2. Planın paket bölümü — docs/devir/2.5.3-PLAN-TASLAK.md satır 194–204

**P00 — Belge yolları ve kanıt aracı** (Dalga 0; kod, küçük)
- Amaç: 2.5.3 iş listelerini CI dışına almak ve kanıt aracının iki açığını kapatmak.
- B: (Dalga 0 hazırlığı) + 234, 265, 195, 218, 182 (a), 190 (a); 139d'den yalnız yayın kapısı git değişkenleri (hâlâ açıksa).
- Alan: `tools/kanit.mjs` (BELGE_YOLLARI += `docs/2.5.3-IS-LISTESI.md`, `docs/2.5.3-IS-LISTESI-KAYIT.md`; ata araması; TAP "# SKIP" grubu),
  `.github/workflows/ci.yml` paths-ignore, `test/kanit-araci.test.mjs` liste aynılığı, `test/ci-kapi-listesi*`, komşu listesi üreticisi, test
  geçici klasör yardımcısı (dosya adı DOĞRULANMADI).
- Beklenen: liste aynılığı testinin kendisi; atlanan grup için v2.5.1 git'siz kopya örneği (B 265: 75 → 73, "atlanan 0" yanlış).
- Ajan: kendi testleri + eski kodda kırmızı (atlanan grup, 31 ardışık belge commit'i kurgusu). Ders 49 (yaml ayrıştır), 58 (kaynak tarayıcılar),
  48 (geçici klasör silme dosyaya dokunur → aynı gün çalışma dalına, CI Windows görür).
- Ana yanıt ≤ 60 dk; toplam 2–4 saat.
- Bağımlılık: yok. Çakışma: yok (yalnız araç / CI / test altyapısı).

## 2. Planın paket bölümü — docs/devir/2.5.3-PLAN-TASLAK.md satır 362–366

### Dalga 0 hazırlığı (ana oturum, kod işinden önce)
1. 2.5.2 PR'ı birleşir, CLAUDE.md Açık iş 2.5.3'e geçer, kullanıcı bu planı onaylar (F yanıtları).
2. `docs/2.5.3-IS-LISTESI.md` + `-KAYIT.md` açılır; BELGE_YOLLARI'na girişi P00 ile (tools/kanit.mjs + ci.yml paths-ignore +
   test/kanit-araci.test.mjs liste aynılığı — CI'ye giren kod işi; o commit'e kadar iş listesi commit'leri CI koşturur).
3. Taban etiketleri (`t253-*`), ortam denetimi, görev metinleri Write ile (ders 56), gönderimden önce okunur.

## 3. Çakışma tablosu — docs/devir/2.5.3-PLAN-TASLAK.md satır 347–360 (bilgi için; başka paketin dosyasına dokunma)

### Çakışma tablosu (aynı dosya → aynı anda koşmaz)
| Dosya / alan | Paketler |
|---|---|
| `server/routes/invoices.mjs` (kart kurma, Kapatanlar) | P0, P1, G1, GÖ-1 |
| `server/lib/migrations.mjs` (göç numarası ana oturumdan) | P1, P6b, GÖ-1 |
| `server/routes/ledger.mjs` | P0, P3b, GÖ-1 |
| `server/lib/devir/preflight.mjs`, `iletiler.mjs` | P2, P3b (kilit iletisi devir sözlüğündeyse — DOĞRULANMADI), GÖ-1 (S-PG-9) |
| `server/lib/devir/renew.mjs`, `apply.mjs`, `report.mjs` | P2 (renew), P4a (üçü), P3a (report), P5b (apply) |
| `server/routes/tax.mjs`, `client/assets/hof-tax.js` | P2, P9 |
| `server/routes/report-center.mjs` | P4b, P6a, P10, GÖ-1 |
| `server/routes/doubtful.mjs` | P7, P11 |
| `server/routes/accounts.mjs`, `client/assets/hof-accounts.js` | P4b (silme denetimi), G1, P11, GK1, GÖ-1, GÖ-2 |
| `tools/kanit.mjs`, `ci.yml`, kaynak tarayıcı testler | P00 (yalnız) |
| kâhin dizinleri (`test/bagimsiz/**`) | KB-1, KB-2, KB-GÖ (ayrı alt dizinler; ana oturum sırayla birleştirir) |

## 4. Maddelerin — docs/2.5.2-IS-LISTESI.md B bölümü (satır numarasıyla)

### B 234
- [2.5.3'E (20.11 kuralı) — iç iş] `tools/kanit.mjs ci`: yalnız belge commit'lerinde ata araması 30 adımla sınırlı — 30'dan fazla ardışık yalnız belge commit'inden sonra hüküm 'BELİRSİZ' (11.12.2026 03:22 ortam alarmında görüldü; ata d87eea1ed elle bulundu, CI #1171 yeşil). Program değişmez; son adayın kod gönderiminde kendiliğinden kalkar.

### B 265
- [2.5.3'E — 20.11 kuralı; ana oturum mutant koşusunda görüldü (D BM-UD4586E-MUT)] Kanıt aracının 'atlanan' denetimi grup (describe) düzeyinde atlamayı görmüyor: node özetinin '# skipped' satırı atlanan grubun testlerini saymıyor, araç '0 atlanan' yazıyor (git'siz kopyada v2.5.1 karşılaştırma grupları atlandığında 75 → 73 test, 'atlanan 0'). CI etiketleri çektiği için CI'de etkisi yok; araç TAP'taki '# SKIP' grup satırlarını da saymalı (ders 2).

### B 195
- S-DISK-3 (04.12.2026; D BM-SORU-5; 20.11 kuralı — test düzeni, programı / kullanıcıyı etkilemez): testler geçici klasörlerini (/tmp altında 'destekofis-test-…') koşu sonunda kaldırmıyor; 04.12'de ~10.090 klasör / ~7,5 GB birikmişti (son 6 saatte 1.682 yeni). Yapılacak: test yardımcısı geçici klasörünü kapanışta siler (başarısız koşuda inceleme için bırakma seçeneğiyle); CI'de de aynı.

### B 218
- [2.5.3 — test düzeni; D BM-KOMSU2-BRL (01:11 UTC)] Komşu listesi üreticisi yalnız *.test.mjs dosyalarını almalı: birleşik ağacın komşu listesine 26 test olmayan betik girdi (elle denetim, üretici, mutasyon koşucusu); sekizi kırmızı verdi, üreticiler sınama ağacına yazdı (ağaç HEAD'e döndürüldü).

### B 182
- (03.12.2026 02:47 UTC; kilit birleşiminin dar kontrolü — yalnız test aracı / sürücü iç bakımı; 20.11 kuralı) (a) ci-kapi-listesi testi package.json betiğini ve senaryo dosyasının varlığını denetlemiyor: bir senaryo ci.yml adımından VE --beklenen listesinden birlikte silinince (ya da yalnız package.json'dan) yeşil kalıyor; (b) sürücüdeki OLC-R7-SAAT-K-SONRASI susturması C4'ün bütün alanlarını değer sabitlemeden susturuyor — değer sabitlemeli yapılmalı; (c) sürücüde R-S-K3-1/s137d netleşme sınıfı S-T2-1 = B'ye ait olabilir (DOĞRULANMADI) → SONRAKİ SÜRÜME.

### B 190
- KİLİT 4a DAR KONTROLÜ (03.12.2026 14:51 UTC; 2.5.1'E / 20.11 kuralı — programı ve kullanıcıyı etkilemez; D BM-DKK4A-1 (5)): (a) ci-kapi-listesi testi ci.yml'den adım ve kapı listesindeki ad BİRLİKTE silinince ya da package.json betiği silinince yeşil kalıyor (bilinen varlık denetimi açığı); (b) uçtan uca senaryoda 'kilit = fiş günü' sınırı (ters kayıt engelinin <= ↔ < ayrımı) sınanmıyor; (c) kilit 4a birim testinin iki fişli son kısmında koşullu beklenti ('pasif değilse') beklentiyi yumuşatıyor; (d) başka türde bir hata gelince Dönem Kilidi kartında eski ret yazısı kalabilir (görünüm; DOĞRULANMADI); (e) eski kilit yolu test yardımcısındaki ret beklentisi ürünle aynı elden (kâhin sayılmaz).

### B 139
- 04.12.2026 17:42 UTC (kullanıcı kararı S-KAPSAM-1 = A, D BM-SORU-12): Hız: rapor yavaşlıkları (A 21 — Taksit Tahsilatları, Tüm Cari Hareketleri, Değersiz Yaz / Silinenler'den geri yükleme; yapısal hız H — devir ön izlemesinin hızı (A 20) HARİÇ, o 2.5.2'de), Küçük düzeltmeler K1–K5 (A 23; 2.5.1 plan taslağı §4), İç işler İ (A 24; §5) ve 2.5.1 B listesinin kalanı (aşağıda; KESME ÇİZGİSİ 2. adımı) — 2.5.2'den çıktı; teslim notunun BİLİNEN SINIRLAR'ına (üçü de 2.5.1'de kullanıcının yaşadığıyla aynı; yeni bozulma değil).

## 5. İlgili soru / karar kayıtları — docs/2.5.2-IS-LISTESI.md C ve D bölümleri (satır numarasıyla)

### Satır 315
- S-DISK-3 (SORULACAK 04.12.2026 06:03 UTC; SORULDU 04.12.2026 ~06:15 UTC — turun son iletisinde; YANITLANDI 04.12.2026 06:18 UTC = A (öneri; kullanıcı AYNEN: "önerini uygula" — D BM-SORU-5); işletim kararı, para kuralı değil): kök diskte boş yer 4,9 GB (5 GB kuralının altında). /tmp altında testlerin geride bıraktığı ~10.090 geçici test klasörü ~7,5 GB tutuyor (1.886'sı 24 saatten eski; son 6 saatte 1.682 yeni — koşular geçici dosyayı diske yazıyor). A (öneri): 24 saatten eski olanlar, hiçbir sürecin açık tutmadığı denetlenerek, ad listesi dosyaya yazılıp OKUNDUKTAN sonra tek tek TAM yollarıyla silinir; kâhin ham çıktıları ve 2.5.1 teslim klasörleri KALIR; bundan sonra ana oturumun ve ajanların koşuları geçici dosyayı belleğe yazar (TMPDIR=/dev/shm/...); testlerin artık bırakması 2.5.2 B'ye (test düzeni — 20.11 kuralı). B: silinmez; yeni ajanlar diskte yalıtılmış kopya açamaz, bellekte çalışır. Yaygın programlarda nasıl: konu dışı (geliştirme ortamı).

### Satır 472
- KULLANICI KARARI 04.12.2026 06:18 UTC — BM-SORU-5 (kullanıcı AYNEN: "önerini uygula"; işletim kararı, para kuralı değil — 5 dk yetkisi KULLANILMADI; o an C'de açık TEK soru vardı, S-DISK-3, SORULDU durumundaydı (~06:15 UTC turun son iletisi)): S-DISK-3 = A. UYGULANDI (06:19 UTC): /tmp altında 24 saatten eski 'destekofis-test-…' klasörleri listelendi (1.886); hiçbir sürecin çalışma dizini / açık dosyası / eşlenmiş dosyası bunların altında değil (0) ve hiçbirinin içinde son 24 saatte değişen dosya yok (0); liste dosyaya yazılıp okundu (ad deseni hepsinde tam; örnekler 'backups' alt klasörlü test artıkları), toplam 1,01 GB; her biri listedeki TAM yoluyla tek tek silindi — silinen 1.886, hata 0. Disk boş 5,9 → 6,9 GB. KALAN: 24 saatten genç ~8.200 klasör (bugün ve dün süren koşuların; yarın aynı ölçütle yeniden bakılır — her silme yine listeyle). Kâhin ham çıktıları ve 2.5.1 teslim klasörleri DOKUNULMADI. Bundan sonra ana oturumun ve ajanların koşuları geçici dosyayı belleğe yazar (TMPDIR=/dev/shm/…; ana oturumun koşucuları ve DY1 zaten böyle) — sonraki ajan görev metinlerinin ortak bölümüne girer. Testlerin artık bırakması iş listesi B'de (20.11 kuralı).

### Satır 640
- 11.12.2026 01:11 UTC — BM-KOMSU2-BRL (ana oturum; birleşik ağaç 7244baf60 KOMŞU TARAMASI İSTANBUL — SONUÇ; kullanıcıya gösterilir; para / kapama kuralı DEĞİL): komşu-1 (p00 1.376 / 1.376, p01 1.216 / 1.216) GEÇTİ; komşu-2 kapsayıcı yeniden başladıktan sonra 00:28–00:52 UTC: p02 1.495 / 1.499, p03 1.546 / 1.550 — 8 kırmızının HEPSİ test olmayan betikler (komşu listesinin 586 girişinin 26'sı *.test.mjs değil): test/excel-denetim/{denetim, ekran-hafta, rapor-al, saldiri}.mjs (elle denetim betikleri; calisma/canli/durum.json ya da veri/islemler.json yok — ENOENT), test/r2-249/{cesit-hazirla, mutasyon, sql-suzme-deneme}.mjs (bağımsız değişken bekleyen betikler — ERR_INVALID_ARG_TYPE), test/tyk-mutasyon-250.mjs (mutasyon koşucusu; yanlış kipte her mutant 'tests 0'); nedenler okundu (ders 38). Listedeki bütün *.test.mjs dosyaları GEÇTİ. YAN ETKİ: üretici betikler sınama ağacına yazdı — test/fixtures/surum-2.0.26-iade/fikstur.json (00:34:01) ve test/fixtures/surum-2.0.26-onarim-250/fikstur.json (00:34:08; test/guvenilirlik/iade-onarim-veri.mjs, p02), docs/2.0.17-MALI-MUSAVIR-TESTI.md (00:42; test/mali-musavir-217.mjs, p03) ve test/fixtures/surum-nesneler/ altında 4 yeni .br — fark özeti ana yedek dalında (yedek-ana/d2/birlesik/komsu2-yan-etki, 526582177); ağaç HEAD'e döndürüldü, 4 dosya tam yolla silindi, git status temiz (e2e / d3 bu ağaçta koşmadan önce). Bu fikstürü okuyan tek test (test/iade-210-onarim.test.mjs, aynı parçada üreticiden sonra sırada) İstanbul'da HEAD fikstürüyle yeniden koşuldu: 5 / 5 GEÇTİ (kanıt aracı, aynı commit). Komşu listesi üreticisi yalnız *.test.mjs almalı → 2.5.3 (B; test düzeni — öz eleştiri (2): yeni koşu açılmaz).

### Satır 306
- S-DKK4A-1 (SORULACAK 03.12.2026 14:51 UTC; SORULDU 03.12.2026 ~14:51 UTC turunun son iletisinde (seçenekler + öneri); saat başı raporun (14:55) son iletisinde yinelendi; YANITLANDI 03.12.2026 14:55 UTC = A (öneri) — kullanıcı AYNEN: "önerini uygula," (D KULLANICI KARARI S-DKK4A-1); FREN SORUSU — ders 46 / 53 (c): kilit ailesinde iki dar kontrol ÜST ÜSTE gerileme verdi (BM-KLDK-0 BULGU 1 YÜKSEK GERİLEME → KİLİT TUR 4a → KİLİT 4a dar kontrolü DÜŞÜK-1 GERİLEME); 'nasıl ilerleyelim' sorusu BEKLENİR, 5 dk yetkisi ve 'önerini uygula' kuralı UYGULANMAZ; D BM-DKK4A-1): nasıl ilerleyelim? A (ÖNERİ): KİLİT TUR 4b (temiz bağlamlı yeni ajan) planlanan maddelerle (S-KLDK-2, S-K3-1, S-KS35-2 = A, S-KS35-6 = A, BM-K4A-2) birlikte DÜŞÜK-1 + DÜŞÜK-2'yi de düzeltir; ret iletisi ve ekran ipucu TEK yerde, sunucuda kilidin ŞİMDİKİ yerinden hesaplanır (ileri adım yok, 'en erken' yalnız geri yönde); TEK BİR TABLO TESTİ bütün kilit yerlerini (iki fişin önünde / arasında / ardında / fiş gününde) × bir ve iki etkin fiş × iki TZ × 2.5.1'in gerçek koduyla üretilmiş veride dener — bu ailenin uç durumları tek tek değil topluca kapanır; dar kontrol aynı tabloyu bağımsız kurar. B: 4b'den önce kodu görmeyen bir ajan bu tablonun beklenen adımlarını kararlardan yazar (ayrı kâhin), 4b ona karşı kodlanır — bir ajan turu ve ~1–2 saat daha. C: uç durum böyle kalsın (BİLİNEN SINIR) — DÜŞÜK-1 ve DÜŞÜK-2 düzeltilmez (yol çalışıyor, defter tutuyor; yalnız ileti / ipucu yanıltıcı), 4b yalnız planlanan maddelerle.

### Satır 447
- BAŞ MİMAR KARARI 03.12.2026 14:51 UTC — BM-DKK4A-1 (KİLİT 4a TEK DAR KONTROLÜ — fark t252-k4a-oncesi..t252-k4a-birlesim, docs dışı; görev metni docs/devir/2.5.2-DEVAM/dk-k4a-istem.txt; ajan raporu 03.12 ~14:55 UTC; ajanın betikleri / ham çıktısı not defteri dk-k4a/, 2.5.1'in gerçek koduyla üretilmiş veri /dev/shm/dk-k4a-veri251 (S1–S4) ve /dev/shm/dk-k4a-veri251b (S5, S6); kullanıcıya gösterilir, değiştirebilir): SONUÇ YÜKSEK / ORTA YOK. ANA OTURUM YENİDEN ÜRETTİ (ajanın sondası; iki kod: çalışma dalı — kodu t252-k4a-birlesim ile aynı — ve eski kod t252-k4a-oncesi = a0f4ce26d ayrı seyrek kopyada /dev/shm/k4a-oncesi-ana; iki TZ; ham çıktı not defteri ana-dkk4a/): DÜŞÜK-1 BİREBİR — S6 (F1 01.01.2026 22.300, F2 01.11.2025 1.100, kilit 15.10.2025), 30.09.2025'e geri alma: yeni kodda 409 ve DÖRT adım — (2) '31.10.2025 yazıp Kilitle (fişin düzelttiği gün; fiş yerinde kalır)' kilidi İLERİ aldırır, gereksiz; ileti ayrıca 'Kilit, fişler yerinde kalarak en erken 31.12.2025 gününe geri alınabilir' diyor — kilit zaten 15.10.2025'te, 31.12.2025 ileri yöndür (BM-K4A-2'nin kart yazısı hatası PUT ret iletisinde de); eski kodda 409 ve İKİ adım (ters kaydet, sonra 30.09.2025), doğru. İki TZ aynı. DÜŞÜK-2 BİREBİR — S5 (F1 01.01.2026, F2 01.11.2025, kilit 31.03.2026): 31.12.2025'e 200; ekran ipucu F2 için '31.10.2025 yazıp Kilitle' (istemcide fiş başına, öteki etkin fişi saymıyor) → 31.10.2025'e kilit 409 (F1 etkin); ret iletisinin tam yolu (31.12 → F1 ters → 31.10 → F2 ters → 30.09 → öneri fişi) 200'lerle yürüyor ve 1–5 sınıfı fark sonunda boş — çıkışsız değil. Eski kodda bütün geri almalar 409. KARAR: (1) İKİ BULGU DA kullanıcının gördüğü ileti / ipucu — programı etkiler (20.11 kuralı dışında); DÜŞÜK-1 GERİLEME (2.5.1'den gelen iki fişli veride ileti kötüleşti; yol çalışıyor, defter tutuyor). (2) FREN — kilit ailesinde iki dar kontrol ÜST ÜSTE gerileme (BM-KLDK-0 BULGU 1 YÜKSEK GERİLEME; şimdi DÜŞÜK-1) → ders 46 / 53 (c) gereği 'nasıl ilerleyelim' sorusu S-DKK4A-1 SORULDU; yanıt BEKLENİR (5 dk yetkisi ve 'önerini uygula' kuralı UYGULANMAZ); KİLİT TUR 4b görev metni yanıta göre yazılır, ajan yanıta kadar BAŞLAMAZ. (3) Ajanın baş mimar yorumu değerlendirmeleri KABUL: (a) BM-K4A-2 düzeltmesi istemcide değil sunucudaki ret iletisi / kart hesabında, testine PUT ret iletisi girer; (b) hız: kart okuma ve ret yanıtı 100 bin veride önce / sonra ms altı fark, kötüleşme yok (özel kilit, yük 1,26–1,72; ölçüm ajanın — ana oturumun kendi hız kabulü BM-K4A-1 EK'te, bu ek bilgi); (c) ters kayıt fişin kendi tarihiyle, onay metni tutarlı; (d) eski mutantlar (M7, M8, M9, M11, N7) yeni kodda 5 / 5 yakalanıyor. (4) Doğrulananlar (S1, S2, S3, S5 iki TZ; CI / yayın / npm listeleri; çağıranlar) ajanın raporunda; DOĞRULANMADI / DENENMEYEN: e2e'yi ajan koşmadı (ana oturum koştu), R1–R9 yeniden koşulmadı (ana oturum 14 / 14), eşzamanlı iki kullanıcı yalnız kod okumasıyla, yedekten geri yükleme ayrıca koşulmadı. (5) SONRAKİ SÜRÜME beş test / araç maddesi → B. (6) KİLİT 4a için kalan: CI #1148 Windows ×2 + uçtan uca (izleyici sürüyor); yeşil görülünce BAĞIMLILIK 8'in 4a kısmı çizilir. Ajan ağacı (temiz, commit yok) silinir; 2.5.1 verisi (~19 MB) 4b için SAKLANIR.

### Satır 834
- BM-UD4586E-MUT (11.12.2026 14:08 UTC; ana oturum bağımsız mutant yeniden koşusu — KANIT KURALI 3 / ders 7, 16): ajanın yedi mutantı (tanımlar f7beac70c:docs/kanit/2026-12-11/ud4586e-mutantlar.py.txt) kanıt klasörü dışlanmış arşiv kopyalarında (her biri ~119 MB; ilk denemede kanıt klasörü dahil kopyalar diski doldurmaya başladı — kendi işim durduruldu, kopyalar tam yoluyla silindi), beş test dosyası (ud4586e + ud4586d + ud4586b + ud4586c + tyk-birlesik8), UTC, tek eşzamanlılık; 13:52–14:02 UTC. SONUÇ: m0 (mutasyonsuz denetim) 73/73 GEÇTİ; m1 68/73 (5 kırmızı), m2 69/73 (4), m3 72/73 (1), m4 72/73 (1), m5 71/73 (2), m6 72/73 (1), m7 69/73 (4) — YEDİSİ DE ÖLDÜ; kırmızı sayıları ajanın 20 testlik koşusuyla BİREBİR aynı; kırmızı testler ud4586e'nin 'kilit kalkınca kesilen taksitler kaydedilir ... AYNI taksitlere geri yazılır' (m1–m4) ve 'K8 ve kartın kendi hesabı kilitli hâlde 2.5.1'deki gibi' (m5–m7) grupları. 73 ↔ 75 AÇIKLANDI (ders 2 / 4): git'siz arşiv kopyasında v2.5.1 etiketini isteyen iki grup — ud4586b'nin '(g5) 2.5.1'in yazdığı işaretsiz iade (B2)' ve 'İŞ 2 KALAN: (k) 2.5.1 verisi + 2.5.2'de yazılan açığı aşan iade' — grup düzeyinde atlanıyor ('# SKIP v2.5.1 etiketi yok'); node özeti grup atlamasını '# skipped'a saymıyor, kanıt aracı '0 atlanan' yazdı (araç kör noktası → B listesi 2.5.3; CI'de fetch-depth 0 + fetch-tags true olduğundan iki grup CI'de koşar; ana oturumun worktree yeniden koşusu 75/75). Mutant hükmü bu iki grup olmadan da geçerli (yakalayan testler v2.5.1 gerektirmeyen gruplarda). Kanıt: ana yedek dalı yedek-ana/d2/ud4586e-yk/mut/ (m0–m7 .out + kanıt json + ozet.txt; 284884ee3 + bu kayıtla gönderilen son satırlar). Arşiv kopyaları (/root/destek-ortam/ana-yk/mut-ud4586e) kanıt gönderildikten sonra tam yoluyla silinir.

### Satır 326
- S-KAPSAM-1 (SORULACAK 04.12.2026 17:37 UTC; SORULDU 04.12.2026 17:37 UTC — turun son iletisinde, öneriyle; YANITLANDI 04.12.2026 17:42 UTC = A (kullanıcı AYNEN: "önerini uygula," — D BM-SORU-12); BM-SORU-11 (c)'nin açık bıraktığı kapsam sorusu — para / defter kuralı DEĞİL, sürüm kapsamı): A 21 (Hız: rapor yavaşlıkları — Taksit Tahsilatları, Tüm Cari Hareketleri, Değersiz Yaz / Silinenler; 2.5.1'de de aynı, ölçülmüş), A 23 (K1–K5 küçük ürün düzeltmeleri — taksit / cari görünümü, muhasebe görünümü DÜŞÜK'leri, 409 iletileri, WhatsApp küçükleri, POS / stok küçükleri) ve A 24 (İ iç işler — programı / kullanıcıyı etkilemeyen bakım) de sonraki sürüme mi? A (ÖNERİ): üçü de sonraki sürüme — 2.5.2 = devir zinciri (D4a TUR 12, D4c TUR 2, D5 TUR 1–2) + Kilit 4b-2 + devir ön izleme hızı (A 20) + kâhin bakımının devir / POS / kilit kısmı + BKT-2 / BKT-3 kapanışı + yayın kapısı; gerekçe: devir 1 Şubat sınırına yetişmeli, kalan kullanım hakkı devir zincirine; üçü de bugün 2.5.1'de kullanıcının yaşadığıyla aynı (yeni bozulma değil), teslim notunun BİLİNEN SINIRLAR'ına yazılır. B: yalnız K1–K5 kalsın (tek birleşik tur + tek dar kontrol; kullanıcının gördüğü küçük düzeltmeler), 21 ve 24 sonraki sürüme — bir ajan turu + dar kontrol + yeniden koşu ekler, yayını birkaç gün öteleyebilir. C: üçü de 2.5.2'de kalsın (bugünkü plan; KESME ÇİZGİSİ sırası aynen). KOD: yanıta kadar hiçbiri başlamaz (zaten devir zincirinin arkasında).

### Satır 498
- KULLANICI KARARI 04.12.2026 17:42 UTC — BM-SORU-12 (kullanıcı AYNEN: "önerini uygula," — S-KAPSAM-1'e yanıt; soru 17:37 UTC turun son iletisinde öneriyle soruldu): S-KAPSAM-1 = A. (a) SONRAKİ SÜRÜME: A 21 (rapor yavaşlıkları — Taksit Tahsilatları, Tüm Cari Hareketleri, Değersiz Yaz / Silinenler'den geri yükleme) ile yapısal hız H (devir ön izlemesinin hızı — A 20 — HARİÇ, o 2.5.2'de kalır), A 23 (K1–K5; 2.5.1 plan taslağı §4) ve A 24 (İ iç işler; §5). (b) BAŞ MİMAR YORUMU (kullanıcıya gösterilir; değiştirebilir): KESME ÇİZGİSİ'nin 1–3. adımları birlikte uygulanmış sayılır — 2.5.1 B listesinin kalanı da (2. adım, K1–K5 ile aynı adım) sonraki sürüme; 20.11 kuralının 'o dosyaya zaten dokunan turda yapılır' kolaylığı 2.5.2'de UYGULANMAZ: devir / kilit / kâhin turlarının görev metinlerine B / K / H / İ maddesi EKLENMEZ (bir tur aynı satırı zaten değiştirip maddeyi kendiliğinden kapatırsa yalnız kayda geçer, ayrı iş yapılmaz). Çalışan iki ajanın (D4a TUR 12, D5 TUR 1) görev metinlerinde bu işler iş olarak YOK (ana oturum taradı: K1–K5 / H yalnız sıra kuralı ve BM-SORU-11 alıntısında geçiyor) → onlara ileti GÖNDERİLMEZ. (c) 2.5.2 KAPSAMI (son hâli): devir zinciri (D4a TUR 6–11 birleşimi + TUR 12, D4c TUR 2 — Devri Yenile dahil, D5 TUR 1–2), Kilit 4b-2 (+ ana oturumun kilit sondası, BM-DKK4B1-1 (3)), devir ön izlemesi hızı (A 20), kâhin toplu bakımının devir / POS / kilit kısmı (A 16'nın Gider Ödemesi dışı), BKT-2 / BKT-3 kapanışı (A 26; TUR 11'in İş R'si ile), BM-CI-3 kapanışı, yayın kapısı (A 25). (d) TESLİM NOTU: BİLİNEN SINIRLAR'a — rapor yavaşlıkları (2.5.1'de ölçülen süreleriyle), K1–K5'in listesi, iç işlerin kullanıcıyı etkilemediği. (e) AJAN YERİ: A 21 / 23 / 24 yer beklemiyordu, çıkmaları çalışan ajanları etkilemez; boşalan yerin sırası: devir zinciri (D4c TUR 2 TUR 12'den sonra, D5 TUR 2 ikisinden sonra), Kilit 4b-2 (TUR 6–11 birleşiminden sonra), kâhin toplu bakımı (devir / POS / kilit kısmı).

## 6. Ek — docs/devir/2.5.1-PLAN-TASLAK.md satır 124–135 (B 139'un iç işleri (2.5.1 plan §5) — yalnız 'yayın kapısının git ortam değişkenlerini temizlemesi' senin işin)

## 5. HIZ ve İÇ İŞLER

- **H Yapısal hız [H]** (yalnız ölçümle gerekçesi olan; ders 47, 53): tek borç sırasında yalnız değişen carinin yeniden kurulması ("kirli küme"); açılışta cari
  alanında sapma olan veride her yazımın tam kapıya düşmesi (S113); büyük veride iki yönetici ekranı (S173); iptal / silmede ucuz ön denetim; dondurma sürerken
  kapanışın beklemesi; donmuş kart okuması; cari kartı açılış okuması; sayı biçimleyicinin her çağrıda yeniden kurulması.
- **İ İç işler** (programı / kullanıcıyı ETKİLEMEYEN; 20.11 "2.5.1'E BIRAK" kuralıyla biriken): kâhin bakımları (cari kâhini rastgele üretici ekleri, çekli kol
  S256, önceki günün bağlı tahsilat payı, senaryo indirgeyici), muhasebe sürücüsünün sınıflama ve araç bakımı, defter kâhini ve mobil yazma kâhininin öz testleri,
  mutasyon aracındaki bayat mutant metinleri, dar kontrollerin yaşayan mutantları / eksik testleri, test yarışları (zorla üretilip düzeltilecek dört beş senaryo),
  ekran yürüyüşü betiğinin CI senaryosuna çevrilmesi, kâhin README'lerinin bölünmesi, yayın kapısının git ortam değişkenlerini temizlemesi, efor tavanının mali
  müşavir ajan tanımına yazılması, ölçüm aracı nüansları, fikstür boyutu, WhatsApp test borçları ve 100 gönderim ölçümü, kanıt kopyaları.
  ÖNERİ: iç işlerden yalnız (a) yayın kapısını ya da deviri etkileyenler ve (b) o sürümde zaten dokunulan dosyadakiler yapılır; kalanı listede durur, tur açmaz.

