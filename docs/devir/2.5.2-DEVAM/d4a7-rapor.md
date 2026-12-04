# D4a TUR 7 — rapor (devir yeri; taban `t252-d4a7-taban` = `d30be786e`)

Yazan: D4a TUR 7 ajanı, 03.12.2026. Tasarım ve yeniden üretim: `docs/devir/2.5.2-DEVAM/d4a7-tasarim.md` (İş 0, koddan önce commit edildi). Kanıtlar `docs/kanit/2026-12-03/d4a7-*`.
Yedek dalı `claude/ajan-252-d4a7` (her commit'ten sonra gönderildi). TASLAK — bölümler tamamlandıkça commit edilir; 'SÜREN KOŞU' satırı en altta.

## 0. KESİNTİDEN SONRA (devam ajanı, 04.12.2026 ~00:30 UTC)

İlk ajan 04.12.2026 ~00:13 UTC'de kapsayıcı yenilenince kesildi; dal ucu `d3d5a0762` (`claude/ajan-252-d4a7` = `t252-d4a7-kesik`). Devam ajanı ağacını bu uca kurdu (`git log -1` = d3d5a0762 doğrulandı). `git diff --stat 1b8cedd14 d3d5a0762 -- server client test` BOŞ (sonraki commit'ler yalnız kanıt / rapor). Durumlar koddan, git günlüğünden ve kanıt dosyalarından okundu:

| İş / Kabul | Durum | Commit / kanıt | Not |
|---|---|---|---|
| İş 0 (a) 100 bin sınıf tabanda | BİTTİ | 30a5834e6 (tasarım), ce27689b8 (`d4a7-sinif/sinif-taban-*`) | iki TZ; TUR 6 §12 ile aynı |
| İş 0 (b) 'bekleyen' çelişkisi | BİTTİ | 30a5834e6 (`d4a7-tasarim.md` 0 (b)) | kalan yol: ÇEKLE Kapatılacak Fatura |
| İş 0 (c) altı alt madde yeniden üretim | BİTTİ | 30a5834e6 | (a) zaten doğru; (b)–(f) kök neden |
| İş 0 (d) evrak numarası | BİTTİ | 30a5834e6 | |
| İş 0 (e) nasıl bozulur | BİTTİ | 30a5834e6 | |
| İş 1 (a) Ödeme Sözü | BİTTİ (kod YOK — taban doğru; koruma testi) | 30a5834e6, ed5f30c92 | |
| İş 1 (b) POS 108.NN açılışı | YARIM — ön izlemede DURDURUR (f2bd2f3b3); asıl açılış dosya sınırı dışı | f2bd2f3b3, edc409a80 | BM-D4A7-1 (§12) — SONRAKİ DEVİR TURUNA |
| İş 1 (c) BM-K2-1 | BİTTİ | f2bd2f3b3 | |
| İş 1 (d) ters kayıt ön izlemede | BİTTİ | f2bd2f3b3 | |
| İş 1 (e) bankaya geçmemiş POS | YARIM — (b) ile aynı (neden ön izlemede; açılış BM-D4A7-1) | f2bd2f3b3 | |
| İş 1 (f) Yenile iki dosyalı okuyucu | BİTTİ | e54741455, c619836d4 (taban kırmızı) | |
| İş 2 'bekleyen' sınıfı kaldırıldı | BİTTİ | f2bd2f3b3, 7ad41dd7b; devirsiz eşdeğerlik e453ec2f1 | |
| İş 3 evrak künyesi verisi | BİTTİ | f2bd2f3b3 | görünüm D5 |
| İş 4 v2.5.1 zinciri hacmi | YAPILMADI — SONRAKİ DEVİR TURUNA | — | görev metni izin veriyor; bu devamda da yapılmaz (FARK 3-4) |
| İş 5 kâhin — taban tarafı | BİTTİ | 2ef131997 (`d4a7-kahin/*-eski-*`) | cari / defter iki TZ; sürücü (iki TZ'yi içinde koşar) |
| İş 5 kâhin — yeni kod tarafı | YARIM (hiç koşmadı — kesildi) → devamda BİTTİ | 704ddaec4, 3f1bbb2ab, e7a9648f5 | cari / defter tabanla AYNI; sürücüde 3 senaryo değişti — neden `pos-bekleyen` (§14) |
| İş 6 HIZ | YAPILMADI (DOĞRULANMADI — kilit dolu, yük > 2) | §11 | ana oturum ölçer (FARK 3-3) |
| İş 7 mutasyon | BİTTİ (19 / 19, iki TZ) | 98445dccb, 4438f33fa | 7ad41dd7b'de; 1b8cedd14'ün test kancası değişikliğinden sonra `bekleyen-sinifi` bu devamda yeniden koşulur |
| İş 8 tam test parça 1 / 2 | BİTTİ (birer kırmızı — test kancası) | 2ef131997 (`d4a7-tam/*-7ad41dd*`) | düzeltme aea12545d / 1b8cedd14; son kodda yeniden koşu bu devamda |
| İş 8 tam test parça 3 / 4 | YAPILMADI (kilit beklerken kesildi) → devamda BİTTİ | 704ddaec4 (1931/1931), 24cf84f94 (1635/1635) | parça 1 / 2 kırmızıları son kodda iki TZ 22/22 (9c3656841) — §15 |
| Kabul: yeni testler tabanda kırmızı | BİTTİ | ed5f30c92, c619836d4, 4438f33fa | iki TZ |
| Kabul: yeni kodda yeşil iki TZ | BİTTİ (7ad41dd7b) | ffe7acd83, 4438f33fa | |
| Kabul: devirsiz Mutabakat bayt bayt | BİTTİ | e453ec2f1 | |
| Kabul: 100 bin takas kancasız done, Mutabakat yeşil | BİTTİ | ce27689b8 | iki TZ |
| Kuru birleşim | BİTTİ 7ad41dd7b'de; son uçta (704ddaec4) yeniden BİTTİ | §8, 60ea48047 | çakışma yok (§16) |

## 1. Değişen gözlenebilir davranış (önce → sonra)

1. **Yıl Sonu Devri › Ön İzleme — bankaya geçmemiş POS tahsilatı** (ör. 30.12'de 800 TL POS satışı, valör 04.01.2027; 108.01'de 780,00 TL bekliyor):
   önce ön izleme "Devir Yapılabilir" (DURDURUR boş); Kuru Koşu yanlış nedenle durur ("Devir Denetimi Tutmadı … 108.01: beklenen borç 780,00, bulunan alacak 20,00"); gerçek neden yalnız devri başlatınca (409).
   → sonra ön izleme DURDURUR "Bankaya Geçmemiş POS Tahsilatı Var" (… "bu yüzden devir duruyor"); Kuru Koşu ve devri başlatma aynı nedenle 409. Cümle üç adımlı (valörü kesimden sonra olan tahsilat için "bu sürümde devir yapılamaz; destek ekibine başvurun").
2. **Ön İzleme — tanımı bulunamayan banka alt hesabındaki bakiye** (102.00 / 108.00 dışı; ör. silinmiş kartın 309.04 bakiyesi): önce yalnız devri başlatınca 409 → sonra ön izlemede DURDURUR "Hesabı Atanmamış Banka Bakiyesi Var" ("bu yüzden devir duruyor"). 102.00 / 108.00 (TUR 5: K+1 açılışıyla taşınır) DURDURMAZ — aynen.
3. **Ön İzleme — K'den sonra ters kaydedilmiş ≤K fiş** (ör. 15.12 fişi 03.01.2027'de ters kaydedildi): önce ön izleme DURDURUR boş, Kuru Koşu / devir 409 → sonra ön izlemede DURDURUR "Eski Yılın Fişi Yeni Yılda Ters Kaydedilmiş". Aralık içinde ters kaydedilen fiş durdurmaz (aynen).
4. **Ön İzleme — 'Dönem Kilidi Kural Farkı Fişinden Sonra' (kural-farki-kilit) iletisinin "önce Ters Kaydet" adımı** (BM-K2-1): önce adım, sunucunun kilit kuralından bağımsız olarak HER etkin fişi Ters Kaydet'e yolluyordu ("fiş etkinken kilit geriye alınamaz"). KİLİT TUR 4a (S-KLDK-1 = A, tabanda) ile sunucu kilidi, etkin fişin düzelttiği günün (fiş tarihi − 1) öncesine almıyor; o güne ya da sonrasına alıyor.
   → sonra adım yalnız kilidi 30.12'ye inmekten ALIKOYAN fişi yazar: fiş 31.12.2026 ise Ters Kaydet adımı YOK (kilit 30.12'ye alınabilir; adımlar yürür — testle); fiş 01.01.2027 ise "Önce Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde Yazılmış Düzeltme Fişleri'nden Fiş 2027-000001 (01.01.2027) fişini Ters Kaydet ile geri alın; fiş etkinken kilit 30.12.2026 gününe alınamaz."
