# P1d girdisi (ana oturum üretti; metinler AYNEN)

## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; docs/devir/2.5.3-IS-LISTESI.md AYNEN — senin dayanağın)

- BM-253-SORU-5 (KULLANICI KARARI 12.12.2026 10:43 UTC; AYNEN: "1A 2A 3A 4A" — ~10:42 UTC turun son iletisinde sorulan KS42-1…4'ün yanıtı; ders 43 sorusu, yanıt beklendi): KS42-1 = A (kapsayan Mevcut Borç kartında kart seçilmeden alınan paranın payı varken Taksit Tahsilatı sınırı GÖRÜNEN Kalan; aşan RET); KS42-2 = A ('Fazlasını Avans Yaz'lı aşanda fazla = tutar − görünen Kalan, avans; iade belgesinde açık 0); KS42-3 = A (Kartı Kapat → Yeniden Aç görmüş kart açık sayılır, normal sınırla KABUL); KS42-4 = A (kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür — Y41-1 (d) AYNEN; kâhin ve kod değişmez). UYGULAMA: KS42-1…3 kâhinde SUS'tan değere çevrilir — tek kâhin bakımı (KB-1c, cari kâhini bakımı 43; TOPLU KÂHİN BAKIMI kuralı) KB-1b birleşiminin üstüne; kod P1b'de (P1 + KB-1b + KB-1c). KS42-4 için iş yok.

- S-P1C-1 (SORULDU 04:1x UTC 18.12.2026; ders 43, uç durum): kilit kalkınca kayıtla küçülen kapsayan kart, kilit yeniden ileri alınırsa — A (ÖNERİ, programın şimdiki hâli) küçülmüş kalır, sonuç 2.5.2 ile aynı; B yeniden eski Toplam'a büyür; C uç durum böyle kalsın (BİLİNEN SINIR).

- BM-253-SORU-P1C (KULLANICI KARARI 04:45 UTC 18.12.2026; AYNEN: "Önerilerini uygula" — turun son iletisinde sorulan iki ders 43 sorusunun yanıtı): S-P1C-1 = B — kilit kalkınca kayıtla küçülen kapsayan kart, kilit yeniden aynı / ileri bir güne alınınca ilk kilitteki hâline döner (d71: k1 900, k2 600, k3 900); sonuç kilidin geçmişine bağlı olmaz. S-P1B2-2 = A — sonraki karar (12.12 S-K32-TEYIT = A) geçerli: d78 TF2 açığı / gecikmişi 408,00 (program bugün böyle; cari kâhini d78 beklentisi 280 → 408, kâhin bakımı KB-1f). UYGULAMA (tek ajan sırayla): P1d (P1c gerilemesi KS42-4 = A + S-P1C-1 = B; taban t253-p1d-taban = t253-p1c-b 3c839e274) → KB-1f (cari kâhini; kodu görmez; yalnız S-P1B2-2 = A) → P1 + P1b2 + P1c + P1d kapısı + tek dar kontrol → G1.

## 2. P1c'nin sonucu ve ana oturumun yeniden koşusu (docs/devir/2.5.3-IS-LISTESI.md AYNEN)

- BM-253-P1C-R (04:00 UTC 18.12.2026): P1c BİTTİ — ANA YANIT 15c963f36, yedek dalı ucu dcbf3dc44 (git ls-remote); rapor docs/devir/2.5.3-DEVAM/p1c-rapor.md (ajan dalında). Ajanın bildirdiği: kapsayan kart + iade iptali yeni test 9 hücre (taban 1/9, yeni 9/9 iki TZ); B 259 yeniden üretildi ve düzeltildi (taban 0/2, yeni 2/2); mutant 7/7 öldü; komşu 72 dosya iki TZ 797/797; kaynak tarayıcılar 78/78; t3hiz-esdegerlik-250 beklentisi BİLEREK değişti (yeni keptCovers / keptSplits sütunları). Etiket t253-p1c = dcbf3dc44 (yerel). Ana oturum yeniden koşusu BAŞLADI (yedek-ana/d3/p1c-yk/kos.sh: komşu listesi iki TZ, eski kod t253-p1c-taban + iki yeni test iki TZ, cari kâhin yapım listesi). BAŞ MİMAR KARARI (gerekçe: göç gerektirmez; iade belgesi silinince bölünme zaten anlamsızlaşır, kart yeniden hesaplanır): bölünme kaydının iade belgesinin ödeme alanında tutulması ve yalnız kilit kalkınca çalışan yeni küçültme yolu KABUL — dar kontrole "değerlendir" diye verilir. SONRAKİ SÜRÜME: çek / senet ve Çöp Kutusu geri alma yollarında bölünme kaydı yazılmıyor (sınır uygulanıyor); iade silinince bölünme kaydı kaybolur.

- BM-253-P1C-YK (04:23 UTC 18.12.2026; kanıt yedek-ana/d3/p1c-yk): ana oturum yeniden koşusu ajanla BİREBİR — t253-p1c komşu listesi (72 dosya) UTC 797/797, İstanbul 797/797 (0 atlanan); eski kod (t253-p1c-taban + iki yeni test) iki TZ 1/11 geçti, 10 kırmızı (ajanın 8/9 + 2/2'si). Cari kâhin yapım üretimi: BİLİNEN'de 13 sorun — 12 KAPANDI (d71 KIK kartı k1 / k2, k40-15 KM kartı; P1c kapsayan kartı kâhine eşitledi, BM-KC40-K2 ve 2.5.2 SON ADAY K1–K5 kayıtları kapandı) + 1 DEĞİŞTİ: d71 k3:kart:KIK:toplam program 30000 → 60000, kâhin 90000. Okuma: d71'de k1 kilit 31.12 (kart 900 — program = kâhin), k2 kilit kaldırıldı (kart 600 — program = kâhin), k3 kilit yeniden 31.12 → kâhin 900 (k1 ile aynı kilit → aynı kart), program 600 (küçülmüş kalır). Bu tam S-P1C-1: kâhin B'yi, program A'yı veriyor; ajanın "A = 2.5.2 ile aynı" savı bu senaryoda TUTMAZ (2.5.2 adayında program 300 idi — BİLİNEN kaydı). 13 kayıt BILINEN'den çıkarıldı (sınama ağacında, commit'siz), yapım listesi yeniden üretiliyor.

- BM-253-P1C-YK2 (04:41 UTC 18.12.2026; kanıt yedek-ana/d3/p1c-yk yapim2-utc.out, k40-*.out, yapim-etiket.out): yapım listesi yeniden üretildi (t253-p1c-b = 3c839e274, yerel): ESKİ LİSTEYLE FARK yeni 3, kapanan 41 (hepsi P1c paketi), değişen 0 → 49 → 11 kayıt (KB-1f d78 6, G1 2, P1d 3). YENİ ÜÇ: (1) d71 k3 kapsayan kart 600 / kâhin 900 = S-P1C-1; (2)–(3) GERİLEME — k40-10 (kilit kaldırılır) ve k40-13 (kilit faturadan önce) k1 cari M gecikmiş program 600,00 / kâhin 300,00: tabanda (t253-p1c-taban) iki senaryo 130/130 TUTTU, P1c'de 129/130 (ana oturum iki kopyada koştu). Okuma: KS42-4 = A "kilit kalkınca kart iade KAYDINA göre küçülür — Y41-1 (d) AYNEN; kâhin ve kod DEĞİŞMEZ"; iade kilitliyken yazılırken kayıt kartı vadesi en önce gelen açık taksitten küçültür (taban ve kâhin: gecikmiş 300), P1c'nin yeni küçültme yolu kartı SONDAN küçültüyor (gecikmiş 600). Ajanın komşu listesi bu iki senaryoyu kapsamıyordu; kâhin koşusu DENENMEYEN'deydi — bağımsız kâhin yakaladı. YAPIM_PAKETLER'e üç etiket eklendi (KB-1f d78; P1d gerilemesi; P1d S-P1C-1); YAPIM-ASAMASI 'paketler' başlığı aynı listeyle. SONUÇ: P1d düzeltme turu GEREKLİ (gerileme — programı ve kullanıcıyı etkiler; YÜKSEK); kapsamı: (a) gerileme (KS42-4 = A: iade kaydının küçültmesi), (b) S-P1C-1 kullanıcı yanıtına göre. Tek turda toplamak için S-P1C-1 yanıtı beklenir (bulgu başına tur açılmaz — ÖZ ELEŞTİRİ (1)).

## 3. P1c raporundan (yedek dalı commit dcbf3dc44; AYNEN) — madde tablosu, davranış, dosyalar, hız, baş mimar kararları, komşu listesi

## 1. Madde tablosu (ana yanıt)

| Madde | Karar | Durum | Hücre |
|---|---|---|---|
| Kapsayan Mevcut Borç kartı — sınır görünen Kalan | KS41-2 = B | YAPILDI | K1 k42-02, K2 k40-16 / k40-17 |
| Kart dışı paranın payı sınıra girer | KS42-1 = A | YAPILDI | K3 k42-03, K4 k43-01 |
| 'Fazlasını Avans Yaz' — fazla = tutar − görünen Kalan, iade belgesi açık 0 | KS42-2 = A | YAPILDI | K5 k43-02 |
| Kilit kalkınca kart iade kaydıyla küçülür (ödenenin altına da) | KS42-4 = A | YAPILDI | K6 k43-04, K5 (KS1) |
| Tahsil Edilen = alınan paranın tamamı | KS43-1 = A | YAPILDI | K5, K4 |
| İade iptali — bölünme yazıldığı gibi kalır | KS43-2 = A | YAPILDI | K7 k44-01 |
| İade iptali — Tahsil Edilen karttan alınanın tamamı | KS44-1 = A | YAPILDI | K8 k45-01 |
| B 259 devirli kart (Cari Listesi kartın kendi kalanı) | devirli = devirsiz (BM-UD4586-DVR-1 = A) | YENİDEN ÜRETİLDİ + YAPILDI (32fce47a2) | B1, B2 (test/p1c-b259-devirli-253) |

## 4. Değişen gözlenebilir davranış (önce → sonra; ekran adıyla)

Kurgu (hücrelerin ortak düzeni): cari, 01.12.2026 fatura 900 = kart dışı; Mevcut Borç kartı 900 (3 × 300); Dönem Kilidi 31.12.2026; kilitten sonra (10.01.2027) faturaya 300 iade.
- Taksit kartı penceresi / kart listesi: Toplam 600 → **900** (kart iadeyle küçülmez, KS41-2 = B); Kalan 600 (iade İade ile Kapanan'da).
- Kart penceresi → Tahsilat 700: önce KABUL (fazlası eski borca / avansa sessizce) → sonra **RET 409**, ileti: "Tutar kartın Kalan'ını aşıyor: kartın görünen Kalan'ı 600,00 TL (kilitli dönemdeki faturaya yazılan iade ve kart seçilmeden alınan tahsilatlar kartın taksitlerini kapattı), girilen 700,00 TL, fazlası 100,00 TL; … Kalan kadar yazın; fazlasını cari tahsilatına (avans) yazın." 600 KABUL, 600,01 RET.
- Kart seçilmeden 100 TL tahsilattan sonra (KS42-1 = A): sınır 600 → **500** (550 RET, 500 KABUL, 500,01 RET).
- 'Fazlasını Avans Yaz' ile 700 (KS42-2 = A): karta görünen Kalan kadarı (600 / 500), fazlası (100 / 200) carinin avansı (öbür açık borçları en eskiden kapatır; k43-02: DA2 60, DA1 40); iade belgesi açık 0. Kartın 'Tahsil Edilen'i **700** (KS43-1 = A; önce 600 / 500).
- Kilit kalkınca (Dönem Kilidi faturanın gününün gerisine alınınca; KS42-4 = A): kart iade kaydıyla **sondan 300 küçülür** (900 → 600, t3 0) — ödenmiş 700'ün altına da (önce: kart zaten 600'dü). Kilit kısmen geri alınıp fatura hâlâ kilitliyse kart 900 kalır (k40-16 / k40-17).
- İade İPTAL (KS43-2 = A / KS44-1 = A): 'Fazlasını Avans Yaz'lı tahsilatın bölünmesi yazıldığı gibi kalır (önce: iptalde 700'ün tamamı karta yeniden dağılıyordu — k44-01 kart Kalan 200, gecikmiş 150; şimdi Kalan 300, gecikmiş 50); başka açık borç yoksa avans kuyrukta karta döner (k45-01 t3 200, Kalan 100); Tahsil Edilen 700.
- Cari Listesi (B 259 devirli): devirli dosyada kartın kendi kalanı (planOwnRemaining; yalnız yanıt alanı — onarım / göç karşılaştırması okur, ekranda görünmez) 900 → **600** (devirsizle aynı). Ekrandaki Taksitten Kalan, kart listesi ve kart penceresi iki dosyada zaten aynıydı (değişmedi).
- DEĞİŞMEYEN: kasa, cari bakiyesi, muhasebe fişi (bölünme yalnız kuyrukta; tahsilat aynı kayıtla yazılır — hücrelerde kasa ve bakiye okunuyor); sınıf dışındaki kartlar; tahsilat düzeltme (update) bugünkü kural.

## 5. Değişen dosyalar
server/lib/obligation-input.mjs (keptCovers, keptSplits okuması), server/lib/obligation-queue.mjs (sınıf kartı, bölünme, gösterim aktarımı, avansSplit), server/routes/plans.mjs (assertRoom sınırı + ileti + bölünme kaydı, splitShown, shrinkTail, trimCovers keep), server/routes/invoices.mjs (coverKeptClass / coverKeptLeft / keepSplit, retarget keptCovers, relockCovers, keptPlanIds devirli), test/p1c-kapsayan-kart-253.test.mjs (yeni), test/p1c-b259-devirli-253.test.mjs (yeni). accounts.mjs DEĞİŞMEDİ. Yasak dosyalara dokunulmadı.

## 9. HIZ — eklenen okumalar (ana oturum ABBA ölçecek, ders 53)
1. Kuyruk girdisi (obligation-input COVER_CUTS, her cari kuyruğunda): faturalar sorgusuna iki CASE sütunu (keptCovers yalnız etkin satış iadesi, keptSplits her durumdaki satış iadesi — payment_json LIKE). Yeni sorgu yok; satır başına iki LIKE denetimi (satış iadesi satırlarında). SICAK YOL — ölçülmeli.
2. Kuyruk (obligation-queue): splitsOf ve keptCoverPlans faturalar üzerinde O(n) döngü (alan yoksa hemen atlar); gösterim aktarımı yalnız sınıf kartında (asıl faturanın kapatıcıları); avansSplit kartlar üzerinde O(k). Yeni sorgu yok.
3. Kart penceresi / kart listesi / Cari Listesi gösterimi (withQueue, shownTotalsOf): Set araması; toplamı yalnız avansSplit kartında taksit satırlarından. Yeni sorgu yok.
4. Cari Listesi (accounts → invoices.keptPlanIds, B 259): +1 sorgu (archive_refs src_table / field süzgeci + invoices birincil anahtar birleşimi, LIKE yalnız arşivdeki faturaya bağlı iadelerde); devirsiz dosyada tablo boş. İkinci sorgu yalnız sonuç doluysa. SICAK YOL — ölçülmeli (devirli büyük dosyada).
5. Yazma yolu (kart tahsilatı assertRoom): Mevcut Borç kartında (faturasız, coversBalance) carinin işaretli iade belgeleri tek sorgu (LIKE '%keptCovers%'); sınıftaysa o carinin kuyruğu (obligationsOf) bir kez. 'Fazlasını Avans Yaz'da +1 SELECT +1 UPDATE (keepSplit).
6. Kilit değişikliği ve açılış (invoices.relockOwnCards → relockCovers): keptCovers taşıyan satış iadeleri üzerinde tek LIKE taraması; kilit kalkmışsa kart başına shrinkTail. Sıcak yol değil.
7. İade yazımı (retarget): keptCovers payment_json'a — var olan yazımın içinde.

## 11. BAŞ MİMAR KARARI GEREKİYOR
- Bölünmenin kaydı iade belgesinin ödeme alanında (keptSplits; iptal edilen iadede de okunur). Okuma (bu pakette uygulandı): yeni tablo / göç gerekmesin diye (migrations.mjs yasak). Sonucu: iade belgesi SİLİNİRSE (Listeden Sil / arşiv) bölünme kaydı da gider, tahsilat bütünüyle karta dağılır → bkz. BİLİNEN SINIRLAR. Onay ya da başka yer (göçle ayrı alan) kararı.
- shrinkTail: kilit kalkınca kartı ödenmişin altına da kesen yeni küçültme yolu (KS42-4 = A'nın uygulanması); öbür küçülme yolları (iade, iptal, trimCovers, açılış onarımı) değişmedi.

## 14b. KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
- Bütün mutabakat ve güvenilirlik testleri (para çekirdeği — ders 60; ajana verilmedi).
- Kâhin ↔ program: `npm run test:kahin-cari`, `npm run test:kahin-defter` (girdi §6'nın 41 kaydının kapanması; d78 farkları DOKUNMA (a) — program 408'de).
- Şema kapısı ve geri yükleme (ortak alana yazım: iade belgesinin ödeme alanına keptCovers / keptSplits; kilit değişikliğinde kart küçülmesi + denetim kaydı): sema-kapisi-bs7, geri yükleme testleri.
- Değişen alan (yukarıdaki git grep; 63 dosya) — ajan iki TZ koştu (3b), ana oturum tam `npm test` içinde yeniden görür.
- Ekran yürüyüşü: kart penceresi (Toplam / Tahsil Edilen / İade ile Kapanan / Kalan), 700 TL ret iletisi ve 'Fazlasını Avans Yaz' sorusu, Dönem Kilidi kaldırma → kart küçülmesi, iade iptali; Cari Listesi Taksitten Kalan.

## 4. Kâhin ↔ program farkları — P1d tabanındaki yapım aşaması listesinden P1d'ye ayrılan kayıtlar (ana oturum; docs/devir/2.5.3-DEVAM/p1d-yapim.md, AYNEN)

# P1d tabanındaki yapım aşaması listesinden P1d'ye ayrılan kayıtlar (ana oturum, t253-p1c-b = 3c839e274; değerler kuruş, 100 = 1,00 TL)

- senaryo d71-c5c-mahsup-kilit-komsular · anahtar k3:kart:KIK:toplam · program 60000 · kâhin 90000 · kâhin kuralı: B1.3 kart tutarı = tablodaki kalan · §36 Y24-3 … Y24-7: kart iade / Düzenle ile küçüldü ((4) 2B-S3 = A — vadesi en önce gelen açık taksitten; S234 / S237 = A; iade iptalinde aynı taksitlere geri — KAPSAM (c)) · paket: 2.5.3 P1d — S-P1C-1 (kilit yeniden ileri alınınca kapsayan kart; kullanıcıda)
- senaryo k40-10-c5c-kilit-a-kaldirilir-15-03 · anahtar k1:cari:M:gecikmis · program 60000 · kâhin 30000 · kâhin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A) · paket: 2.5.3 P1d — P1c gerilemesi (KS42-4 = A: kilit kalkınca kart iade kaydına göre küçülür)
- senaryo k40-13-c5c-kilit-b-faturadan-once-15-03 · anahtar k1:cari:M:gecikmis · program 60000 · kâhin 30000 · kâhin kuralı: C16.4 B1 gecikmiş = Σ net kuyrukta vadesi < bugün olan açık borç yönlü kalemler — karşı yönlü kalemler kendi belge tarihinde netleşir (S92 A + (5) A), verilen avans ödeme gününün ertesinden (S93 A), Ödeme Sözü değiştirmez (S52 A), vadesiz kalem belge günü (S1 A) · paket: 2.5.3 P1d — P1c gerilemesi (KS42-4 = A: kilit kalkınca kart iade kaydına göre küçülür)

TABAN KARŞILAŞTIRMASI (ana oturum): k40-10 ve k40-13 P1c tabanında (t253-p1c-taban = 82a2dcbdc) 130/130 TUTTU — P1c gerilemesi. d71 k3: P1c tabanında program 30000 (BİLİNEN kaydı), P1c'de 60000, kâhin 90000.

## 5. Önceki kararların ve kâhin okumasının tamamı: docs/devir/2.5.3-DEVAM/p1c-girdi.md (§1 KS41–KS44 kararları, §5 KB-1b…e 'SÜRÜCÜ İÇİN' bölümleri) — oku.
