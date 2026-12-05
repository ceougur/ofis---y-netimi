# D4c TUR 4 — rapor

Taban: t252-d4a14-taban = 5f07e01df. Yedek dalı: claude/ajan-252-d4c4 (son kanıt commit'i 8729ee727 + betik / rapor commit'i bu raporun commit'i; uç: `git ls-remote origin claude/ajan-252-d4c4`). Kanıt: docs/kanit/2026-12-05/d4c4-* (ham çıktı + `kanit.mjs` özetleri), betikler docs/kanit/2026-12-05/d4c4-betik/*.txt, hız docs/kanit/2026-12-05/d4c4-hiz/.
SÜREN KOŞU: — (bütün koşular bitti, 05.12 ~17:40 UTC. Sürdürme ajanının koşuları — kapsayıcı 05.12 ~15:30 UTC yenilendi, 16:10 UTC başladı: kâhin defter yeni / eski × iki TZ (önceki ajanın defter kanıtı commit'siz kaybolmuştu — YENİDEN), kâhin cari yeni / eski UTC + yeni İstanbul, sürücü p1 / p2 yeni / eski, komşu İstanbul p1–p4, e2e 26 senaryo × iki TZ, ekran-kdv iki TZ, ders 60 kısa koşuları. Kodda değişiklik YOK — 86653d243'ten sonraki commit'lerin hepsi belge / kanıt.)

## 1. DEĞİŞEN GÖZLENEBİLİR DAVRANIŞ (önce → sonra)

| # | Ekran / uç | Önce (taban 5f07e01df) | Sonra (bu tur) |
|---|---|---|---|
| B1 | Yönetim › Yıl Sonu Devri — 2.4.9'da kilitlenmiş, kilitten sonra Excel kartı yüklenmiş, Kural Farkı Düzeltme Fişi yazılmış dosya | Kuru koşu 'stopped': 'Devir Denetimi Tutmadı' — 519 beklenen alacak 1.800,00 / bulunan 4.200,00 (ve ayna satırı) | Kuru koşu ve takaslı devir 'done'; yeni yılın Mutabakat'ı yeşil; 519 / 120 / Cari Mizanı devirli = devirsiz (519 açılışı 1.800,00) |
| N | Devri Yenile — takas dosya kullanımı DIŞINDA bir nedenle kesildi | 'Devir Dosyası Kullanımda' + virüs / yedekleme programı önerisi | 'Yenileme Yerine Konurken Kesildi' (virüs önerisi YOK); dosya gerçekten kullanımdaysa (EPERM / EBUSY / EACCES, yeniden denemeden sonra) 'Devir Dosyası Kullanımda' AYNEN; bekleyen 001 hazırlığında 'Bekleyen Başka Bir İşlem Var' |
| N2 | Devri Yenile — 001'de donmuş (sabit) saatte iki ardışık yenileme | İkincisi 'stopped' ('Devir Dosyası Kullanımda') — çöp klasörü aynı saniyeyle adlanıyordu | İkisi de 'done' (çöp klasörü '-2', '-3' ekiyle benzersiz) |
| F | Şirket Verisini Sıfırla (POST /api/companies/:id/reset) — devirli dosya | Yanıt `unlocked: '2027-01-03'`; denetim kaydına 'ledger.period.unlocked' (kilit değişmese de); kilit sonra devir tabanına konuyordu (iz 'kilit yok' derken kilit 31.12.2026) | Yanıt `kilit: { onceki: '2027-01-03', sonraki: '2026-12-31', devirTabani: '2026-12-31' }`, `unlocked: ''`; denetim kaydı 'ledger.period.locked' { previous 03.01.2027 → 31.12.2026 } (indirildi); kilit = taban ise olay YOK. Devirsiz: `unlocked` ve 'unlocked' olayı AYNEN + yeni alan `{ onceki, sonraki: '', devirTabani: '' }` |
| K | Devir ön denetimi — Kural Farkı Düzeltme Fişi etkinken kilit adımları | Ön denetim kendi kopyasıyla: 'Önce … fişini Ters Kaydet ile geri alın; fiş etkinken kilit … gününe alınamaz' + '(kilit geriye alınır)'; kilit fişin önündeyken kilidi fişin düzelttiği güne alma adımı YOK, iki fişte sıra yok | Ön denetimin adımları Dönem Kilidi'nin (PUT /api/admin/period-lock 409) adımlarıyla sözcüğü sözcüğüne aynı (tek yer: server/lib/lock-guide.mjs); Dönem Kilidi'nin kendi iletileri bayt bayt AYNEN |
| K1 | Kasa ekranı 'Bugün' / Genel Bakış 'Bugün' — 1 Ocak'taki devirde (ör. 2026-12-10 kasa girişi 50.000,00, devir K = 31.12.2026, bugün 01.01.2027) | Kasa 'Bugün' giriş 50.000,00 (devir açılışı sayılıyordu); Genel Bakış'ta geçici K1 bloğu yalnız nakit 'Bugün'ü düzeltiyordu | Kasa 'Bugün' ve Genel Bakış 'Bugün' 0,00 (toplam / nakit / nakit dışı / ay); bakiye 50.000,00 AYNEN; Genel Bakış'ın geçici bloğu kalktı (nakit = cashOnly). Devirsiz dosyada ve devirli dosyanın başka günlerinde AYNEN |
| KDV-a | KDV Mahsup Fişi penceresi (GET vat-offset) + KDV Özeti (vatView) — devirli dosya, önceki yılda mahsupsuz ay | Alan yok; bilinen fark cümlesi yok | Yanıtta `oncekiYilMahsupsuz: { var, aylar }` (ör. `{ var: true, aylar: ['2025-11'] }`); pencerede YALNIZ var = true iken cümle (aşağıda AYNEN); devirsiz dosyada / öyle ay yokken `{ var: false, aylar: [] }`, cümle YOK |
| KDV-b | KDV Mahsup Fişi Oluştur — devredilmiş yılın ayı (≤ devir tabanı) | 409 + kilit cümlesi ('Aralık 2026 kapanmış dönemde (31.12.2026 ve öncesi); mahsup fişi yazılamaz.') | 409 + devrin cümlesi (aşağıda AYNEN); ön izleme `allowed: false`, `blocks[0]` aynı cümle (düğme pasif, neden görünür — bugünkü engel düzeni); veri tabanında fiş YOK. Devirsiz dosyada kilit cümlesi AYNEN |
| Ç | Devri Yenile — çakışma kalemi 'Ne Oldu' | '… 1 devir kalemini …: 03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem …' (cari / belge yok) | '… : Aynı Adlı Cari, <belge no> numaralı belge — 03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem 600,00 TL (önceki 1.200,00 TL).'; `cakisma[]` satırında `cariAd`, `belgeNo` |

## 2. DEĞİŞEN DOSYALAR (taban..uç; sunucu / istemci / test)
- server/lib/devir/devir-worker.mjs (+7/−) — B1 kökü. **SINIR DIŞI YAZIM — gerekçeli**: görev metninin YAZAR listesinde adıyla yok (YAZILMAZ listesinde de yok; D4a TUR 14'ün listesinde yok); B1'in kökü burada (değişmezler karma yevmiye yerine güncel kuralla baştan türetiyordu); iki satır (`book({ live: build() })`, `book()`), BM-D4A13-1 (2) emsali.
- server/lib/devir/renew.mjs (+12/−) — İş 7 (çakışma satırına cariAd / belgeNo). **SINIR DIŞI YAZIM — gerekçeli**: `cakisma[]` satırı renewConflicts çıktısından burada kurulur; görev metni alanları istedi, iletiler.mjs tek başına alanı üretemez. Karşılaştırma alanları AYNEN.
- server/lib/devir/iletiler.mjs ('pos-bekleyen' dokunulmadı) — 'takas-kesildi' iletisi (yeni), çakışma 'Ne Oldu' başı.
- server/routes/devir.mjs — renewTakasKod (takasın kendi kodu), renewTrashParent (benzersiz çöp klasörü), bekleyen 001 hazırlığı → 'bekleyen-hazirlik'.
- server/lib/devir/plan-reader.mjs (+5; YALNIZ B1 kökü ve 001 takası — K'nin kilitPlani / kaldirPlani okuması lock-guide'dan), server/lib/devir/preflight.mjs (kendi kilit kopyası kalktı).
- server/lib/lock-guide.mjs (YENİ, 101 satır; ledger.mjs'teki lockGuide gövdesi AYNEN), server/routes/ledger.mjs (YALNIZ taşıma; −100).
- server/lib/bank/money-lines.mjs (YALNIZ summary 'Bugün' CASE'leri), server/routes/overview.mjs (geçici K1 bloğu kalktı).
- server/app.mjs (YALNIZ resetData yanıtı ve denetim kaydı).
- server/routes/tax.mjs (oldPeriods / oncekiYilMahsupsuz; devredilmiş yıl reddi; GET vat-offset alanı).
- client/assets/hof-tax.js (YALNIZ koşullu bilinen fark cümlesi). hof-ui.css, permissions.mjs, invoices.mjs, migrations.mjs: DOKUNULMADI.
- Testler (yeni): test/devir-d4c4-b1, -neden, -sifirla-kilit, -kilit-tek-yer, -kdv, -cakisma, -k1-ozet (.test.mjs). Bilerek değişen beklentiler: test/devir-d3-kural, test/devir-d4a7-kural-farki-etkin-fis, test/kilit-bm-t5-3-251 (K — ön denetim cümlesi Dönem Kilidi'ninki oldu), test/devir-d4c2-yenile-kesinti, test/devir-d4c3-001-yenile-kesinti ('takas-kesildi' kodu), test/devir-d4c3-b5 (K1'e Kasa 'Bugün' denetimi eklendi).

## 3. TARAMA (ders 10 / 58 / 60 — komşu listesinin kaynağı)
Değişen işlevler: ledger.build/book (devir-worker), lockGuide / correctedThrough (ledger.mjs ↔ lock-guide.mjs ↔ preflight ↔ plan-reader), money-lines summary, overview, resetData, vatView / figureTable / vat-offset, renewConflicts / planItemsOf / iletiler kalemNedeni, runRenew catch / renewTrashParent. Çağıranlar uzaklık 2'ye kadar `git grep` ile + D4c TUR 3 listeleri (docs/kanit/2026-12-05/d4c3-komsu-utc-p*-liste.txt) + ders 60 (bütün mutabakat / güvenilirlik testleri) + kilit taraması (test/kilit*, test/*lock*) + kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) + bu turun yeni testleri. Üretici: docs/kanit/2026-12-05/d4c4-betik/liste.py.txt; liste: komsu-p1..p4-liste.txt.txt (503 dosya, dört parça; 'sonda' denemeleri hariç).

## 4. KIRMIZI / YEŞİL (iki TZ; eski = taban 5f07e01df ayrı seyrek kopya /dev/shm/d4c4-eski — ders 23)
| İş / test | Yeni UTC | Yeni İstanbul | Eski (taban) — kırmızı nedeni (iletide okundu) |
|---|---|---|---|
| B1 devir-d4c4-b1 | 1/1 | 1/1 | KIRMIZI: kuru koşu 'stopped' 'Devir Denetimi Tutmadı' (519 1.800 / 4.200) |
| Neden devir-d4c4-neden | 4/4 | 4/4 | 1/5: üç satır 'yenile:kilitli-dosya' ↔ beklenen 'takas-kesildi' / 'bekleyen-hazirlik'; donmuş saatte ikinci yenileme 'stopped' |
| F devir-d4c4-sifirla-kilit | 6/6 | 6/6 | 0/6: `kilit` alanı yok; devirli satırlarda 'unlocked' olayı |
| K devir-d4c4-kilit-tek-yer | 2/2 | 2/2 | 0/2: satır 1 ön denetimin kendi cümlesi; satır 2 olgu yok |
| K1 devir-d4c3-b5 (+Kasa) + komşular | 82/82 (iki TZ toplam) | | 1/2: Genel Bakış 'Bugün' devir açılışını sayıyor (blok kaldırılmış overview) |
| K1 devir-d4c4-k1-ozet | 1/1 | 1/1 | KIRMIZI: today 50.000, cash.today 50.000 |
| KDV devir-d4c4-kdv | 3/3 | 3/3 | 1/3: alan tanımsız; ileti kilit cümlesi |
| Çakışma devir-d4c4-cakisma (+d4c2-yenile) | 14/14 | 14/14 | 0/1: cümlede ad / belge no yok |
| Komşu dar koşular (UTC) | B1 48/48 · neden 21/21 · F 113/113 · K 20/20 + kilit grubu 146/146 · KDV 122/122 | K komşu 20/20 | — |

Not (K): kilit grubunun İLK koşusu (17f50d964, K'den önce) 123/124 — düşen test/kilit-bm-t5-3-251 'önce Ters Kaydet der' satırı: ön denetimin adımları artık Dönem Kilidi'ninki (bilerek değişen beklenti; 552a9ce3b'de güncellendi) → ikinci koşu 146/146 (d4c4-k-kilit-UTC.log ↔ d4c4-k-kilit2-UTC.log).

## 5. MUTANTLAR (ayrı kopya /dev/shm/d4c4-mut, c05a838a6; iki TZ; hepsi beklenen nedenle KIRMIZI = öldürüldü)
| Mutant | Kural | Sonuç (iki TZ) | Okunan neden |
|---|---|---|---|
| m1 | B1 düzeltmesi geri alındı | 0/1 | 'Devir Denetimi Tutmadı', 519 farkı |
| m2 | her takas kesilmesi 'kilitli-dosya' | 2/4 | 'yenile:kilitli-dosya' ↔ beklenen 'takas-kesildi' |
| m3 | F: değişmeyen kilitte de olay yazılır | 4/6 | 'ledger.period.locked' olayı fazladan |
| m4 | K: preflight eski kopyaya döner | 0/2 | eski "Önce … Ters Kaydet ile geri alın" cümlesi |
| m5 | K1: süzgeç yalnız nakit (Kasa) 'Bugün'de | ilk koşuda YAŞADI → eksik test: test/devir-d4c4-k1-ozet eklendi → 2/3 | today 50.000 |
| m6 | KDV: koşulsuz 'var' | 1/3 | devirsizde var true |
| m7 | KDV: arşiv döneminde kilit cümlesi / fiş | 2/3 | kilit cümlesi ↔ beklenen devrin cümlesi |
| m8 | Çakışma: belge no yok | 0/1 | belge no yok |
| 'mahsup yılı öbür seçenek' | İş 8 kodlanmadı | — | DENENMEDİ (İş 8 SONRAKİ DEVİR TURUNA) |

## 6. HIZ (temiz 100 bin — ana-kabul/temiz-100k, şirket 001, bugün 10.01.2027 sabit; her koşu TAZE kopyada; özel kilit `flock -x -w 3600`; iki sıra: UTC eski önce, İstanbul yeni önce; medyan ms, parantezde olay döngüsü en çok)
Üç ölçüm yapıldı: (1) hiz-* — ön izleme durumu yanlış alandan okunduğu için ön izleme / sıfırlama alanı GEÇERSİZ (yalnız POST süresi; betik hatası, ürün değil) ve sıra 1 / 3'te yük > 2 → yalnız bilgi; (2) hizb-* — betik düzeltildi (olc-d4c4b.mjs), DÖRT sıra da GEÇERLİ (1 dk yük 1,20–1,82); (3) hizk-* — Dönem Kilidi kaldırma 9 tekrar, dört sıra GEÇERLİ. Kilit beklemesi: 195 / 155 / 535 sn (hiz.log, hizb.log, hizk.log).

| Yol (hizb; geçerli) | UTC eski | UTC yeni | İstanbul yeni | İstanbul eski | Değerlendirme |
|---|---|---|---|---|---|
| Genel Bakış | 118,8 (125) | 118,2 (122) | 103,7 (115) | 109,7 (0) | aynı |
| Kasa | 1.139 (1.007) | 1.066 (978) | 901 (823) | 873 (772) | aynı (UTC −6 %, İstanbul +3 %; yön tutarsız) |
| KDV Mahsup Fişi GET (Eylül) | 3.440 (3.947) | 3.538 (3.741) | 3.315 (0) | 3.261 (0) | +2–3 % iki sırada (küçük; aşağıda not) |
| KDV Özeti (2026) | 1.898 | 1.817 | 1.723 | 1.707 | aynı |
| Devir ön izleme kilitsiz (done) | 14.201 (173) | 15.436 (210) | 14.331 (193) | 15.400 (164) | sıra etkisi (her çiftte İKİNCİ koşu yavaş); kod farkı yok |
| Devir ön izleme kilitli 30.06 (done) | 17.692 (144) | 19.515 (183) | 17.087 (138) | 18.536 (262) | sıra etkisi; kod farkı yok |
| Dönem Kilidi koy | 5.007 | 5.009 | 5.007 | 5.009 | aynı |
| Dönem Kilidi kaldır (hizk, 9 tekrar medyan) | 240 (10) | 147 (9) | 285 (12) | 147 (10) | sıra etkisi (her çiftte İLK koşu yavaş); kod farkı yok |
| Şirket Verisini Sıfırla (hareketler) | 3.367 (3.366) | 2.960 (0) | 3.641 (3.641) | 4.187 (0) | aynı (gürültü) |
Not (KDV Mahsup Fişi GET): GET artık defteri bir kez kurup hem fiş listesini hem `oncekiYilMahsupsuz`'u ondan okuyor (ikinci defter türetmesi YOK); +2–3 % iki sırada aynı yönde — ölçüm gürültüsü sınırında, kötüleşme sayılmadı; ana oturumun kabul ölçümü değerlendirir. Kötüleşen yol yok.

## 7. EKRAN GÖRÜNTÜLERİ
İş 6 cümlesi EKRANDA görüldü (sürdürme ajanı; betik docs/kanit/2026-12-05/d4c4-ekran-kdv/ekran-kdv.mjs.txt — veri programın KENDİ API'siyle, devir-d4c4-kdv'nin dünyası AYNEN: S-2511 10.11.2025 1.000 + KDV, S-2612 05.12.2026 2.000, A-2612 20.12.2026 4.000, Aralık 2026 mahsubu; devirsiz dosya + devirliKur kopyası; yol Raporlar › Tüm Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur, Aralık 2026 seçili). Görüntüler docs/kanit/2026-12-05/d4c4-ekran-kdv/{UTC,Europe_Istanbul}-kdv-mahsup-{devirsiz,devirli}-aralik.png + sonuc.json (iki TZ aynı):
| Dosya | Cümle | Engel / uyarı (ekranda) | Düğmeler |
|---|---|---|---|
| Devirsiz | YOK | 'Aralık 2026 zaten mahsup edildi. Yeniden yapmak için önce o mahsubu geri alın.' | Mahsup Fişini Oluştur pasif; Geri Al etkin |
| Devirli | VAR: 'Devirden önce mahsubu yapılmamış önceki yıl ayı (Kasım 2025) dönemleriyle birlikte açılış olarak bu yıla devretti; KDV Özeti'ndeki Önceki Dönemden Devreden satırı devir yapılmamış dosyadakinden farklı görünebilir (hesap bakiyeleri aynıdır).' | devrin 409 cümlesi (§13 AYNEN) + 'Aralık 2026 ayında KDV hareketi (391 / 191) ve devreden KDV yok; mahsup edilecek tutar yok.' | Mahsup Fişini Oluştur pasif |
Sayfa hatası yok (iki TZ). Betiğin çıkışı 0 ('EKRAN-KDV: GEÇTİ'); kanit.mjs hükmü 'BELİRSİZ (özet satırı tanınmadı)' — betik node:test / senaryo özet satırı basmıyor; kanıt sonuc.json + görüntüler.
GÖRÜNÜM GÖZLEMİ (ders 57 — ana oturum değerlendirsin; kod DEĞİŞTİRİLMEDİ): cümle var olan `.hof-tax-warn` sınıfını kullanıyor (ön izlemenin `view.warnings` uyarılarıyla aynı: kalın, uyarı rengi, gövde puntosu) ve düğme satırının ALTINDA, 'Mahsup Edilen Aylar' başlığının üstünde duruyor; komşu engel cümleleri (`.hof-form-error`) küçük kırmızı ve düğmelerin ÜSTÜNDE. Görüntüde bilgilendirme cümlesi pencerenin en göze batan yazısı ve engellerden ayrı yerde. Öneri (D5'E §29 madde 5): cümleyi düğmelerin üstüne (uyarıların yanına) ya da sakin bilgi stiline almak + e2e'de hesaplanmış stil denetimi. Sürdürmede yapılmadı: görev metni yeni kodu yalnız kendi değişikliğimin yeniden üretilmiş kırmızısına bağlıyor; bu bir test kırmızısı değil, görünüm kararı.
e2e senaryolarının kendi görüntüleri (EKRAN_DIR) not defterinde: /tmp/claude-0/s/464153500745/scratchpad/d4c4/ekran (47 MB; depoya alınmadı).

## 8. B1 TABLOSU
Veri: test/fixtures/d4a13-dka611/v249-251.sqlite.gz (v2.4.9 ccf0b0cab → v2.5.1 2525b2f98 GERÇEK koduyla üretilmiş; sha256 ef74dd5c…; 'Haziran Öğrencisi' Excel kartı kilitten sonra) + Kural Farkı Düzeltme Fişi 'Fiş 2026-000001' 01.12.2026 (519 A 2.400 / 602 B 2.400).
| Adım | Taban (iki TZ) | Bu tur (iki TZ) |
|---|---|---|
| Fiş yazımı | 200 | 200 |
| Canlı Mutabakat | yeşil | yeşil |
| Ön izleme | done | done |
| Kuru koşu | **stopped** — 'Devir Denetimi Tutmadı' | done |
| Takaslı devir | — | done; yeni yılın Mutabakat'ı yeşil |
| 519 açılışı (yeni yıl) | — | alacak 1.800,00 = devirsiz |
| 120 / Cari Mizanı / cari bakiye | — | devirli = devirsiz |
Taban iletisi (dört alan, AYNEN — docs/kanit/2026-12-05/d4c4-is0/b1-taban-UTC.out): Başlık 'Devir Denetimi Tutmadı'; Ne Oldu 'Hazırlanan kopyalarda devrin denetimi tutmadı: Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır, Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri (Hesap, Alt Hesap, Cari) ve Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı). İlk 2 fark: 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 1.800,00 TL, bulunan alacak yönünde 4.200,00 TL; 519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 4.200,00 TL, bulunan alacak yönünde 1.800,00 TL.'; Neden / Ne Yapmalı / Nereye: iletiler.mjs 'Devir Denetimi Tutmadı' dalı (değişmedi).
KÖK (satır): plan karma yevmiyeyi okur (plan-reader.mjs:653–654 `ledger.book({ to: K, live })` — kilitli dönem donmuş satırlardan), değişmezler ise güncel kuralla baştan türetiyordu (devir-worker.mjs:92 `ps.ledger.build()` ve :152 `services.ledger.build()`) → fişin düzelttiği fark değişmezlerde İKİ KEZ (602 +2.400, 519 −4.200). Fişin 519 satırı alt hesaba / cariye bağlı DEĞİL (TUR 13'ün 'yanlış alt hesap' kuşkusu değil). DÜZELTME: değişmezler de karma yevmiyeyi okur (`book({ live: build() })`, `book()`).
EKSİK (DEVİR NEDEN DURDU): dosya GERÇEKTEN tutarsızken çıkan 'Devir Denetimi Tutmadı' iletisinin teknik 'Ne Oldu' cümlesi ('Hazırlanan kopyalarda … 6 / 7 Sınıfı Sıfır …') bu turda DEĞİŞMEDİ — 'SONRAKİ DEVİR TURUNA' (aşağıda).

## 9. NEDEN TABLOSU (Devri Yenile takas kesilmesi)
| Tetik | Eski ileti | Yeni ileti (AYNEN) | Test |
|---|---|---|---|
| Takas dosya kullanımı dışında kesildi (ad çakışması ENOTEMPTY / EEXIST, geri dönüşte ENOENT, test kancası takasKes) | 'Devir Dosyası Kullanımda' + virüs önerisi | Başlık 'Yenileme Yerine Konurken Kesildi'; Ne Oldu 'Yenilenmiş arşiv ve yeni yıl dosyası yerine konurken beklenmeyen bir dosya sorunu çıktı ve takas tamamlanamadı'; Neden 'Yarım kalan takas uygulanmaz; şirket ve arşivi yenilemeden önceki hâlinde bırakıldı'; Ne Yapmalı ["Devri Yenile'yi yeniden başlatın", "Sorun sürerse Yönetim › Sistem › Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin"]; Nereye: Yıl Sonu Devri; Güvence 'Şirketin verisi ve arşivi yenilemeden önceki hâlinde' | devir-d4c4-neden '002 — takas kesildi' |
| Dosya gerçekten kullanımda (EPERM / EBUSY / EACCES, yeniden denemeden sonra) | 'Devir Dosyası Kullanımda' | AYNEN: Başlık 'Devir Dosyası Kullanımda'; Ne Oldu 'Yenilemenin son adımında şirketin dosyası ya da arşiv klasörü başka bir program tarafından kullanıldığı için taşınamadı'; Neden 'Dosya kullanımdayken arşiv ve yeni yıl birlikte değiştirilemez'; Ne Yapmalı ["Şirketin klasörünü açık tutan programları (yedekleme, eşitleme, virüs tarayıcı) kapatın", "Devri Yenile'yi yeniden başlatın"] | '002 — dosya gerçekten kullanımda' (EPERM kancası) |
| 001'de bekleyen başka hazırlık | 'Devir Dosyası Kullanımda' | var olan 'Bekleyen Başka Bir İşlem Var' (AYNEN: Ne Oldu 'İlk şirkette (001) program yeniden başlatılınca uygulanacak başka bir işlem (yedekten geri yükleme, devir ya da devri geri alma) bekliyor'; …) | '001 — bekleyen başka bir 001 hazırlığı' |
| Donmuş saatte iki ardışık 001 yenilemesi (çöp klasörü ad çakışması) | ikincisi 'Devir Dosyası Kullanımda' | ileti YOK — ikisi de done | '001 — DONMUŞ saatte iki ardışık' |
| Gerçek kilitli dosya (Windows'taki gibi açık tutulan) | — | Linux'ta açık tutmak rename'i engellemez; YALNIZ test kancasıyla (EPERM) denendi → DOĞRULANMADI (Windows CI) | — |

## 10. F TABLOSU (iki TZ × iki kip: hareketler / hepsi — 6/6)
| Durum | Kilit önce | Yanıt `kilit` | `unlocked` | Veri tabanı kilidi | Denetim kaydı |
|---|---|---|---|---|---|
| Devirli | 03.01.2027 | { onceki 2027-01-03, sonraki 2026-12-31, devirTabani 2026-12-31 } | '' | 2026-12-31 | ledger.period.locked (2027-01-03 → 2026-12-31) |
| Devirli | 31.12.2026 (= taban) | { onceki = sonraki = devirTabani = 2026-12-31 } | '' | 2026-12-31 | YOK |
| Devirsiz | 30.06.2026 | { onceki 2026-06-30, sonraki '', devirTabani '' } | 2026-06-30 (AYNEN) | '' | ledger.period.unlocked (AYNEN) |
Hız ölçümünde (100 bin, devirsiz) yanıt `kilit: { onceki: '2026-06-30', sonraki: '', devirTabani: '' }` okundu (hizb-2 / 3).

## 11. K TABLOSU (tek tablo — devir-d4c4-kilit-tek-yer; iki TZ)
| Kilit yeri | Fiş | Ön denetim adımları = Dönem Kilidi 409 adımları? | Adım türleri (elle yazılmış beklenti) |
|---|---|---|---|
| 31.12.2026 (K) | bir (01.01.2027; düzelttiği 31.12.2026) | AYNI | ters 2027-01-01 → hedef 2026-12-30 (kilit adımı yok) |
| 02.01.2027 | bir | AYNI | kilit 2026-12-31 → ters 2027-01-01 → hedef |
| 03.01.2027 | iki (+04.01.2027; düzelttiği 03.01.2027) | AYNI | ters 2027-01-04 → kilit 2026-12-31 → ters 2027-01-01 → hedef |
| 06.01.2027 | iki | AYNI | kilit 2027-01-03 → ters 2027-01-04 → kilit 2026-12-31 → ters 2027-01-01 → hedef |
| 2.5.1 verisi (v2.4.9 kilidi + fiş 01.12.2026; kilit 02.01.2027) — Kilidi Kaldır yolu | bir | AYNI (alt defter iletisi = sunucunun Kilidi Kaldır reddi) | kilit 2026-11-30 → ters → hedef |
Taban: her satırda ön denetimin kendi cümlesi ('Önce … Ters Kaydet ile geri alın …') — KIRMIZI. Dönem Kilidi iletileri eski ↔ yeni bayt bayt aynı (kilit komşuları 146/146).

## 12. K1 TABLOSU
| Gün / dosya | Kasa 'Bugün' (giriş / çıkış) | Genel Bakış 'Bugün' | Bakiye |
|---|---|---|---|
| 01.01.2027, devirli (2026-12-10 giriş 50.000) — taban | 50.000 / 0 | nakit düzeltiliyordu (geçici blok), toplam / nakit dışı 50.000 | 50.000 |
| 01.01.2027, devirli — bu tur | 0 / 0 (toplam, nakit, nakit dışı, ay) | 0 | 50.000 |
| Devirsiz ve devirli dosyanın başka günleri | eski = yeni (devir-d4c3-b5 + banka-210-* + d4a12-is5 + d4a10-sur7, 82/82) | eski = yeni | eski = yeni |
Not (m5): `noncash.today` yalnız banka servisi yokken (eski yol) okunur; yeni test üç alanı da okur.

## 13. KDV TABLOSU (devir-d4c4-kdv; iki TZ 3/3)
| Senaryo | Yanıt / ileti | Veri tabanı |
|---|---|---|
| Devirli, Kasım 2025 mahsupsuz | `oncekiYilMahsupsuz: { var: true, aylar: ['2025-11'] }` | — |
| Aynı veri devirsiz | `{ var: false, aylar: [] }` | — |
| Devirli, önceki yılda mahsupsuz ay yok | `{ var: false }` (koşulsuz gösterilmez) | — |
| Devirli, Aralık 2026 (≤ taban) Mahsup Fişi Oluştur | 409: 'Aralık 2026 devredilmiş yılda (2026 yılı 31.12.2026 kesim günüyle devredildi; o yılın hareketleri arşivde); mahsup fişi bu dosyada yazılamaz. Geçen yılın mahsubunu düzeltmek için Yönetim › Yıl Sonu Devri'nde Devri Yenile'yi kullanın.' ; ön izleme allowed false, blocks[0] aynı | mahsup fişi sayısı DEĞİŞMEDİ |
| Devirsiz, kilitli ay | 409: kilit cümlesi AYNEN ('… kapanmış dönemde (… ve öncesi); mahsup fişi yazılamaz.') | değişmedi |
Pencere cümlesi (AYNEN; hof-tax.js; yalnız var = true iken): 'Devirden önce mahsubu yapılmamış önceki yıl ay(ları) (<aylar, en çok 6 + "ve N ay daha">) dönemleriyle birlikte açılış olarak bu yıla devretti; KDV Özeti'ndeki Önceki Dönemden Devreden satırı devir yapılmamış dosyadakinden farklı görünebilir (hesap bakiyeleri aynıdır).'
Gözlem (arşiv dosyasının kendisi): 2026 arşivi açıkken ön izleme 200 / allowed false (iki neden: 'Aralık 2026 zaten mahsup edildi…', 'Aralık 2026 kapanmış dönemde…'); yazma 403 '2026 arşivi yalnız görüntülenir; kayıt eklenemez, değiştirilemez, silinemez.' — bu turda değişmedi.
Not: 409 iletisi bugünkü KDV engel düzeninde tek cümledir (devir iletisi değil; dört alanlı devir iletisi biçimine alınmadı — KDV penceresinin engel listesi tek cümle bekliyor).

## 14. ÇAKIŞMA İLETİSİ (AYNEN; devir-d4c4-cakisma, iki aynı adlı cari, çakışma yalnız B'nin faturasında)
'Düzeltme, yeni yılda ona bağlı kayıt bulunan 1 devir kalemini bağlı tutarın altına indiriyor ya da kaldırıyor: Aynı Adlı Cari, <B faturasının belge no'su> numaralı belge — 03.01.2027 tarihli tahsilat 1.000,00 TL, düzeltilen kalem 600,00 TL (önceki 1.200,00 TL).' — test A'nın numarasının YAZILMADIĞINI da denetler. Alanlar yoksa (eski iş kaydı) cümle AYNEN eski.

## 15. MAHSUP TABLOSU ('Sırayla Mahsup Et')
İş 8 kodlanmadı — 'SONRAKİ DEVİR TURUNA'. Tablo yok.

## 16. İŞ 9 FARK TABLOSU (Mahsup Et'te devir kalemi; aynı veri devirsiz ↔ devirli; UTC ve İstanbul AYNI)
Veri: cari 'Hem Müşteri Hem Tedarikçi'; 10.12.2026 satış 1.000 + KDV %20 = 1.200,00 açık; Aralık KDV mahsubu; devir K = 31.12.2026 (devirliKur, NOW 05.01.2027); yeni yılda 05.01.2027 alış 500 + KDV = 600,00 açık; alış faturasında Mahsup Et 600,00, tarih 05.01.2027. Ham çıktı: docs/kanit/2026-12-05/d4c4-mahsup-sonda-UTC.log, d4c4-mahsup-sonda2-UTC.log; yamalı: d4c4-mut-yama-is9-{UTC,Europe_Istanbul}.log. Sonda: docs/kanit/2026-12-05/d4c4-betik/mahsup-sonda*.test.mjs.txt.

| Ölçü | Devirsiz | Devirli (bu tur) | Devirli + öneri yaması (geçici, ayrı kopyada; commit'lenmedi) |
|---|---|---|---|
| Mahsup penceresinin adayı | Fatura FIS2026000000001 açık 1.200,00 | Satır 'Borç Yaz' 1.200,00 ('Devir: FIS2026000000001 (10.12.2026)') — devir kalemi | aynı |
| Kayıt (POST) | 200 | 200 | 200 |
| Saklanan karşı belge | counter_type invoice | counter_type entry, counter_id devir-2026-kalem-inv:invoice-… | aynı |
| Cari bakiyesi | 600,00 | 600,00 | 600,00 |
| 120 Hesap Mizanı (2027) | 600,00 | 600,00 | 600,00 |
| Alış faturası sonra: açık / ödenen / kapatanlar | 0 / 600 / [Mahsup 600] | **600 / 0 / []** — fatura AÇIK kalıyor | 0 / 600 / [Mahsup 600] = devirsiz |
| Karşı belgenin kalanı (Mahsup penceresi) | satış kapandı (aday yok) | kalem 600,00 | kalem 600,00 |

FARK: devirli dosyada Mahsup Et kaydediliyor, karşı devir kaleminin kalanı düşüyor (1.200 → 600; invoices.mjs offsetCandidates 'used' toplamı), cari bakiyesi ve 120 doğru; ama ALIŞ FATURASI kapanmıyor (açık 600, Ödeme Durumu 'Açık', kapatanlar boş). Açık kalemler toplamı ≠ bakiye görünümü: kalem 600 alacak + alış 600 borç açık (net 0) ↔ bakiye 600.

KÖK NEDEN (okundu, kodlanmadı): server/lib/obligation-queue.mjs — withDevir (3) BM-T2-1 = (b) fatura sınıfı devir kalemini kuyrukta `inv:devir-<yıl>-kalem-inv:…` anahtarıyla kurar (satır ~243, devirKey); Mahsup Et satırı ise karşı belgeyi `counter_type = 'entry'` ile saklar (Mahsup penceresi kalemi 'Borç Yaz' satırı olarak sunuyor) ve '0: Mahsup Et' döngüsü (satır ~805) karşı belgeyi `line:<id>` anahtarıyla arar → b bulunamaz → KİLİT 4b-3'ün devir dalı (devirB) da, olağan dal da çalışmaz (`if (!a || !b) continue`) → mahsup kuyrukta YOK SAYILIR. Devirsiz dosyada Borç Yaz satırıyla mahsup alış faturasını kapatır (test/fatura-217.test.mjs 'Alacak Yaz satırı mahsupta karşı belge olabilir' — paid +300) → devirli ≠ devirsiz.

NEDEN KODLANMADI: düzeltme invoices.mjs offsets uçlarında değil, kuyruğun anahtar aramasında (obligation-queue.mjs — bu turda YAZILMAZ; KİLİT 4b-3'ün alanı). invoices.mjs tarafında karşı belgeyi `counter_type = 'invoice'` diye saklamak bütünlük denetimini (integrity.mjs invoice:offset — ci.id IS NULL) ve 'used' toplamını bozar; ≤ 40 satırlık temiz bir invoices.mjs düzeltmesi yok.

YAMA SONUCU (ayrı kopyada, iki TZ): açık 0 / ödenen 600 / kapatan Mahsup 600; bakiye 600; 120 = 600; karşı kalem kalanı 600 → devirli = devirsiz (tablonun son sütunu).

## 17. O2 İKİ ŞİRKET TABLOSU
İş 10 kodlanmadı / koşulmadı — 'SONRAKİ DEVİR TURUNA'. Tablo yok.

## 18. DERS 59 TABLOSU (her kalıcı kabul testinin başında AYNEN yorum)
| Test | Hangi yanlış kod geçerdi? / ayırt edici veri |
|---|---|
| devir-d4c4-b1 | Taban (değişmezleri baştan türetme) kuru koşuda stopped — kırmızı. Planı da baştan türeten kod (iki taraf aynı yanlış) devri 'done' yapardı ama 519 açılışı 4.200 olurdu (devirsiz 1.800) ve 602'nin 2.400'ü kapanış fişine girerdi — 519 devirsizle karşılaştırıldığı için kırmızı. Fişin 519 satırını başka alt hesaba / cariye bağlayan kod: Hesap Planı Mizanı'nın 519 satırı ayrışır — kırmızı. Tutarlar 2.400 / 600 / 1.800 ayrık. Ayırt edemediği: yok. |
| devir-d4c4-neden | Her kesilmeyi 'kilitli-dosya' sayan kod (taban): takasKes satırı kırmızı. Her kesilmeyi 'takas-kesildi' sayan kod: EPERM satırı kırmızı. Bekleyeni takas-kesildi sayan: 001 bekleyen satırı kırmızı. Çöp adı benzersiz değilse: donmuş saat satırı kırmızı. |
| devir-d4c4-sifirla-kilit | Her durumda 'unlocked' yazan (taban): devirli iki satır kırmızı. Kilit değişmese de olay yazan: 'kilit = taban' satırı kırmızı. Sonraki kilidi '' bildiren: devirli satırlar kırmızı. Devirsizde 'unlocked'ı boşaltan: devirsiz satır kırmızı. Kilit günleri 03.01.2027 / 31.12.2026 / 30.06.2026 ayrık. Ayırt edemediği: yok. |
| devir-d4c4-kilit-tek-yer | Ön denetimin kendi kopyası (taban): her satırda ilk adım farklı. Kilit adımını her zaman yazan: (a) ve (c) kırmızı. Hiç yazmayan: (b) (c) (d) kırmızı. Sırayı ters kuran: (c) (d) kırmızı. Kilidi Kaldır yolunu iniş planından okuyan: 2.5.1 satırı kırmızı. Ayırt edemediği: kilit fişin önünde / iki fişin arasında (API'yle kurulamaz) — DENENMEYEN. |
| devir-d4c4-k1-ozet | Süzgeci yalnız nakit 'Bugün'de tutan (m5): toplam 'Bugün' 50.000 — kırmızı. Süzgeçsiz taban: üç alan 50.000 — kırmızı. Açılışı bakiyeden de düşen: bakiye 50.000 denetimi kırmızı. |
| devir-d4c4-kdv | Koşulsuz 'var: true': devirsiz ve 'eski ay yok' satırları kırmızı. Ay listesini devirsiz dosyanın mahsupsuz aylarından ya da devredilen yıldan alan: ['2025-11'] satırı kırmızı. Reddetmeyip fiş yazan: 409 + fiş sayısı kırmızı. Ayırt edemediği: yok. |
| devir-d4c4-cakisma | Alansız eski cümle (taban): belge no / ad satırı kırmızı. Belge numarasını öbür kalemden alan kod: A'nın numarasını yazar — kırmızı. |

## 19. DEVİRSİZ EŞDEĞERLİK
| Yol | Devirsiz dosyada eski ↔ yeni |
|---|---|
| Dönem Kilidi iletileri (PUT period-lock 409, Kilidi Kaldır) | bayt bayt aynı (kilit grubu 146/146, K komşuları 20/20, iki TZ) |
| Kasa / Genel Bakış özeti | aynı (K1 komşuları 82/82) |
| Şirket Verisini Sıfırla | `unlocked` ve 'unlocked' olayı AYNEN; yalnız yeni `kilit` alanı (F devirsiz satırı) |
| KDV Mahsup Fişi / KDV Özeti | yalnız yeni alan `{ var: false, aylar: [] }`; kilit cümlesi AYNEN (KDV komşuları 122/122) |
| Devri Yenile iletileri | yalnız devirli dosyada var (devirsiz dosyada yenileme yok) |
| Defter / cari kâhini | §21 |

## 20. GÖÇ
Göç YOK (migrations.mjs dokunulmadı; göç 65 gerekmedi). Şema değişmedi.

## 21. KÂHİN VE MUHASEBE SÜRÜCÜSÜ (kâhin DEĞİŞMEDİ; taban ↔ bu tur)
| Koşu | Taban UTC | Taban İstanbul | Bu tur UTC | Bu tur İstanbul |
|---|---|---|---|---|
| test:kahin-defter | 187 denetim · 0 fark · 0 red · 0 yakalanmayan mutasyon | aynı | aynı | aynı |
| test:kahin-cari | 129 senaryo (12 atlanan — 2.4.5 kararı) · 29.806 / 29.806 · 30.417 denetim · 0 fark · 7 bilinen sınır · 611 yapım aşaması (Cari kâhini 36 2, GÖ 245, K1–K5 11, Ç5-C 353) · GEÇTİ (716 sn) | — (görev metni istemedi) | AYNI sayılar · GEÇTİ (742 sn) | AYNI sayılar · GEÇTİ (698 sn) |
| Muhasebe sürücüsü p1 (s1; iki TZ tek koşuda, 96 senaryo) | node:test 9.336 / 9.172 / 138 başarısız / 0 / 26 atlanan; sınıflar AYNI 9.000 · U 172 · P 6 · K 94 · R 2 · SINIFLANMADI 12 · ÖLÇÜLEMEDİ 24 · SUSMA 2 | (aynı koşu) | sayılar ve sınıflar BİREBİR aynı; satır satır TEK fark s139a 'kural-farki-fis-yeni-yilda' iletisinin adımları (iki TZ) | (aynı koşu) |
| Muhasebe sürücüsü p2 (s0, s2–s9, gp0, ras; iki TZ tek koşuda, 98 senaryo) | 12.538 / 12.098 / 24 başarısız / 0 / 416 atlanan; AYNI 11.264 · U 834 · P 12 · K 0 · R 0 · SINIFLANMADI 4 · ÖLÇÜLEMEDİ 396 · SUSMA 20 | (aynı koşu) | satır satır ÖZDEŞ (fark 0) | (aynı koşu) |
Sürücünün 'başarısız' sayıları sürücünün kendi sınıf düzeninin (U / P / K / R / SINIFLANMADI / ÖLÇÜLEMEDİ) sayımıdır; taban ↔ bu tur aynı (kanıt d4c4-surucu-{eski,yeni}-p{1,2}.{json,log} + -ozet.json). Değişen satırların nedeni: yalnız s139a 'kural-farki-fis-yeni-yilda' (iki TZ) — taban '… Kural Farkı Düzeltme'de bu fişi Ters Kaydet ile geri alın. (2) … 30.12.2026 … (kilit geriye alınır)' → bu tur '(1) … Yazılmış Düzeltme Fişleri'nden Fiş 2027-000001 için Ters Kaydet'i seçin (ters kayıt fişin kendi tarihiyle yazılır: 01.01.2027). (2) Sonra Dönem Kilidi'nde … 30.12.2026 … o dönemde fark hâlâ varsa program yeni düzeltme fişini önerir.' = İş 4 (K; S-DKK4A-1 = A — ön denetim adımları Dönem Kilidi'nin adımlarıyla tek yerden). Satır K sınıfında kalıyor (K sayısı 94 → 94). Taban ↔ bu tur aynı kalan dikkat satırları: s165 kâhinin senaryo hatası ('Sırayla Mahsup Et — 2026 yılında mahsupsuz ay yok'; İş 8 yok), s163 kdv-mahsup-yapilmamis / s170a 519 / 602 SINIFLANMADI. Kâhinin sonraki bakımına girdi: s139a ileti adımları (K) ve §30'daki maddeler.

## 22. KOMŞU TABLOSU (son kod; parça listeleri docs/kanit/2026-12-05/d4c4-betik/komsu-p*-liste.txt.txt — dosya adları orada TEK TEK)
| Parça | Dosya | UTC (tests / pass / fail / cancelled / skipped) | İstanbul |
|---|---|---|---|
| p1 | 126 | 1.148 / 1.148 / 0 / 0 / 0 (286 sn) | 1.148 / 1.148 / 0 / 0 / 0 (361 sn) |
| p2 | 126 | 1.349 / 1.349 / 0 / 0 / 0 (229 sn) | 1.349 / 1.349 / 0 / 0 / 0 (312 sn) |
| p3 | 126 | 1.429 / 1.429 / 0 / 0 / 0 (383 sn) | 1.429 / 1.429 / 0 / 0 / 0 (433 sn) |
| p4 | 125 | 1.235 / 1.235 / 0 / 0 / 0 (552 sn) | 1.235 / 1.235 / 0 / 0 / 0 (815 sn; yük 6–9 — kâhin zinciri ve paralel ajan) |
| TOPLAM | 503 | 5.161 / 5.161 (çıkış 0 × 4; iptal / atlanan 0) | 5.161 / 5.161 (çıkış 0 × 4; iptal / atlanan 0) |
İstanbul parçaları sürdürme ajanınca koşuldu (kanıt d4c4-komsu-p{1..4}-Europe_Istanbul.{json,log}; kod 86653d243 ile aynı — aradaki commit'ler yalnız belge / kanıt; kanit.mjs 'kirli' 0).
DERS 60 satırları (listede; dosya adlarıyla): mutabakat — test/mutabakat-cekirdek (p1), test/mutabakat-yil-donumu (p2), test/mutabakat-213 (p3), test/banka-210-mutabakat-araci, test/mutabakat-araci-uyari-250 (p4); güvenilirlik — test/guvenilirlik-221-rastgele (p1), -ariza, -tatbikat (p2), -bulgular (p3), -goc (p4); kaynak tarayıcılar — test/ci-kapi-listesi, test/platform-tasinabilirlik (p1), test/kanit-araci (p3), test/lisans-servisi-izolasyonu, test/yazim-duzeni (p4); kilit taraması (test/kilit*.test.mjs, test/*lock*.test.mjs) — depodaki 20 dosyanın 20'si listede. package.json'daki koşular kısa ayarla ayrıca (sürdürme ajanı, UTC, son kod): `npm run test:mutabakat -- --islem 1000 --tohumlar 1` GEÇTİ (119 sn; 'Her işlemden sonra Kasa, cariler, stok, taksit kartları, faturalar, çek/senet ve ana defter kuruşu kuruşuna tutarlı'; mutabakat kapısı ortanca 27 ms, en çok 132 ms) · `npm run test:guvenilirlik -- --islem 1000 --tohumlar 1 --taban hepsi` GEÇTİ 2 / 2 (448 sn; taban 'bos' ve 'surum-2.0.19-zincir', her biri 1.000 işlem + 1.001 değişmez kural turu; 162 + 155 yedek, 63 + 69 geri yükleme, yanlış şirkete denemelerin hepsi 409) — kanıt d4c4-d60-{mutabakat,guvenilirlik}-1000x1-UTC.{json,log}, betik d4c4-betik/d60.sh.txt. Uzun koşular (5.000 × 10, 10.000 × 5 × 2) son adayda.
Tam `npm test` KOŞULMADI (görev metni: ana oturum D4a TUR 14 + D4c TUR 4 birleşiminde bir kez).

## 23. UÇTAN UCA (e2e; iki TZ)
26 senaryo × iki TZ — her TZ'de 909 / 909 denetim, 52 koşunun hepsi çıkış 0 (kanıt d4c4-e2e-<ad>-{UTC,Europe_Istanbul}.{json,log}; betik d4c4-betik/e2e.sh.txt — iki parça a / b, her biri < 30 dk; tek senaryo e2e-tek.sh.txt; ESKI = taban seyrek kopyası, D5_V251 = v2.5.1 arşivi). Seçim: hof-tax.js'e (KDV), değişen iletilere (Dönem Kilidi, Devri Yenile, sıfırlama), Kasa / Genel Bakış'a dokunan senaryolar + 225 ve tarih-form-tarama.
| Senaryo | UTC | İstanbul |
|---|---|---|
| 225 | 57/57 (34 sn) | 57/57 (31 sn) |
| bkt1-bildirim-252 | 23/23 (32 sn) | 23/23 (31 sn) |
| d5-devir-252 | 76/76 (39 sn) | 76/76 (39 sn) |
| d5-v251-devir-252 | 17/17 (11 sn) | 17/17 (9 sn) |
| d5t2-devirsiz | 23/23 (499 sn) | 23/23 (284 sn) |
| d5t2-v251 | 24/24 (20 sn) | 24/24 (21 sn) |
| d5t2-yenile | 73/73 (48 sn) | 73/73 (47 sn) |
| d5t3-001 | 72/72 (46 sn) | 72/72 (42 sn) |
| d5t3-b5 | 25/25 (37 sn) | 25/25 (26 sn) |
| d5t3-bekleme | 21/21 (13 sn) | 21/21 (10 sn) |
| d5t3-v251 | 20/20 (19 sn) | 20/20 (16 sn) |
| defter-243 | 33/33 (30 sn) | 33/33 (28 sn) |
| donem-kilidi-ilerleme-250 | 39/39 (49 sn) | 39/39 (48 sn) |
| kdv-devreden-251 | 14/14 (8 sn) | 14/14 (6 sn) |
| kdv-donemi-250 | 23/23 (20 sn) | 23/23 (19 sn) |
| kdv-kayitsiz-atlama-252 | 22/22 (15 sn) | 22/22 (13 sn) |
| kdv-mahsup-sonrasi-251 | 57/57 (31 sn) | 57/57 (28 sn) |
| kdv-zincir-251 | 12/12 (7 sn) | 12/12 (6 sn) |
| kilit-kural-farki-251 | 12/12 (7 sn) | 12/12 (7 sn) |
| kilit3-takvim-252 | 9/9 (10 sn) | 9/9 (9 sn) |
| kilit4a-252 | 35/35 (12 sn) | 35/35 (11 sn) |
| kilit4b1-252 | 51/51 (21 sn) | 51/51 (19 sn) |
| kilit4b2-252 | 63/63 (25 sn) | 63/63 (22 sn) |
| kilit4b3-252 | 22/22 (18 sn) | 22/22 (17 sn) |
| tarih-form-tarama-252 | 14/14 (145 sn) | 14/14 (134 sn) |
| ui251-gorunum | 72/72 (45 sn) | 72/72 (43 sn) |
Not: d5t2-devirsiz'in İLK koşusu iki TZ'de betik hatasıyla düştü (ürün değil): UTC'de ESKI kopyası verilmemişti, İstanbul'da CIKTI bir klasöre veriliyordu ('EISDIR', 23 / 24); betik düzeltilip (ESKI + CIKTI=<klasör>/cikti.json) yeniden koşuldu, ikisi 23 / 23. Zincir günlüğü d4c4-betik/e2e-IST-zincir.log.txt ilk çıkışı (1) gösterir; tablodaki satır yeniden koşunun kanıtıdır.

## 24. DEVİR NEDEN DURDU (eklenen / değişen / kaldırılan)
- EKLENEN: 'yenile:takas-kesildi' — Başlık 'Yenileme Yerine Konurken Kesildi' (dört alan §9'da AYNEN).
- DEĞİŞEN (tetik): bekleyen 001 hazırlığında 'yenile:kilitli-dosya' yerine var olan 'yenile:bekleyen-hazirlik' ('Bekleyen Başka Bir İşlem Var').
- DEĞİŞEN (Ne Oldu başı): çakışma kalemi '<cari adı>, <belge no> numaralı belge — …' (§14 AYNEN).
- DEĞİŞEN (ön denetim adımları): 'kural-farki-kilit' ve 'kural-farki-fis-yeni-yilda' iletilerinin adımları artık Dönem Kilidi'nin adımları (§11) — eski: 'Önce … fişini Ters Kaydet ile geri alın; fiş etkinken kilit … gününe alınamaz' + '… (kilit geriye alınır)'.
- KDV (devir iletisi değil ama devirle ilgili ret): §13 409 cümlesi AYNEN.
- KALDIRILAN: yok. İç kod / İngilizce ileti gösterilmiyor (iletiDenetimi testte boş).

## 25. KURU BİRLEŞİM (bitişte; `git merge-tree --write-tree HEAD <hedef>`)
Okuma 05.12.2026 ~16:05 UTC (uzak uçlar `git ls-remote` ile; HEAD = 152118457, yalnız belge / kanıt commit'leri sonradan eklendi — sunucu / istemci farkı aynı):
| Hedef | Uç | Ortak ata | Sonuç |
|---|---|---|---|
| Çalışma dalı claude/epic-thompson-w0lc2l | b6e2bdaab | 5ac280c87 (t252-snm7) | ÇAKIŞMASIZ (ağaç aafcb102f) |
| D4a TUR 14 yedek dalı claude/ajan-252-d4a14 | a37b1274e (sürdürme ucu) | 5f07e01df (ortak taban) | ÇAKIŞMASIZ (ağaç 803941746) |
| Üçlü (ben + D4a TUR 14, sonra çalışma dalı) | — | — | ÇAKIŞMASIZ (ağaç 1aa7857c1) |
Ortak sunucu / istemci dosyası YOK: D4a TUR 14'ün o ana kadarki farkı server/lib/devir/open-items.mjs, server/lib/devir/plan.mjs, server/lib/receivable-aging.mjs (benimkilerle kesişim boş). D4a TUR 14 sürüyor — ucu ilerledikçe ana oturum birleşimde yeniden dener.
YENİDEN OKUMA (bitişte, 05.12.2026 ~17:45 UTC; HEAD = 8729ee727, kod 86653d243 ile aynı): çalışma dalı 9217ea04b (ata 5ac280c87; o atadan beri server/ client/ farkı YOK) → ÇAKIŞMASIZ (ağaç 567d8e301); D4a TUR 14 yedek dalı 0d0a97905 (ata 5f07e01df; server/ farkı hâlâ yalnız open-items.mjs, plan.mjs, receivable-aging.mjs) → ÇAKIŞMASIZ (ağaç b6062431a); üçlü (ben + D4a TUR 14 geçici birleşim nesnesi 40f7b0ce7, sonra çalışma dalı) → ÇAKIŞMASIZ (ağaç 6c85c06ba). Geçici nesne hiçbir dala yazılmadı.

## 26. KULLANICIYA SORULMALI
Yok (bu turda para / kapama / defter kuralı ayrışması çıkmadı; İş 9'un farkı S-K4B2-4 = A 'devirli = devirsiz' kararıyla zaten çözülü — bir anahtar uyuşmazlığı hatası).

## 27. BAŞ MİMAR KARARI GEREKİYOR
### BM-D4C4-9 — İş 9: Mahsup Et'te devir kalemi alış faturasını kapatmıyor (yer / dosya sınırı; para kuralı DEĞİL)
Öneri yaması (obligation-queue.mjs, '0: Mahsup Et' döngüsü, TEK satır; ayrı kopyada iki TZ denendi — §16 son sütun = devirsiz):
```
-    const b = offset.counterType === "invoice" ? itemByKey.get(`inv:${offset.counterId}`) : itemByKey.get(`line:${offset.counterId}`);
+    const b = offset.counterType === "invoice" ? itemByKey.get(`inv:${offset.counterId}`) : itemByKey.get(`line:${offset.counterId}`) || (DEVIR_INVOICE_ITEM.test(String(offset.counterId)) ? itemByKey.get(`inv:${offset.counterId}`) : undefined);
```
Seçenekler: (A — ÖNERİ) yama KİLİT ailesinin sonraki turuna (ya da D4a TUR 14'ten sonra obligation-queue'ya dokunan ilk tura) + bu sondanın kalıcı testi (devirsiz ↔ devirli, iki TZ; Mahsup Et alış tarafından ve karşı belgenin sayfasından; kalem tükenince ve kısmi) + mutabakat / güvenilirlik komşuları (ders 60); (B) invoices.mjs'te Mahsup penceresi fatura sınıfı devir kalemini 'fatura' adayı olarak sunar ve `counter_type = 'invoice'` saklar — bütünlük denetimi, offsetLabel, 'used' toplamı, devir plan okuyucusu (plan-reader take('invoice_offsets' … counter_type)) birlikte değişir; daha geniş, önerilmez.
### BM-D4C4-SINIR — iki sınır dışı yazım (gerekçeli; onay)
devir-worker.mjs (B1 kökü, iki satır) ve renew.mjs (İş 7 çakışma satırının alanları) görev metninin YAZAR listesinde adıyla yoktu (YAZILMAZ listesinde de yok; D4a TUR 14'ün listesinde yok). Kuru birleşim D4a TUR 14 ile çakışmasız (§25).

## 28. SONRAKİ DEVİR TURUNA
1. İş 8 'Sırayla Mahsup Et' (S-D4A8-2 = C, S-D4A11-1 = A) — kodlanmadı. Gerekçe: görev metninin sırası (0 → 7 bitti, 8 en büyük ekran işi: iki istemci dosyası + yeni uç + onay / sonuç pencereleri + yeni e2e + ders 57 stil denetimi); kalan süre ve kilit kuyruğu (ölçüm / yük kilidi başka ajanlarla paylaşılıyordu) kanıt işlerine (11–15) ayrıldı. Devir ön denetiminin mahsupsuz ay cümlesinin 'ne yapmalı' adımı düğmeyi göstermiyor (düğme yok).
2. İş 10 O2 iki şirket (devirli 002 + devirsiz 001, sıfırlama iki kip, zorunlu yedekten geri yükleme, sıfırlamadan sonra Devri Geri Al) — koşulmadı (aynı gerekçe). F'nin tek şirket davranışı §10'da.
3. B1'in DEVİR NEDEN DURDU yarısı: dosya GERÇEKTEN devredilemiyorken 'Devir Denetimi Tutmadı' iletisinin teknik 'Ne Oldu' cümlesi ('Hazırlanan kopyalarda … 6 / 7 Sınıfı Sıfır …') ne oldu (hesap / alt hesap / cari, tutar) + ne yapmalı + nereye diye yeniden yazılmadı; 'destek ekibine' tek çıkış olmamalı (görev metni İş 1 2. yarısı).
4. İş 9 yaması BM-D4C4-9 kararına göre.

## 29. D5'E (ekran gerektiren)
1. Rapor Merkezi › KDV Özeti'nde bilinen fark cümlesinin aynısı (bu tur yalnız KDV Mahsup Fişi penceresine koydu; report-center.mjs / Rapor Merkezi istemcisi dosya sınırı dışında) — alan vatView'da var.
2. Arşiv (2026) dosyası açıkken 'KDV Mahsup Fişi Oluştur' düğmesinin pasif nedeni: bugün iki neden ('zaten mahsup edildi', 'kapanmış dönemde') görünüyor, devrin cümlesi değil (arşivde devir tabanı yok) — ekran yürüyüşünde okunmalı.
3. Şirket Verisini Sıfırla sonuç cümlesinin `kilit` alanını okuması (D5 TUR 2'nin saf işlevi alanları okuyabiliyor — ana oturum yürüyüşünde cümle okunur).
4. Sıfırlama sonrası Devir Raporu'nda 'kilit indirildi' satırı (varsa) — ekranda okunmalı.
5. KDV Mahsup Fişi penceresindeki bilinen fark cümlesinin yeri / stili (ders 57; §7 GÖRÜNÜM GÖZLEMİ): düğmelerin altında kalın uyarı stiliyle en göze batan yazı — düğmelerin üstüne ya da sakin bilgi stiline alınması + hesaplanmış stil denetimi.

## 30. KÂHİN BAKIMINA GİRDİ (kodu görmeyen kâhinin sonraki bakımı için — karar metinleri)
Karar metinleri ve gözlenen davranış (kâhin kodu görmez; aşağıdakiler ana oturumun girdi dosyasına aktarılmak üzere):
1. K (S-DKK4A-1 = A): devir ön denetiminin 'kural-farki-kilit' ve 'kural-farki-fis-yeni-yilda' adımları Dönem Kilidi'nin (Kilit Koy / Kilidi Kaldır reddi) adımlarıyla sözcüğü sözcüğüne aynı; kilit yeri × fiş sayısı adım sırası §11'de (elle yazılmış beklenti). Sürücünün s139a beklentisi buna göre yenilenmeli.
2. F: devirli dosyada Şirket Verisini Sıfırla kilidi devir tabanına İNDİRİR (kaldırmaz); yanıtta kilit { onceki, sonraki, devirTabani }, `unlocked` boş; denetim kaydı 'ledger.period.locked' (önceki → taban); kilit zaten tabandaysa olay yok; devirsiz dosyada bugünkü gibi (§10).
3. KDV-b: devredilmiş yılın ayına (≤ devir tabanı) KDV mahsubu 409 + devrin cümlesi (§13 AYNEN); ön izleme allowed false, ilk engel aynı cümle; devirsiz dosyada kilit cümlesi AYNEN.
4. KDV-a (S-D4A8-2 = B'nin bilinen farkı): KDV Mahsup Fişi ön izleme yanıtında önceki yıllarda mahsupsuz ay listesi; pencerede cümle YALNIZ devirli dosyada ve öyle ay varken (§7, §13 AYNEN).
5. N: Devri Yenile takas kesilmesi 'Yenileme Yerine Konurken Kesildi' (dört alan §9 AYNEN); dosya gerçekten kullanımdaysa 'Devir Dosyası Kullanımda' AYNEN; 001'de bekleyen başka hazırlık 'Bekleyen Başka Bir İşlem Var'; donmuş saatte iki ardışık yenileme ikisi de 'done'.
6. B1: 2.4.9 kilidi + kilitten sonra Excel kartı + Kural Farkı Düzeltme Fişi olan dosyada devir 'done', yeni yılın Mutabakat'ı yeşil, 519 açılışı 1.800,00 (devirli = devirsiz) (§8).
7. Ç: Devri Yenile çakışma kaleminin 'Ne Oldu' başı '<cari adı>, <belge no> numaralı belge — …' (§14 AYNEN).
8. K1: 1 Ocak devrinde Kasa 'Bugün' ve Genel Bakış 'Bugün' devir açılışını saymaz (0,00; toplam / nakit / nakit dışı / ay); bakiye AYNEN (§12).

## 31. SONRAKİ SÜRÜME (programı / kullanıcıyı etkilemeyen; 20.11 kuralı)
- Hız ölçüm betiğinin ilk sürümü ön izleme durumunu yanlış alandan okuyordu (hiz-*; ürün değil) — b sürümüyle yeniden ölçüldü.
- m5 gözlemi: `noncash.today` yalnız banka servisi yokken okunur (eski yol) — ölü dal olabilir; iç bakım.

## 32. DOĞRULANMADI
- Gerçek kilitli dosya (Windows'ta açık tutulan dosyayla Devri Yenile'nin 'Devir Dosyası Kullanımda' iletisi) — Linux'ta yalnız EPERM kancasıyla; Windows CI'de görülmeli (ders 18 / 48: dosya taşıyan yol).
- hof-tax.js cümlesi ekranda GÖRÜLDÜ (§7, iki TZ); görünüm uyumu (ders 57) ana oturuma gözlem olarak bırakıldı — e2e'de hesaplanmış stil denetimi YOK.
- Kâhin cari tabanın İstanbul koşusu yapılmadı (görev metni o sütunu istemedi; yeni İstanbul = yeni UTC = taban UTC sayıları birebir).
- Ders 60 kısa koşuları yalnız UTC.

## 33. DENENMEYEN
- İş 8, İş 10 (yukarıda). Mutant 'mahsup yılı öbür seçenek' (İş 8 yok).
- K: kilit fişin önünde / iki fişin arasında (sunucu kilidi oraya indirmez — API'yle kurulamaz).
- Tam `npm test` (görev metni gereği ana oturumda).
- Ders 60 uzun koşuları (mutabakat 5.000 × 10, güvenilirlik 10.000 × 5 × 2) — son adayda (Uzun Doğrulama).
- ci.yml'nin BÜTÜN e2e listesi (ders 37) — bu turda değişen koda dokunan 26 senaryo; tam liste aday kapısında.
- Hız sürdürmede yeniden ölçülmedi (görev metni; önceki ajanın ölçümü §6 ve d4c4-hiz/).

## 34. CI LİSTESİNE EKLENECEKLER (ci.yml'ye EKLENMEDİ)
test/devir-d4c4-b1.test.mjs, test/devir-d4c4-neden.test.mjs, test/devir-d4c4-sifirla-kilit.test.mjs, test/devir-d4c4-kilit-tek-yer.test.mjs, test/devir-d4c4-kdv.test.mjs, test/devir-d4c4-cakisma.test.mjs, test/devir-d4c4-k1-ozet.test.mjs (npm test'in test/*.test.mjs deseniyle zaten koşuyorsa yalnız ci-kapi-listesi denetimi; yeni e2e yok).

## 35. KILAVUZ ÖNERİSİ (kısa 'nasıl yapılır'; kılavuza dokunulmadı)
- "Devri Yenile 'Yenileme Yerine Konurken Kesildi' derse: şirketiniz yenilemeden önceki hâlinde kalır; Devri Yenile'yi yeniden başlatın. Sürerse Yönetim › Sistem › Mutabakat Testi'ni çalıştırıp sonucunu destek ekibine iletin."
- "Devirden sonra geçen yılın KDV mahsubu bu dosyada yapılamaz; düzeltmek için Yönetim › Yıl Sonu Devri › Devri Yenile'yi kullanın."
- "Devirli şirkette Şirket Verisini Sıfırla, Dönem Kilidi'ni devir gününe indirir (kaldırmaz)."

## 36. COMMIT LİSTESİ (taban 5f07e01df..uç)
- 8729ee727 D4c TUR 4 (sürdürme): e2e İstanbul kanıtı — 26 senaryo 909/909 (d5t2-devirsiz betik çıktı yolu düzeltilip yeniden koşuldu)
- b23064d67 D4c TUR 4 (sürdürme): ders 60 kısa koşuları — mutabakat 1000 × 1 ve güvenilirlik 1000 × 1 × hepsi GEÇTİ
- 5c8455045 D4c TUR 4 (sürdürme): İş 6 ekran kanıtı — KDV Mahsup Fişi cümlesi yalnız devirli dosyada (UTC + İstanbul)
- f0d218057 Kanıt: D4c TUR 4 e2e UTC — 26 senaryo, hepsi çıkış 0 (d5t2-devirsiz ESKI = taban kopyasıyla)
- 59205c724 Kanıt: D4c TUR 4 kâhin cari yeni İstanbul
- ee2c2dd99 Kanıt: D4c TUR 4 sürücü p2 taban (12.538 / 12.098 / 24 / 416 — yeniyle satır satır aynı)
- 770e73422 Kanıt: D4c TUR 4 sürücü p2 yeni (ham; taban koşusu sürüyor)
- b50e5c63a D4c TUR 4 (sürdürme): rapor — komşu İstanbul dört parça
- 34a7d3692 Kanıt: D4c TUR 4 komşu p4 İstanbul (1.235 / 1.235) — İstanbul dört parça 5.161 / 5.161
- 7f7ccc0e8 Kanıt: D4c TUR 4 sürücü p1 taban (9.336 / 9.172 / 138 / 26 — yeniyle aynı sayılar; tek satır farkı K iletisi)
- f05f3f4ca Kanıt: D4c TUR 4 kâhin cari eski UTC (yeniyle aynı özet), komşu p2–p3 İstanbul (1.349 / 1.429 geçti), sürücü p1 yeni (ham)
- 6d825ce53 Kanıt: D4c TUR 4 kâhin cari yeni UTC (0 fark, 7 bilinen sınır, 611 yapım aşaması) ve komşu p1 İstanbul (1.148 / 1.148)
- f2336d987 D4c TUR 4 (sürdürme): rapor — kuru birleşim (çalışma dalı, D4a TUR 14, üçlü — çakışmasız)
- a510ece1c Kanıt: D4c TUR 4 kâhin defter — yeni / eski × UTC / İstanbul (187 denetim, 0 fark, dördü aynı)
- 152118457 D4c TUR 4 (sürdürme): rapor taslağına SÜREN KOŞU — kâhin zinciri, komşu İstanbul, e2e
- 86653d243 D4c TUR 4: rapor — bütün başlıklar (kâhin cari / sürücü, komşu İstanbul, e2e, kuru birleşim yer tutucuları bekliyor)
- 1dab97e5e D4c TUR 4: kanıt — komşu p3–p4 UTC (UTC dört parça 5.161 / 5.161), hız eski ↔ yeni (100 bin; üç ölçüm, iki sıra) ve betikler
- aa5ae94a0 D4c TUR 4: K1 özet testi (yaşayan mutant m5 → eksik test kapandı: toplam / nakit / nakit dışı 'Bugün' devir açılışını saymaz); mutant 3–8 ve İş 9 yama denemesi kanıtı
- bd479f0d1 D4c TUR 4: ara kanıt (İş 1–7 kırmızı / yeşil, İş 9 sondası, mutant 1–3, komşu p1–p2 UTC) + betikler
- 807dfa7a4 D4c TUR 4: rapor — İş 5–7 ilerleme; İş 9 fark tablosu (devirli Mahsup Et alış faturasını kapatmıyor; kök neden kuyruk anahtarı) + BAŞ MİMAR KARARI GEREKİYOR
- c05a838a6 D4c TUR 4 İş 7: Devri Yenile çakışma iletisinde cari adı ve belge no (cakisma[] cariAd / belgeNo)
- 2f2e98006 D4c TUR 4 İş 6 (KDV): önceki yıl mahsupsuz ay koşulu (alan + ay listesi, pencerede koşullu cümle); devredilmiş yılın ayına mahsup devrin cümlesiyle reddedilir
- 0a378458b D4c TUR 4 İş 5 (K1 kök): Kasa / Banka özetinin 'Bugün'ü devir açılışını saymaz; Genel Bakış'ın geçici bloğu kalktı
- 804b725fc D4c TUR 4: rapor taslağı (İş 0–4)
- 552a9ce3b D4c TUR 4 İş 4 (K): kilit / ters kayıt hesabı lib/lock-guide.mjs'te tek yer; devrin ön denetimi Dönem Kilidi'nin iletisini okur
- 17f50d964 D4c TUR 4 İş 3 (F): sıfırlama yanıtında kilit önce / sonra / devir tabanı; devirli dosyada kilit indirildi olayı
- 3acd663d5 D4c TUR 4 İş 2: Devri Yenile takas kesilmesi doğru nedenle; çöp klasörü sabit saatte benzersiz
- d9ce48ee7 D4c TUR 4 İş 1 (B1): devrin değişmezleri karma yevmiyeyi okur — Kural Farkı Düzeltme Fişi sonrası 519 ayna farkı
- 9cc3aa90f D4c TUR 4 İş 0: tasarım notu (B1 kökü, yanlış neden kökü, F) + yeniden üretim kanıtı
+ bu raporun commit'i (betik kopyaları + rapor).

## 37. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (kendi ağacında; TMPDIR=/dev/shm/<benzersiz>; HUKUK_LICENSE_URL=http://127.0.0.1:9; iki TZ)
- Yeni testler: `TZ=UTC node tools/kanit.mjs kos d4c4-yeni-UTC -- node --test --test-reporter=tap test/devir-d4c4-b1.test.mjs test/devir-d4c4-neden.test.mjs test/devir-d4c4-sifirla-kilit.test.mjs test/devir-d4c4-kilit-tek-yer.test.mjs test/devir-d4c4-kdv.test.mjs test/devir-d4c4-cakisma.test.mjs test/devir-d4c4-k1-ozet.test.mjs test/devir-d4c3-b5.test.mjs` (+ `TZ=Europe/Istanbul`).
- Eski kod kırmızısı: `git worktree add --detach /dev/shm/<ad> 5f07e01df` + yeni test dosyalarını oraya kopyala, aynı komut (beklenen nedenler §4).
- Komşular: docs/kanit/2026-12-05/d4c4-betik/komsu.sh.txt + komsu-p*-liste.txt.txt (`--test-concurrency=3`, parça başına ≤ 10 dk).
- Mutantlar: docs/kanit/2026-12-05/d4c4-betik/mutant.py.txt (`python3 -I mutant.py <kopya> <mutant>`).
- Hız: docs/kanit/2026-12-05/d4c4-betik/hizb.sh.txt + olc-d4c4b.mjs.txt; Dönem Kilidi odak: hizk.sh.txt + olc-kilit.mjs.txt.
- Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter`; sürücü: `node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo s1 --tz UTC,Europe/Istanbul --cikti <yer>` ve `--senaryo s0,s2,s3,s4,s5,s6,s7,s8,s9,gp0,ras`.
- e2e: docs/kanit/2026-12-05/d4c4-betik/e2e.sh.txt (`e2e.sh <TZ> a` ve `e2e.sh <TZ> b`; 26 senaryo × iki TZ; tek senaryo e2e-tek.sh.txt). Ekran: `node ekran-kdv.mjs <kök> <çıktı>` (d4c4-ekran-kdv/ekran-kdv.mjs.txt). Ders 60 kısa koşuları: d4c4-betik/d60.sh.txt. Komşu İstanbul: d4c4-betik/komsu-ist.sh.txt.
- İş 9 sondası: docs/kanit/2026-12-05/d4c4-betik/mahsup-sonda2.test.mjs.txt (test/ altına .test.mjs olarak kopyala; yamalı hâl mutant.py 'yama-is9').