5. **Kuru Koşu / devir — 'bekleyen' sınıfı kalktı** (İş 2): önce üç değişmez (Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok; Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı); Mutabakat Testi (Yeni Yıl)) kabul dışıydı — kırmızıyken Kuru Koşu 'done' bitiyor, devir "Devir Denetimi Tutmadı" ile duruyordu. → sonra üçü de tam denetim: kırmızıysa Kuru Koşu da durur. Ocak'ta eski yıl faturasına ÇEKLE Kapatılacak Fatura yapılmış şirkette (önce takas "Devir Denetimi Tutmadı — Mutabakat Testi (Yeni Yıl) › evrak bağı …" ile DURUYORDU) devir artık 'done', yeni yılın Mutabakat'ı yeşil, devirli = devirsiz.
6. **Mutabakat Testi (yalnız DEVİRLİ dosya) — 'Fatura kapama bağı ve mahsup fişleri'**: K'den sonra Kapatılacak Fatura ile bağlanan evrağın hedefi devir kalemi (`devir-<yıl>-kalem-inv:<fatura>`, aynı cari, yön uyumlu, taksitsiz) ise geçerli sayılır. Devirsiz dosyada sorgu AYNEN (100 bin veride eski = yeni — §7).
7. **Devir — evrak arşiv başvurusunun numarası** (İş 3; yalnız veri): K'de bankada tahsildeki evrak için yazılan başvurunun numarası boştu → devirsiz dosyadaki tahsil fişinin numarası (ör. `BNK-2026-000002`). Sayılar ve kartın bugünkü görünümü değişmez (görünüm D5).
8. Ödeme Sözü (İş 1 (a)): DEĞİŞMEDİ — taban zaten doğru (koruma testi).
9. Devri Yenile'nin iki dosyalı okuyucu ARAYÜZÜ (İş 1 (f)): yalnız okuyucu (`plan-reader.mjs linksAfterTwoFiles`); kullanıcıya görünen bir şey değişmez (Yenile D4c TUR 2).

## 2. Değişen dosyalar

`server/lib/devir/apply.mjs` (üç değişmez kabul; evrak numarası), `devir-worker.mjs` (durma ölçütü; YALNIZ TEST kancası `boz: "bag"`), `iletiler.mjs` (ön izleme cümlesi; POS adımları), `plan-reader.mjs` (evrak tahsil kaydı; etkin fişler koşulsuz; ters kayıt olgusu; `linksAfter` dışa; `linksAfterTwoFiles`), `plan.mjs` (evrak satırına `tahsilFisi`), `preflight.mjs` (reverseFirst sunucu kuralıyla; üç yeni DURDURUR), `server/lib/integrity.mjs` (yalnız evrak bağı alt sorgusu, devirli dalı), `server/routes/devir.mjs` (yalnız test kancası yorumu).
Testler: yeni `test/devir-d4a7-{bekleyen-sinifi,evrak-kunye,kural-farki-etkin-fis,odeme-sozu,on-izleme-nedenleri,yenile-okuyucu}.test.mjs`, `test/fixtures/devir-d4a7-bag.mjs`; beklentisi BİLEREK değişen `test/devir-d4b1-uygula.test.mjs`, `test/kilit2-ileti-adimlari-251.test.mjs`, `test/devir-d3-ileti.test.mjs`, `test/kilit-mutasyon-251.mjs` (N8'in `from` metni).
Göç: KULLANILMADI (göç 64 yazılmadı). `client/**`, kâhin, `.github/**`, `package.json`, `tools/**` dokunulmadı.

## 3. İş 1 tablosu

| Alt madde | Tabanda | Kök neden | Düzeltme | Kırmızı / yeşil testi |
|---|---|---|---|---|
| (a) Ödeme Sözü | DOĞRU (plan `beklenenTarih`, yeni yıl `expected_date`, Cari Listesi `promiseUntil` devirli = devirsiz) | — | yok (kod yazılmadı) | `devir-d4a7-odeme-sozu` KORUMA: tabanda 3/3 yeşil (beklenen), mutant M18 (söz taşınmaz) öldürür |
| (b) POS 108.NN açılışı | açılış yazılmıyor; ≤K satış günü komisyon maddesi yeni yılda yeniden türetiliyor | `lib/bank/pos-commission.mjs` `salesSql` kapsamı (yazılabilir listede YOK) | ASIL AÇILIŞ: **BAŞ MİMAR KARARI GEREKİYOR** (§10). Bu turda nedenin ön izlemede görünmesi | `on-izleme-nedenleri` POS testi: tabanda DURDURUR boş → kırmızı; yeni yeşil |
| (b) atanmamış alt hesap | ön izlemede görünmüyor | ön denetim banka satırlarına bakmıyor | DURDURUR `atanmamis-banka` | `on-izleme-nedenleri` 309.04 birim testi: tabanda "atanmamis-banka maddesi 0" → kırmızı; yeni yeşil |
| (c) BM-K2-1 | fiş yeni yılda iken ilk adım "kilidi 30.12'ye alın" (sunucu 409 — bulgu); fiş 31.12 iken gereksiz Ters Kaydet | `etkinFisler` yalnız alt defter farkında doluydu; reverseFirst sunucu kuralını bilmiyordu (S-KLDK-1) | `etkinFisler` koşulsuz; reverseFirst(lockTo) | `kural-farki-etkin-fis`: durum 2 tabanda kırmızı, durum 1 tabanda yeşil (ön koşul); yeni 2/2 |
| (d) K sonrası ters kayıt | ön izlemede görünmüyor | olgu yalnız devri başlatan uçta okunuyordu | `preflightFacts` olguyu okur; DURDURUR | `on-izleme-nedenleri` (d): tabanda kırmızı; yeni yeşil |
| (e) bankaya geçmemiş POS | ön izleme "Devir Yapılabilir"; Kuru Koşu yanlış nedenle durur | (b) ile aynı | ön izleme DURDURUR + üç adımlı cümle | (b) POS testiyle aynı |
| (f) Yenile iki dosyalı okuyucu | arayüz yok | `linksAfter` tek dosya okur | `linksAfterTwoFiles({ archive, newYear, K })` | `yenile-okuyucu`: tabanda "arayüz yok" ile 0/2; yeni 2/2 (devirsiz `linksAfter` = iki dosyalı) |

Kırmızı nedenleri `docs/kanit/2026-12-03/d4a7-taban/` (iki TZ) — iletileri okundu.

## 4. 'BEKLEYEN' SINIFI

- Çelişkinin çözümü (0 (b)): TUR 4 2c nakit / havale Kapatılacak Fatura ve Mahsup Et yollarını düzeltmişti (tabanda yeşil); TUR 6 §18-2'nin gördüğü kalan yol ÇEKLE Kapatılacak Fatura: `cheque_events.invoice_id` devir kalemine yönelir, Mutabakat'ın evrak bağı alt sorgusu (`CHEQUE_BOND_SQL`) devir kalemini tanımıyordu → yeni yılda "evrak bağı …" kırmızısı.
- Kaldırılan sınıf ve kullanan her yer: `apply.mjs` üç `push(…, false, …)` → `true` (yeni-k-oncesi-madde, devirli-devirsiz-bekleyen, mutabakat-yeni-yil); `devir-worker.mjs` `bozuk = degismezler.filter(row => row.kabul && !row.ok)` → `!row.ok`; `routes/devir.mjs` takas şartı zaten her `!ok`'ta duruyordu (değişmedi); `kabul` alanı rapor biçimi için kalır (hep true). Testler: `devir-d4b1-uygula` (beklenti bilerek: kabul dışı değişmez yok, hepsi yeşil).
- Artık durmayan senaryo: Ocak'ta ≤K faturaya çek / nakit / havale ile Kapatılacak Fatura, K'de kapanmış faturaya nakit ve çek bağı, iki tarafı ≤K mahsup, karşısı ≤K mahsup, karşısı ≤K Alacak Yaz satırı mahsup, iade → asıl (`test/fixtures/devir-d4a7-bag.mjs`): takas kancasız 'done', yeni yıl Mutabakat yeşil, devirli = devirsiz (Cari Listesi bakiye / gecikmiş, K sonrası faturaların Ödenen / Açık / durumu, evrak listesi).
- Kaldırılan / değişen durma cümlesi: yok (aynı "Devir Denetimi Tutmuyor" iletisi; yalnız artık Kuru Koşu'da da çıkar — test `bekleyen-sinifi` "yalnız yeni yılın Mutabakat'ı tutmayınca kuru koşu da DURUR").

## 5. DEVİR NEDEN DURDU — eklenen / değişen nedenler (programın cümlesiyle AYNEN)

Ön izleme DURDURUR (yeni):
- **Bankaya Geçmemiş POS Tahsilatı Var** — Ne oldu: "Devir için son işlem tarihinde (31.12.2026) bankaya geçmemiş POS tahsilatı var: Ziraat POS 780,00 TL." Neden: "Bekleyen POS tahsilatının yeni yıla açılışı programın bu sürümünde henüz yazılamıyor; devredilirse bankaya geçiş yeni yılda yanlış bakiye üretir, bu yüzden devir duruyor." Ne yapmalı: "Banka › POS'ta valörü 31.12.2026 ya da öncesi olan bütün POS tahsilatlarının bankaya geçişini işleyin." / "Valörü 31.12.2026 tarihinden sonra olan (bankaya yeni yılda geçecek) tahsilat varsa bu sürümde devir yapılamaz; destek ekibine başvurun." / "Bekleyen tahsilat kalmayınca Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın." Nereye: Banka › POS. "Verileriniz değişmedi."
- **Hesabı Atanmamış Banka Bakiyesi Var** — Ne oldu: "Devir için son işlem tarihinde (31.12.2026) tanımı bulunamayan bir banka alt hesabında bakiye var: 309.04 alacak yönünde 1.250,50 TL." Neden: "… bakiyesinin yeni yılda hangi hesaba açılış olarak yazılacağı bilinmediğinden devredilirse yeni yılda kaybolur, bu yüzden devir duruyor." Ne yapmalı ve Nereye (Banka › Hesaplar) devri başlatan uçtakiyle AYNEN.
- **Eski Yılın Fişi Yeni Yılda Ters Kaydedilmiş** — Ne oldu: "31.12.2026 ve öncesi tarihli 1 fiş 31.12.2026 tarihinden sonra ters kaydedilmiş: 2026-000004 (15.12.2026) 03.01.2027 tarihinde 2027-000001 ile." Neden: "Devir eski yılın fişlerini arşive ayırır; yeni yılda kalan ters kayıt asıl fişsiz kalır ve iki yılın defteri tutmaz, bu yüzden devir duruyor." Ne yapmalı: "Bu fişlerin listesini Fiş Defteri'nde inceleyin." / "Ters kaydın eski yılın içinde yazılması gerekir; ters kayıt fişi silinemediği için destek ekibine başvurun." / "Düzeltmeden sonra Ön İzleme'yi yeniden başlatın." Nereye: Ayarlar › Yıl Sonu Devri.
Devri başlatan uçta (409) değişen: **Bankaya Geçmemiş POS Tahsilatı Var** — Ne yapmalı tek adımdan ("Banka › POS'ta son işlem tarihine kadarki bütün POS tahsilatlarının bankaya geçişini işleyin" + yeniden başlat) yukarıdaki üç adıma (neden "… bu yüzden devir başlatılmadı." AYNEN).
Ön izleme 'kural-farki-kilit' Ne yapmalı'nın ilk adımı: §1 madde 4.
Kaldırılan neden: yok.

## 6. Yeni / değişen testler — kırmızı nedeni ve yeşil (iki TZ)

| Test | Tabanda (UTC = İstanbul) | Kırmızının nedeni (ileti okundu) | Yeni kodda (UTC / İstanbul) |
|---|---|---|---|
| `devir-d4a7-bekleyen-sinifi` (9) | 1/9 (yalnız devirsiz DİŞ) | kuru koşunun tek kırmızısı mutabakat-yeni-yil › "evrak bağı …" ve kabul false; takas "Devir Denetimi Tutmadı"; yeni test: 'stopped' beklenirken 'done' (eski kopyaya yalnız test kancası — ders 51) | 9/9 · 9/9 |
| `devir-d4a7-evrak-kunye` (4) | 2/4 | plan satırında `tahsilFisi` yok; başvurunun numarası '' (beklenen `BNK-2026-000002`) | 4/4 · 4/4 |
| `devir-d4a7-kural-farki-etkin-fis` (2) | 1/2 | durum 2 (fiş 01.01.2027): ilk adım "kilidi 30.12'ye alın", sunucu 409 | 2/2 · 2/2 |
| `devir-d4a7-odeme-sozu` (3) | 3/3 (KORUMA — beklenen) | — | 3/3 · 3/3 |
| `devir-d4a7-on-izleme-nedenleri` (3) | 0/3 | DURDURUR boş (ters kayıt, POS); "atanmamis-banka maddesi" 0 | 3/3 · 3/3 |
| `devir-d4a7-yenile-okuyucu` (2) | 0/2 | arayüz dışa aktarılmamış | 2/2 · 2/2 |
| `devir-d4b1-uygula` (beklenti BİLEREK) | — | kabul dışı değişmez beklentisi kalktı | 7/7 · 7/7 |
| `kilit2-ileti-adimlari-251` (BİLEREK) | — | 01.12 fişinde Ters Kaydet adımı yok (4 adım); 01.01.2027 fişinde yalnız o fiş (5 adım) | 8/8 · 8/8 |
| `devir-d3-ileti` (BİLEREK) | — | kaynak tarayan denetim yeni yardımcı adlarını tanır; ikisinin `devirIletisi`'nden geçtiği ayrıca denetlenir | 13/13 · 13/13 |

Kanıt: `docs/kanit/2026-12-03/d4a7-taban/` (taban, iki TZ), `docs/kanit/2026-12-03/d4a7-yeni/` (`d4a7-yeni-*`, mutasyon sonrası `d4a7-yeni2-*`).
Komşu koşusu (devir-*, kilit*, c6h-*, *integrity*, *mutabakat*; UTC, geliştirme sırası): 802/803 — tek kırmızı `devir-d3-ileti` kaynak denetimi (düzeltildi, a236ef92e).

## 7. Mutasyon (Kanıt 7; ayrı kopya `/dev/shm/d4a7-mut/kod`, iki TZ; betik `docs/kanit/2026-12-03/d4a7-mutasyon/betik-mutasyon.py.txt`)

| Mutant | Kural | Tur 1 (ffe7acd83) | Tur 2 (7ad41dd7b) |
|---|---|---|---|
| M01 integrity devirli dalı kapalı | evrak bağı devir kalemini tanır | ÖLDÜ | ÖLDÜ |
| M02 yön koşulu ters | alınan evrak borç kalemini kapatır | ÖLDÜ | ÖLDÜ |
| M03 / M04 / M05 üç değişmez kabul dışı | 'bekleyen' sınıfı geri gelir | ÖLDÜ | ÖLDÜ |
| M06 işçi mutabakat-yeni-yil'i saymaz | kuru koşu da durur | **YAŞADI** → test eklendi | ÖLDÜ |
| M07 reverseFirst süzgeci yok | yalnız engelleyen fiş | ÖLDÜ | ÖLDÜ |
| M08 / M09 / M10 ön izleme ters kayıt / POS / atanmamış yok | DURDURUR | ÖLDÜ | ÖLDÜ |
| M11 102.00 / 108.00 de durdurur | .00 durdurmaz | ÖLDÜ | ÖLDÜ |
| M12 ön izleme cümlesi "başlatılmadı" | "duruyor" | ÖLDÜ | ÖLDÜ |
| M13 / M14 evrak numarası boş / plan tahsil fişi yok | İş 3 | ÖLDÜ | ÖLDÜ |
| M15 / M16 okuyucu devir kalemini / arşiv başvurusunu tanımaz | İş 1 (f) | ÖLDÜ | ÖLDÜ |
| M17 okuyucu 'entry' karşı belgesini okumaz | İş 1 (f) | **YAŞADI** → fikstüre karşısı ≤K Alacak Yaz satırı olan mahsup | ÖLDÜ |
| M18 Ödeme Sözü taşınmaz | İş 1 (a) | ÖLDÜ | ÖLDÜ |
| M19 takas iletisi ham nesne | DEVİR NEDEN DURDU | ÖLDÜ | ÖLDÜ |
| **Toplam** | | 17 / 19 | **19 / 19** (iki TZ) |

## 8. Kuru birleşim

`git merge-tree --write-tree HEAD t252-k4b1-uc` → ağaç `6ad11337b…`, çakışma YOK; `git merge-tree --write-tree HEAD t252-bkt2-uc` → ağaç `5fc6905d4…`, çakışma YOK (HEAD 7ad41dd7b'de; sonraki commit'ler yalnız kanıt / rapor — son uçta yeniden §16'da).
SON UÇTA (devam ajanı, HEAD 704ddaec4 — ürün kodu 1b8cedd14 içeriği): `git merge-tree --write-tree HEAD t252-k4b1-uc` (273454fe4) → ağaç `5a2adcf1f…`, çıkış 0, çakışma YOK; `git merge-tree --write-tree HEAD t252-bkt2-uc` (3acada96d) → ağaç `8039c3fac…`, çıkış 0, çakışma YOK.

## 9. 100 bin sınıf tablosu (ana oturumun `temiz-100k` verisinin kopyası; betik `docs/kanit/2026-12-03/d4a7-sinif/betik-*.txt`; `flock -s`)

| Değişmez / sınıf | Taban UTC | Taban İstanbul | Bu tur UTC | Bu tur İstanbul | Not |
|---|---|---|---|---|---|
| Ön izleme | done, DURDURUR boş | done, boş | done, boş | done, boş | yeni üç DURDURUR maddesi bu veride tetiklenmez (beklenen) |
| Kuru koşu değişmezleri | 16, hepsi yeşil (3'ü kabul dışı) | aynı | 16, hepsi yeşil, **hepsi kabul koşulu** | aynı | 'bekleyen' sınıfı kalktı (İş 2) |
| devirli-devirsiz / devirli-devirsiz-bekleyen | 0 / 0 fark | 0 / 0 | 0 / 0 | 0 / 0 | — |
| Takas (kancasız) | done | done | done | done | — |
| Yeni yıl Mutabakat | 91 / 91 yeşil | 91 / 91 | 91 / 91 | 91 / 91 | — |
| Süre (bilgi; yük > 2 — ölçüm DEĞİL) | 18,7 / 53,6 / 53,9 sn | 18,2 / 52,4 / 51,3 sn | 16,4 / 50,6 / 51,0 sn; Mutabakat 2,7 sn | 16,7 / 53,7 / 51,7 sn; Mutabakat 2,8 sn | ön izleme / kuru koşu / takas |
| Olay döngüsü en çok (bilgi) | — | — | 207 / 362 / 360 ms | 160 / 319 / 302 ms | ön izleme / kuru koşu / takas |

Kabul: 100 bin veride takaslı devir KANCASIZ 'done', yeni yılın Mutabakat'ı yeşil, devirli-devirsiz satırları 0 — iki TZ'de, 'bekleyen' sınıfı kalktıktan sonra da. KARŞILANDI.

## 10. Devirsiz eşdeğerlik (İş 2 kabulü; `docs/kanit/2026-12-03/d4a7-esdeger/`)

| Okuma yolu | Eski (taban) | Yeni (7ad41dd7b) | Eşit mi |
|---|---|---|---|
| Mutabakat Testi (`GET /api/workspace/ledger/integrity`, 100 bin, şimdi 10.01.2027) UTC | sha256 `97297290df0a9245`, 11.160 bayt, ok, kırmızı yok | aynı | **bayt bayt AYNI** (`cmp`) |
| aynı — İstanbul | aynı | aynı | **bayt bayt AYNI** |

Zaman alanları (`durationMs`, `ms`, `at`, `checkedAt`, `generatedAt`, `elapsedMs`, `startedAt`, `finishedAt`, `log`) hariç. Değişen öbür okuma yolları (ön izleme, kuru koşu, takas) yalnız devir işlemindedir — devirsiz dosyanın gözlenebilir sayısını değiştirmez; plan JSON'una `tahsilFisi` alanı eklendi (yalnız evrak banka durumunda).

## 11. HIZ (Kanıt 6) — DOĞRULANMADI (ana oturum ölçer — FARK 3-3)

İlk ajan: `flock -x -n <scratchpad>/olcum.lock` üç denemede de DOLU bulundu (başka işlerin ve bu turun kendi paylaşılan kilit koşuları); görev metni gereği BEKLENMEDİ; yük de çoğunlukla 2'nin üstündeydi (2,0–4,3). Devam ajanı ölçüm YAPMADI (görev metninin FARK 3-3'ü).
Bilgi (ölçüm DEĞİL, paylaşılan kilit, yük 2,5–4,3): §9 / §10 süreleri tabanla aynı mertebede (ön izleme 16–19 sn, kuru koşu 50–54 sn, takas 51–54 sn, devirsiz Mutabakat soğuk 7,7–8,1 sn); kötüleşme GÖRÜLMEDİ — kanıt sayılmaz.

**Ölçülecek yollar (ders 53 (a): değişen HER yol; eski = `t252-d4a7-taban` d30be786e, yeni = bu turun ucu — ürün kodu 1b8cedd14 içeriği):**

| # | Yol (ekran / uç) | Bu turda değişen kod | Veri | Ölçülen | Kabul / bütçe |
|---|---|---|---|---|---|
| H1 | Yıl Sonu Devri › Ön İzleme (işçide plan + ön denetim) | `plan-reader.mjs` (etkin fişler koşulsuz okunur; K sonrası ters kayıt olgusu; evrak başına açık tahsil kaydı TOPLU SQL), `plan.mjs` (evrak satırına `tahsilFisi`), `preflight.mjs` (üç yeni DURDURUR — planın banka satırları üzerinde, bellekte; `reverseFirst(lockTo)`) | `ana-kabul/temiz-100k` taze kopyası | süre + olay döngüsü en çok (`olc-sinif.mjs` 'onizleme' aşaması) | eski ↔ yeni kötüleşme YOK (ders 53); G9: 100 bin ≤ 10 sn işçide, olay döngüsü ≤ 50 ms (tabanda da aşılıyor olabilir — eski kodla aynı koşuda okunur; BM-D4B2 (7) bilinen bulgusu) |
| H2 | Kuru Koşu (uygula-dene) | `apply.mjs` (üç değişmez kabul koşulu oldu; evrak başvurusuna numara), `devir-worker.mjs` (durma ölçütü `!row.ok`) | aynı | süre + olay döngüsü | kötüleşme YOK; G9: 1 M ≤ 5 dk (100 bin sonucundan doğrusal tahmin yazılır) |
| H3 | Takaslı devir (uygula) + açılış | H2 + `iletiler.mjs` (yalnız POS cümlesi metni) | aynı | süre + olay döngüsü | kötüleşme YOK; G9 |
| H4 | Mutabakat Testi — YENİ YIL (devirli dosya) | `integrity.mjs` evrak bağı alt sorgusu, devirli dalı (bir `LEFT JOIN account_entries` devir kalemine) | H3'ün takas sonrası dosyası (betik yeniden açıp okur) | süre | kötüleşme YOK (ölçüm nüansı: bu aşamanın olay döngüsü en çoğu 0 okunuyor — §20) |
| H5 | Mutabakat Testi — DEVİRSİZ (`GET /api/workspace/ledger/integrity`, şimdi 10.01.2027) | `integrity.mjs` devirsiz dalı — sorgu ÖNCEKİYLE AYNI olmalı | `temiz-100k` taze kopyası | 1 soğuk + 3 sıcak süre + olay döngüsü + yanıt sha256 (zaman alanları hariç) | eski = yeni yanıt (§10'da bayt bayt AYNI bulundu); süre kötüleşmesi YOK |
| H6 | Devri Yenile'nin iki dosyalı okuyucusu (`linksAfterTwoFiles`) — BUGÜN ÜRÜN YOLUNDA DEĞİL (D4c TUR 2 bağlayacak) | yeni işlev; arşivin ≤K fatura ve ≤K cari satırı kimliklerini belleğe Set olarak okur | H3'ün takas sonrası arşiv + yeni yıl dosyası; karşılaştırma tabanı aynı kodun tek dosya okuyucusu (`linksAfter`) devirsiz taze kopyada | 1 soğuk + 3 sıcak süre, heap en çok | ÖNERİ bütçe: tek dosya okuyucunun ≤ 2 katı; heap 1 M satırda tahmini (≤K satır kimlikleri) D4c TUR 2 bağlarken yeniden ölçülür (ders 47 — gerekirse kimlik kümesi yerine SQL `IN (SELECT …)` ile ATTACH) |
| H7 | Devri başlatan uç (409 iletileri) | yalnız ileti metni (POS adımları) | — | ölçüm gerekmez (metin; H3 içinde) | — |

**Betik (ana oturum için hazır; devam ajanı ÖLÇMEK için koşmadı):** `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/d4a7/betik/hiz-d.sh` (kopyası `docs/kanit/2026-12-04/d4a7d-hiz/betik-hiz-d.sh.txt`); alt betikler aynı klasörde: `olc-sinif.mjs` (H1–H4; kopyası `docs/kanit/2026-12-03/d4a7-sinif/betik-olc-sinif.mjs.txt`), `olc-esdeger7.mjs` (H5; `docs/kanit/2026-12-03/d4a7-esdeger/betik-olc-esdeger7.mjs.txt`), `olc-okuyucu.mjs` (H6; `docs/kanit/2026-12-04/d4a7d-hiz/betik-olc-okuyucu.mjs.txt`).
Komutlar (iki sıra — UTC'de eski önce, İstanbul'da yeni önce; özel kilidi GÖRÜNÜR bekleyerek):
- `OLCUM_PAROLA=… flock -x -w 3600 <scratchpad>/olcum.lock bash <scratchpad>/d4a7/betik/hiz-d.sh UTC eski-once <ESKİ kod> <YENİ kod>`
- `OLCUM_PAROLA=… flock -x -w 3600 <scratchpad>/olcum.lock bash <scratchpad>/d4a7/betik/hiz-d.sh Europe/Istanbul yeni-once <ESKİ kod> <YENİ kod>`
ESKİ kod: `git worktree add --detach --no-checkout /dev/shm/<benzersiz>/eski t252-d4a7-taban` → `sparse-checkout set server client test tools package.json package-lock.json` → `checkout` → `node_modules` bağlantısı. YENİ kod: bu turun ucu (aynı yöntemle `claude/ajan-252-d4a7` ucundan). Her ölçüm taze veri kopyasında (`/dev/shm/d4a7d-veri/…`, ~0,3 GB; sonra TAM yolla silinir); her aşamadan hemen önce `/proc/loadavg` — 1 dk yük > 2 ise satır GEÇERSİZ yazılır. Süre: bir TZ ~8–10 dk (iki kod × takas ~2 dk + okuyucu + 2 × Mutabakat). Çıktı `<scratchpad>/d4a7/cikti/hiz-d-*.{json,log}`.

## 12. BAŞ MİMAR KARARI GEREKİYOR

**BM-D4A7-1 — bankaya geçmemiş POS tahsilatının (108.NN) yeni yıl açılışı** (İş 1 (b); (e)'nin asıl çözümü). Engel DOSYA SINIRI (gereken dosya bu turun yazılabilir listesinde yok); kodlanmadı.
- Kök neden: yeni yılda kalan `pos_sales` satırı (bankaya yeni yılda geçecek) ≤K satış gününün komisyon maddesini (`pos-commission:psale-…`, 30.12) yeni yılda yeniden türetiyor: kaynak sorgu `server/lib/bank/pos-commission.mjs` `salesSql` (defter rotası `server/routes/ledger.mjs:308` okur), türetme `server/lib/general-ledger.mjs` ~761–790 (`pos-commission:<satış>` maddesi, B 653 / A 108.NN). (İlk ajanın taslağındaki `server/lib/pos-commission.mjs` yolu YANLIŞTI — doğrusu `server/lib/bank/pos-commission.mjs`; devam ajanı `git grep` ile düzeltti.) Açılış yalnız `apply.mjs`'te yazılsa yeni yılda 108.01 iki kez sayılır (açılış + yeniden türetilen satış / komisyon).
- ÖRNEK (küçük senaryo, `d4a7-tasarim.md` 0 (c) (b)): 01.12.2026 POS 400 (Aralık'ta bankaya geçti), 30.12.2026 Ziraat POS 800 TL satış, komisyon 20 TL, valör 04.01.2027 → K (31.12.2026) sonunda 108.01 borç 780,00 TL (bankaya geçmemiş). Devirsiz dosyada 04.01.2027'de 102.01 +780,00 / 108.01 −780,00 → 108.01 = 0.
- **A (ÖNERİ) — açılışı yaz, ≤K komisyon maddesini yeni yılda türetme:** yeni yılda 108.01 K+1 (01.01.2027) açılışı borç 780,00 (karşı hesap açılış rolü — S-D4B2-1 = A'nın 108.00 için verdiği kuralın 108.NN eşi); `lib/bank/pos-commission.mjs` `salesSql` devirli dosyada ≤K satış gününün kalemini dışarıda bırakır (türetme ve defter rotası değişmeden); bankaya geçiş (04.01) AYNEN: 102.01 +780,00, 108.01 −780,00 → 0. Sayılar: Banka › POS bekleyen 780,00 → 04.01'de 0; Ana Defter 108.01 / 102.01 / 653 devirli = devirsiz; Ocak'ta 653'e yeni komisyon YAZILMAZ (komisyon Aralık'ta, arşivde 20,00). Gereken izin: `server/lib/bank/pos-commission.mjs` (`salesSql`; gerekirse `settledSql`) yazılabilir listeye — `routes/ledger.mjs` / `general-ledger.mjs` değişmeden yapılabiliyorsa tek borç sırası zincirine girmez, değilse girer (defter rotası; KİLİT 4b-1 aynı dosyada); yeni sınıf testi devirli = devirsiz iki TZ; kâhin karşılaştırması. Bedel: tek borç sırası dışında, bir devir turu.
- **B — bugünkü durdurma kalsın (BİLİNEN SINIR):** ön izleme "Bankaya Geçmemiş POS Tahsilatı Var" ile durur (bu tur); valörü 31.12'den sonra olan tahsilat varsa devir yapılamaz ("destek ekibine başvurun"). Sayılar: örnekte devir HİÇ yapılamaz (valör 04.01 > K; bankaya geçiş yapıldıktan sonra da K günündeki bekleyen ölçülür). UYARI (baş mimar okuması için): Aralık'ın son günlerinde POS'la satış yapan her şirket (valör 1–2 gün) bu sınıra takılır — POS kullanan müşteride yaygın; 1 Şubat hedefinde devir yapılamayabilir.
- Para / kapama kuralına DOKUNMUYOR: K bakiyesi aynen devreder, komisyon Aralık'ta kalır (devirsiz gibi); seçenekler yalnız yazım yeri / dosya sınırı → 'KULLANICIYA SORULMALI'ya girmedi (§13 gerekçesi). Baş mimar para kuralı sayarsa ders 43 gereği soru A / B + bu örnekle sorulur.
- O zamana kadar: ön izleme DURDURUR (bu tur) — kullanıcı nedeni ön izlemede görür.

## 13. KULLANICIYA SORULMALI

YOK (bu turda kararların söylemediği para / kapama ayrışması çıkmadı). BM-D4A7-1 (POS 108.NN açılışı, §12) para / kapama kuralına dokunmuyor: K bakiyesi aynen devreder ve komisyon Aralık'ta kalır — iki seçenek yalnız yazım yeri / dosya sınırı ile 'devir yapılamaz' sınırının kalıp kalmayacağıdır; baş mimar para kuralı sayarsa §12'deki A / B ve örnek sayılarla sorulur (ders 43).

## 14. KÂHİN KARŞILAŞTIRMASI (İş 5; TUR 6 §14 yöntemi — `docs/kanit/2026-12-04/d4a7d-kahin/`)

Taban = `t252-d4a7-taban` (d30be786e; kanıt 2ef131997 `docs/kanit/2026-12-03/d4a7-kahin/*-eski-*`). Yeni = 46a4f6d48 (ürün kodu 1b8cedd14 içeriği; ağaç temiz). Karşılaştırma betiği `d4a7d-kahin/betik-cmp-kahin.py.txt`, çıktısı `karsilastirma-eski-yeni.txt`: (1) sürücünün her TZ'deki `<senaryo>.fark.json` dosyaları bayt bayt; (2) `ozet.json` program yolu ve süre alanları dışında; (3) konsol çıktısı süre / yol ayıklanarak satır satır.

| Koşu | TZ | Taban | Yeni | Sonuç |
|---|---|---|---|---|
| `test:kahin-cari` | UTC | 29333/29333 | 29333/29333 | AYNI (konsolda yalnız npm sürüm bildirimi satırı fazla) |
| `test:kahin-cari` | Europe/Istanbul | 29333/29333 | 29333/29333 | AYNI (konsol 0 farklı satır) |
| `test:kahin-defter` | UTC | 187/187 | 187/187 | AYNI (konsol 0 farklı satır) |
| `test:kahin-defter` | Europe/Istanbul | 187/187 | 187/187 | AYNI (konsol 0 farklı satır) |
| muhasebe sürücüsü (iki TZ tek koşuda) | ikisi | 18878/19466 · 154 başarısız · 434 atlanan | 19230/19838 · 164 başarısız · 444 atlanan | 171 senaryonun 168'i bayt bayt AYNI; 3 senaryo × 2 TZ değişti (aşağıda) |

Sürücünün konsolunda 320 satır farklı görünür: senaryolar paralel koştuğu için satır SIRASI koşudan koşuya değişiyor (ör. [0] eski `rastgele-1 [TZ=UTC]` ↔ yeni `rastgele-1 [TZ=Europe/Istanbul]`, sayılar aynı); karşılaştırmanın yetkili kısmı fark.json ve ozet.json'dur.

`ozet.say` taban → yeni: AYNI 18424 → 18764 (+340), U 454 → 466 (+12), SINIFLANMADI 4 → 8 (+4), ÖLÇÜLEMEDİ 412 → 422 (+10), P 24 / K 90 / R 24 / SUSMA 22 aynen; redFark 4 → 10 (+6), bekleyenOlay 982 → 860, F06 etiketi 40 → 52.

Değişen senaryolar (iki TZ'de aynı; eski / yeni fark.json `d4a7d-kahin/fark-json/`):
- `s23-devir-pos-valor-kg6` ve `s72-s21-pos-valor-resmi-tatil`: K'de bankaya geçmemiş POS tahsilatı var. Tabanda ön izleme boştu ve devir sürüyordu; yeni kodda ön izlemenin yeni DURDURUR maddesi `pos-bekleyen` devri 409 ile reddediyor → sürücü satırı PROGRAM_REDDETTI (kâhin devri bekliyor, program reddetti; red farkı). POS tutarları 970,00 ve 196,00 TL. NEDEN: bu turun BİLEREK getirdiği bilinen sınır (§1 madde 1, §12 BM-D4A7-1, §23).
- `rastgele-7`: aynı neden (POS 2.242,04 TL; red farkı). Devir durunca sürücü bu kez devirsiz dosyanın yıl sonu satırlarını (`bil_arsiv` / `mz_arsiv`) değerlendirir; orada C4 carisi program 1.186.069 ↔ kâhin 1.176.069 kuruş (+100,00 TL) → SINIFLANMADI (her TZ'de +2 = +4). Bu fark devir kodundan DEĞİL: S-SUR7-1 sınıfı (Excel'den gelen "ödenen" tutarın yükleme günü kaydı; kodu S-SUR7-2 kararını bekliyor) — tabanda devir sürdüğü için bu satırlar ölçülmüyordu (ÖLÇÜLEMEDİ'den görünür hâle geçti).
- Başka hiçbir senaryoda, hiçbir hesap / cari satırında sayı değişmedi; 'bekleyen' sınıfının kalkması ve evrak bağı alt sorgusu sürücüde fark üretmedi.

Yorum: program bu turda amaçlandığı gibi davranıyor (yeni durma nedeni, kâhinin devri beklediği yerde devri reddediyor). Ampirik not (§12 için): sürücünün 4 rastgele senaryosundan 1'i bu sınıra takılıyor — Aralık sonu POS satışı sıradan bir durum; Seçenek B (sınır kalsın) gerçek müşteride sık görülür.

SONRAKİ KÂHİN BAKIMINA (ana oturum toplu bakıma alır; kâhin kodu bu turda okunmadı / değişmedi):
1. BM-D4A7-1 kararından sonra 'K'de bankaya geçmemiş POS tahsilatı varken devir' beklentisi: A seçilirse kâhin devri bekler ve 108.NN açılışını hesaplar; B seçilirse kâhin bu durumda DURDURUR bekler (bugünkü red farkı +6 kalkar).
2. Sürücüye etiket: devir durduğunda arşiv mizanı / bilanço satırındaki S-SUR7-1 farkı için P-D-EXCEL (ya da S-SUR7-2 kararının etiketi) — bugün SINIFLANMADI düşüyor.

Not defterinde üzerine yazılan yarım dosyalar (kesintiden kalan; kanıt sayılmadı): `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/d4a7/cikti/kahin-yeni.txt` (yalnız başlık satırı vardı) ve `/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/d4a7/kahin/kahin-cari-yeni-UTC.out` (0 bayt) — bu devamın koşuları üzerine yazdı.

## 15. TAM TEST (İş 8; UTC, `--test-concurrency=1`, `test/**/*.test.mjs` 782 dosya, LC_ALL=C sıralı, 196 / 196 / 196 / 194; her parça ayrı `kanit.mjs kos` kaydı)

| Parça | Commit (ürün kodu) | Zaman (UTC) | Süre | Sonuç | Kanıt |
|---|---|---|---|---|---|
| 1 / 4 | 7ad41dd7b | 03.12 23:02 | 940 sn | 1856/1857 — 1 kırmızı | `docs/kanit/2026-12-03/d4a7-tam/` (2ef131997) |
| 2 / 4 | 7ad41dd7b | 03.12 23:18 | 1279 sn | 1571/1572 — 1 kırmızı | aynı |
| 3 / 4 | 46a4f6d48 (= 1b8cedd14) | 04.12 00:27–00:47 | 1219 sn | 1931/1931 GEÇTİ | `docs/kanit/2026-12-04/d4a7d-tam/d4a7d-tam-p3.*` (704ddaec4) |
| 4 / 4 | 46a4f6d48 (= 1b8cedd14) | 04.12 00:54–01:12 (00:47–00:54 başka işin özel ölçüm kilidini bekledi) | 1086 sn | 1635/1635 GEÇTİ | `d4a7d-tam-p4.*` (24cf84f94) |
| Toplam | | | 4524 sn | 6993/6995; iptal 0, atlanan 0 | |

Parça 1 / 2'nin iki kırmızısı: `test/banka-210-post-statik.test.mjs` ("K6 statik … gerçek kod": devir işçisinin bu turda eklenen YALNIZ TEST kancası `boz: "bag"` izin listesinde yoktu) ve `test/devir-d4a4-kilit-istisna.test.mjs` (kancanın UPDATE gövdesi `to_status` kaynak taramasına takılıyordu). İkisi de TABANDA kırmızı DEĞİL — bu turun kancasından; düzeltme aea12545d (izin listesine gerekçeli satır) ve 1b8cedd14 (kanca önce SELECT ile satırı bulur, UPDATE yalnız `WHERE rowid = ?`). SON kodda (46a4f6d48) bu iki dosya + `devir-d4a7-bekleyen-sinifi` yeniden: UTC 22/22, Europe/Istanbul 22/22 (`d4a7d-tam/d4a7d-kirmizi-yeniden-*`, 9c3656841). Parça 1 / 2'nin kalan dosyaları 7ad41dd7b'de koştu; 7ad41dd7b → 1b8cedd14 farkı yalnız test kancası ve izin listesi (§2), bu yüzden son kodda yinelenmedi.
Şema kapısı ve geri yükleme komşuları (ders 10): `sema-kapisi-bs7`, `banka-210-gg-geri-yukle`, `geri-yukleme-uyari-244`, `isgecmisi-230-geri-yukleme-yetki`, `whatsapp-dk8-bekletti-geri-yukleme-248` parçalarda koştu, GEÇTİ.

## 16. KURU BİRLEŞİM — SON UÇ

§8'e bakın: son uçta (704ddaec4) KİLİT 4b-1 (273454fe4) ve BKT-2 (3acada96d) ile `git merge-tree` çıkış 0, çakışma yok. Ondan sonraki commit'ler yalnız kanıt / rapor (`server`, `client`, `test` farkı BOŞ).

## 16a. TARAMA (değişen ortak yardımcıların komşuları; `grep -r` ile, tahminle değil)

| Tanımlayıcı | Ürün dosyaları | Testler |
|---|---|---|
| evrak bağı alt sorgusu (`CHEQUE_BOND_SQL`) | yalnız `server/lib/integrity.mjs` | "evrak bağı" geçen testler: ux18-cek-fatura-244, s160-iptal-yollari-250, supheli-kuyruk-defter-250, takvim-govde-250, kilit-izi-alanlar-250, devir-d4a7-bekleyen-sinifi; `ledger/integrity` çağıran 180 test — hepsi tam testte (§15) GEÇTİ; devirsiz Mutabakat bayt bayt (§10) |
| `linksAfterTwoFiles` / `linksAfter(` | `devir/plan-reader.mjs` | devir-d4a7-yenile-okuyucu |
| `reverseFirst` | `plan-reader.mjs`, `preflight.mjs` | `test/kilit-mutasyon-251.mjs` (elle koşulan mutasyon betiği; N8 `from` metni değişti) |
| `preflightFacts` | `plan-reader.mjs`, `preflight.mjs` | devir-d4a7-kural-farki-etkin-fis |
| `devirPreflight` | `plan-worker.mjs`, `report.mjs`, `preflight.mjs` | devir-d3-ileti-tum, kilit2-ileti-adimlari-251, devir-d4a7-on-izleme-nedenleri, devir-d3-plan, devir-d3-stok |
| `tersKayitKSonrasiOlgusu` | `plan-reader.mjs`, `preflight.mjs`, `routes/devir.mjs` | (dolaylı: devir-d4a7-on-izleme-nedenleri) |
| `devirTakasIletisi` | `app.mjs`, `iletiler.mjs`, `preflight.mjs`, `routes/devir.mjs` | devir-d4a6-iletiler, devir-d3-ileti-tum, devir-d4b2-ileti, devir-d3-ileti |
| `tahsilFisi` | `apply.mjs`, `plan.mjs` | devir-d4a7-evrak-kunye |
| `etkinFisler` | `plan-reader.mjs`, `preflight.mjs` | kilit2-ileti-adimlari-251 |
| `row.kabul` | `routes/devir.mjs` | devir-d4b1-hiz-olcum, devir-d4b1-uygula, devir-d4a7-bekleyen-sinifi, devir-d4b1-durma |
| `pos-bekleyen` | apply, iletiler, preflight, routes/devir | devir-d3-ileti-tum, devir-d4a7-on-izleme-nedenleri, devir-d4b2-ileti, banka-210-ertelenen |
| `atanmamis-banka` | iletiler, preflight, routes/devir | devir-d4a6-iletiler, devir-d4b2-takas, devir-d3-ileti-tum, devir-d4a7-on-izleme-nedenleri, devir-d4a5-atanmamis, devir-d4b2-ileti |
| `ters-kayit-k-sonrasi` | preflight | devir-d4b2-takas, devir-d4a7-on-izleme-nedenleri |

Listedeki `*.test.mjs` dosyalarının hepsi tam testte (§15) GEÇTİ. `test/kilit-mutasyon-251.mjs` npm test kümesinde değil (hiçbir test / iş akışı çağırmıyor); bu turda koşusu kayıtlı değil → DOĞRULANMADI (§21).

## 17. GÖÇ

KULLANILMADI (göç 64 yazılmadı; evrak numarası mevcut `archive_refs` biçiminin `arsiv.no` alanına yazılır).

## 18. v2.5.1 ZİNCİRİ (İş 4)

YAPILMADI — zaman, zorunlu işlere (0–3) ve kanıtlara (5–8) verildi; görev metni gereği SONRAKİ DEVİR TURUNA (§19). Kesintiden sonraki devamda da YAPILMADI (devam görev metni FARK 4). TUR 6'nın v2.5.1 zincir testi bu turun tam testinde koşuldu ve GEÇTİ (§15).

## 19. SONRAKİ DEVİR TURUNA

1. **İş 4 — v2.5.1 zincirinin hacmi** (BM-D4A6-1 (4) (i)): iki şirket, 12+ ay, binlerce satır (cari, taksit kartı, Excel'den yüklenmiş kart, fatura, evrak, banka / POS, şüpheli, stok, kayıt tahsilatı) → göç → kuru ve takaslı devir her şirkette → devirli = devirsiz; bir şirketin devri öbürünün sayısını değiştirmez. Veri diskte (not defteri), ayrı `git worktree add --detach` kopyası (etiket v2.5.1).
2. **BM-D4A7-1 kararından sonra POS 108.NN açılışı** (§12) — karar ve dosya izni gelince.
3. **HIZ kabul ölçümü** (`flock -x`, yük ≤ 2) — betik hazır (§11); ana oturum ölçer ya da sonraki tur.
4. (DÜŞÜK) `preflight.mjs` 'fis-yeni-yilda' maddesinin adımı "Yönetim › Sistem › Kural Farkı Düzeltme'de …" diyor; ileti hedefi (`DEVIR_TARGETS.kuralFarki`) "Yönetim › Sistem › Kural Farkı Düzeltme Fişi". Aynı kısa ad `ledger-snapshots.mjs` ipuçlarında ve beş testte / iki e2e'de beklentidir → tek turda ekran adıyla birlikte düzeltilmeli (bu turda dokunulmadı; sayılar değişmez — DÖNGÜYE GİRME kuralı).

## 20. SONRAKİ SÜRÜME (DÖNGÜYE GİRME kuralı)

- Ölçüm nüansı: `olc-sinif.mjs` 'yeni yıl Mutabakat' aşamasının olay döngüsü en çoğu 0 okunuyor (istek bitince histogram örneği henüz alınmadan okunuyor); süre ve sonuç doğru — betik iç bakımı.

## 21. DOĞRULANMADI

- HIZ (§11; H1–H7) — ölçülmedi (devam görev metni FARK 3: ana oturum ölçer); betik ve komut §11'de.
- `linksAfterTwoFiles`'ın 1 M satırda belleği (≤K madde kimliklerini bellekte küme olarak tutuyor) — ölçülmedi; okuyucu bugün hiçbir ürün yolunda çağrılmıyor (Devri Yenile D4c TUR 2'de bağlar).
- Ön izlemenin üç yeni DURDURUR cümlesi ekranda OKUNMADI (ekran yürüyüşü yok; cümleler §5'te testten AYNEN).
- `test/kilit-mutasyon-251.mjs` (elle koşulan kilit mutasyon betiği; N8 `from` metni değişti) bu turda koşulmadı.
- Muhasebe sürücüsünün POS senaryolarında (s23, s72, rastgele-7) devir bu turdan sonra hiç uygulanmıyor → bu senaryolarda devirli dosyanın satırları artık ölçülmüyor (ÖLÇÜLEMEDİ +10; §14).
- Windows: yeni testler dosya silmez / taşımaz / kilitlemez (ders 48 kapsamı dışı); Windows koşusu ana oturumda CI ile.

## 22. DENENMEYEN

- İş 4 (v2.5.1 zinciri hacmi) — §18.
- İş 6 HIZ — §11 (ana oturum).
- Tam test yalnız UTC (iki TZ'de yalnız değişen / kırmızı dosyalar, yeni testler, kâhin); Windows CI.
- Ekran yürüyüşü: bu tur ekrana dokunmadı (`client/**` yazılmadı); ön izleme maddeleri ekranda mevcut DURDURUR listesiyle gösterilir — ekran görüntüsü alınmadı (D5 / ana oturum yürüyüşü).
- 30 / 20 eşzamanlı kullanıcı, 1 M satır (son aday).

## 23. BİLİNEN SINIRLAR

- Bankaya geçmemiş POS tahsilatı olan şirkette devir YAPILAMAZ (ön izlemede açıkça durur) — BM-D4A7-1'e kadar. Muhasebe sürücüsünde 4 rastgele senaryonun 1'i (rastgele-7) ve iki POS valör senaryosu bu sınıra takılıyor (§14: red farkı 4 → 10).
- Tanımı silinmiş banka alt hesabında (102.00 / 108.00 dışı) bakiye olan şirkette devir yapılamaz (öncekiyle aynı; artık ön izlemede görünür).

## 24. CI listesine eklenecek

YOK — yeni testlerin hepsi `test/**/*.test.mjs` (npm test kümesi; CI'de kendiliğinden koşar). Yeni e2e yok.

## 25. Kılavuz metni önerisi (Yıl Sonu Devri › Ön İzleme)

"Ön İzleme devri durduran bir neden bulursa, nedeni ve ne yapmanız gerektiğini listeler. Bankaya geçmemiş POS tahsilatı, tanımı silinmiş bir banka hesabındaki bakiye ya da yeni yılda ters kaydedilmiş eski yıl fişi varsa önce listedeki adımları uygulayın, sonra Ön İzleme'yi yeniden başlatın."

## 26. D4c TUR 2'nin görev metnine girmesi gerekenler (TUR 6 §21'e EK)

- Devri Yenile'nin plan okuyucusu: `server/lib/devir/plan-reader.mjs` `linksAfterTwoFiles({ archive, newYear, K })` — dönüş biçimi `linksAfter(store, K, keptCheques)` ile AYNI ({ table, rowId, field, date, invoiceId [, entryId] }); hedef devir kalemi (`devir-<yıl>-kalem-inv|line:<id>`) ya da '' + `archive_refs.archive_id`; devrin kendi satırları (devir_run dolu) okunmaz. Eşdeğerlik testi `test/devir-d4a7-yenile-okuyucu.test.mjs` (kâhin: aynı dosyanın devirden önceki tek dosya okuması). `keptCheques` karşılığı: yeni yılda kalan evrak (silinmemiş) — okuyucu ikisini birleştirir.
- Evrak arşiv başvurusunun numarası (`archive_refs` → `arsiv.no`, tahsil fişi numarası) Yenile'de planla yeniden yazılır (aynı numara) — `devir-d4a7-evrak-kunye` Yenile için genişletilmeli.
- 'Bekleyen' sınıfı yok: Yenile'nin kuru koşusu da her değişmezde durur.

## 27. D5'in görev metnine girmesi gerekenler

- Ön izleme yanıtının DURDURUR listesine üç yeni madde (kod `pos-bekleyen`, `atanmamis-banka`, `ters-kayit-k-sonrasi`) — dört alan + Nereye (Banka › POS, Banka › Hesaplar, Ayarlar › Yıl Sonu Devri); ekranda bugünkü DURDURUR düzeniyle gösterilir; ders 57.
- 'kural-farki-kilit' maddesinin "önce Ters Kaydet" adımı artık koşullu (yalnız kilidi K − 1'e inmekten alıkoyan fiş).
- Evrak künyesi: arşiv başvurusunda `no` (tahsil fişi numarası, ör. `BNK-2026-000002`), `tarih` (asıl verilme günü), `yil` — kartın "Bankada Tahsilde" etiketinde numara gösterimi D5'te.
- Plan JSON'unda evrak satırı `tahsilFisi: { kayit, no, tarih }` (yalnız banka durumu) — Devir Raporu'nda gösterilebilir.

## SÜREN KOŞU

HEPSİ BİTTİ (04.12.2026 01:12 UTC). Kesintideki yarım koşular (parça 3 / 4, kâhin yeni kod) bu devamda baştan koşuldu: parça 3 / 4 1931/1931, parça 4 / 4 1635/1635, kâhin yeni kod iki TZ (§14, §15). Arka planda iş yok; `/dev/shm/d4a7d-tam/kod` kopyası (bu devamın) kaldırıldı.
