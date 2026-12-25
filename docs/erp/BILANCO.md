# Bilanço — Gelir Tablosu / Bilanço İşi (Ç6): Yapılanlar ve Sıradaki İşler

> KİMİN İÇİN: ana oturum ve kod / doğrulama ajanları. Kodu GÖRMEYEN ajanlara (kâhin, mali müşavir) VERİLMEZ — program dosya adları ve sınama sayıları içerir (ders 5);
> kâhine giden karar metinleri ana oturumun yazdığı girdi dosyasından gider. Dosya `docs/erp/` altında: yalnız bu dosyayı değiştiren commit CI başlatmaz (BELGE_YOLLARI).
> Dosya adı: kullanıcının istediği "bilanço" adı, depodaki belge adlandırmasıyla Türkçe harfsiz yazıldı (Windows / zip / git uyumu).

## DURUM (24.12.2026, 2.5.5): İŞ BİTTİ, BİRLEŞTİ — aşağısı tarihçedir
- Kod birleşik 2.5.5 dalında (`t255-birlesim-6`; çalışma dalına son adayla girer): Ç6-ÖN taşındı (2.5.5 ZEMİN Z4), ekranlar yazıldı (paketler `tablo-m`, `tablo-b`, `tablo-2`): Gelir Tablosu, Bilanço, Büyük Defter,
  Yevmiye'de hesap süzgeci; ekran = PDF = Excel; S-C6ON-1 = A ve BM-C6ON-1 (2), (4), (7) uygulandı. Üç bağımsız gözün bulguları kapandı; devredilmiş dosyada geçen yılın kârının ayrı satırı `para-2` §3.8'de.
- KALAN (2.5.5 iş listesi A, `tablo` satırı): birleşik kodda gizli kabul, iki saat dilimi, hız (100 bin satır: Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, Büyük Defter ≤ 3 sn); son adayda mali müşavir incelemesi.
- SÜREN ÖNERİ: Gelir Tablosu ve Bilanço satışta öne çıkarılmadan önce gerçek SMMM incelemesi (§4).

## 0. Karar ve bugünkü durum (04.12.2026)
- KULLANICI KARARI 23.12.2026 (AYNEN: "2.5.5 sürümünde bilanço işleri de vardı. Kontrol et o işlerde dahil"): bu iş 2.5.5'te yapılır (2.5.4 iş listesi D, BM-254-BILANCO-255); plan 2.5.4'ün GitHub koşuları
  başlayınca yazılır (D BM-254-PLAN-255). Aşağıdaki "sonraki sürüm" artık 2.5.5 demektir; dalın tabanı eskidir, yeni koda taşınması §5.2.
- KULLANICI KARARI 04.12.2026 09:30 UTC (AYNEN: "bilanço işini sonraki sürüme bırak, yapılan ve sıradaki yapılacak işleri bilanço adlı doya oluşturup kaydet"):
  Gelir Tablosu / Bilanço işi — 2.5.2 iş listesi A, BAĞIMLILIK 18 (Ç6-ÖN: Gelir Tablosu / Bilanço düzeltmesi) ve 19 (Ç6-EKRAN: ekranlar) — 2.5.2'den ÇIKTI, sonraki sürüme.
  2.5.2 KESME ÇİZGİSİ'nin 4. adımı (S-252-1 = A; bir işi çıkarma kararı kullanıcının). Karar satırı: 2.5.2 iş listesi D, BM-BILANCO-1.
- 2.5.2'DE PROGRAM: 2.5.1 ile AYNI. Gelir Tablosu ve Bilanço HESAPLARI var (Ç6-HESAP, 2.5.0'dan beri), EKRANLARI YOK; hesaplar Dönem Kilidi dondurmasında ve devirin
  kapanış fişlerinde kullanılır. Kullanıcının gördüğü hiçbir şey bu kararla değişmez (§6).
- İŞİN KODU BİRLEŞMEDİ: yalnız yedek dalında (§2). Ana oturum yeniden koşmadı → §3'teki sayılar AJANIN BİLDİRDİĞİ, KANIT DEĞİL (ders 16).

## 1. Tarihçe
| Tarih (UTC) | Olay | Kaynak |
|---|---|---|
| 2.5.0 (21–22.11.2026) | Ç6-HESAP (hesaplar, ekransız) yayına girdi; Ç6-HESAP tur 4 + 5 dar kontrolünde BULGU-1 bulundu; "Ç6 SÜRÜCÜ BAKIMI Ç6-EKRAN'dan önce zorunlu" | 2.5.0 iş listesi D (22.11 04:54, 22.11 18:19); docs/devir/2.5.0-DEVAM/dk-c6h45-rapor.md; docs/erp/C6-HESAP-TASARIM.md §11 |
| 21.11.2026 21:35 | Kullanıcı: "Ç6 ekran da 2.5.1 e kalsın" | 2.5.0 iş listesi D |
| 27.11.2026 19:58 | Kullanıcı: "gelir tablosu/bilanço işini sonra ki sürüme bırakabiliriz, planlamanı buna göre yap" → 2.5.1'den çıktı | 2.5.1 iş listesi D + B |
| 02.12.2026 08:23 | 2.5.2 kapsamına alındı (S-252-1 = A; KESME ÇİZGİSİ'nde 4.) | 2.5.2 iş listesi D |
| 03.12.2026 19:41 | Ç6-ÖN ajanı başladı (görev metni docs/devir/2.5.2-DEVAM/c6on-istem.txt) | 2.5.2 KAYIT |
| 04.12.2026 ~00:13 | Kapsayıcı yenilendi, ajan kesildi; devam ajanı (c6ond-istem.txt) bitirdi | 2.5.2 KAYIT |
| 04.12.2026 01:04 | Rapor ana oturumca işlendi (BM-C6ON-1); S-C6ON-1 soruldu | 2.5.2 iş listesi D / C |
| 04.12.2026 03:51 | S-C6ON-1 = A (kullanıcı: "önerilerini uygula") | 2.5.2 iş listesi D, BM-SORU-3 (3) |
| 04.12.2026 09:30 | Kullanıcı: sonraki sürüme; bu dosya | 2.5.2 iş listesi D, BM-BILANCO-1 |

## 2. İşin yeri (dal, etiket, belge)
- UZAK YEDEK DALI `claude/ajan-252-c6on` — uç 575ebee66 (ls-remote 04.12.2026 09:33 UTC okundu); 27 commit. Taban `t252-c6on-taban` = 04cd95816 = 2.5.2'nin ARA sınama
  birleşimi (D4a2345 + KC-35 + SE2 — çalışma dalında YOK; muhasebe sürücüsünde SE2 ile çakışmamak için seçilmişti).
- YEREL etiketler (yalnız bu kapsayıcıda — kaybolabilir; kalıcı kopya uzak dal): t252-c6on-taban (04cd95816), t252-c6on-kesik (1d89e70b6 — kesintideki uç),
  t252-c6on-uc (575ebee66), t252-c6on-sinama1 (33a62aa2e — ana oturumun doğrulama için kurduğu sınama ağacı: KC-35 + SE2 + BKT-3 sınama ağacı + Ç6-ÖN + c6h-tek-okuma yaması).
- YALNIZ DALDA (çalışma dalında yok): rapor docs/devir/2.5.2-DEVAM/c6on-rapor.md (§0–§12; §12 = commit listesi ve yeniden koşu komutları), tasarım notu c6on-tasarim.md
  (koddan önce yazıldı; NASIL BOZULUR), önerilen yama c6on-oneri-c6h-tek-okuma.patch, kanıt docs/kanit/2026-12-03/c6on-* (betikler c6on-betik/: sürücü, eşdeğerlik, hız).
- ÇALIŞMA DALINDA: görev metinleri docs/devir/2.5.2-DEVAM/c6on-istem.txt (üretici c6on-uret.py), c6ond-istem.txt (devam), dy2-istem.txt (üretici dy2-uret.py — doğrulama
  yardımcısının Ç6-ÖN işi; BAŞLATILMADI); kararlar 2.5.2 iş listesi C (S-C6ON-1), D (BM-C6ON-1, BM-SORU-3 (3), BM-BILANCO-1), B (bu işin satırı).

## 3. Yapılanlar (Ç6-ÖN — ajanın bildirdiği; ana oturum yeniden koşmadı)
### 3.1 Muhasebe sürücüsünün eşlemesi
- Sürücü artık Gelir Tablosu, Bilanço ve dönem sonu değerleme çıktılarını da muhasebe kâhiniyle karşılaştırıyor (önceden yalnız hesap bakiyeleri). Eşleme tablosu koddan ÖNCE
  yazıldı (rapor §1).
- 81 senaryo, iki TZ aynı (rapor §12, AYNEN): "beklenen 7737 / 8004, 17 başarısız = tabanın 4'ü + P 9 + K 4, SINIFLANMADI 0". Var olan karşılaştırmalar değişmedi (rapor §2.3).
- Dosyalar: test/bagimsiz/muhasebe-surucu/{program.mjs, karsilastir.py, mali_karsilastir.py (yeni), siniflama.json, gerileme.py}.

### 3.2 BULGU-1 düzeltmesi (Gelir Tablosu)
- DURUM: YALNIZ 2.5.1'den gelen veride — etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi fişin yılının başından önceye geri çekilmiş ve okunan dönem fişin tarihini
  içeriyor (2.5.2 bu kilit hareketini reddediyor; yeni veride oluşamaz).
- ÖNCE: Gelir Tablosu'nda "Kural Değişikliği Farkı" nedeni yok (aynı tarihteki Bilanço gösteriyor). SONRA: neden KALAN tutarla, Bilanço ve Yönetim planıyla aynı hesaplar.
  Tutarlar, Bilanço ve öbür bütün durumlar değişmez (eşdeğerlik 513 hücre: 501 aynı, 12 beklenen neden farkı).
- KOD: server/lib/financial-statements.mjs (+13 / −1; yalnız Gelir Tablosu'nun sunucu yolu `incomeStatementOf`).
- TESTLER (yeni): test/c6on-bulgu1.test.mjs 13 / 13 (tabanda 5 / 13; ileti "gt26: fişi içeren Gelir Tablosu'nda Kural Değişikliği Farkı nedeni yok (BULGU-1)");
  test/c6on-surum-sinif.test.mjs 5 / 5 (tabanda 1 / 5; v2.5.1 etiketi gerekir); fikstür test/fixtures/c6on-veri251.mjs (2.5.1'in gerçek koduyla üretilmiş veri).
  Mutantlar yakalandı (rapor §3.5). Kâhin defter 187 / 187. Komşular: A 97 / 98 (tek kırmızı c6h-tek-okuma — beklentisi BİLEREK değişen test; yaması dalda, birleşimde
  uygulanır — ders 28), B 150 / 150, C 226 / 226.

### 3.3 Hız (temiz 100 bin veri, ABBA; ajanın ölçümü)
- (i) kilitsiz ve (ii) fiş dönem içinde: KÖTÜLEŞMEDİ (oran ≤ 1,071).
- (iii) BULGU-1 durumunda fişi içeren Gelir Tablosu: ortanca ×1,36 / ×1,42 (aralık 1,22–1,52; ~2,4 → ~3,2–3,8 sn); Bilanço ve fiş dışındaki dönem etkilenmiyor; olay döngüsü
  en çok 10–15 ms. BM-C6ON-1 (1): seyrek 2.5.1 durumu için BİLİNEN SINIR (baş mimar sapması). ANA OTURUMUN ölçümü yapılmadı — ajanınkinden kötüyse birleşmez.

### 3.4 Yeni gözlem
- ALT DEFTER FARKI alt durumunda (KALAN kesin hesaplanamıyor) Gelir Tablosu düzeltmeden sonra da nedensiz; kalıcı testte YOK (100 bin hız verisinde görüldü) → BM-C6ON-1 (2).

### 3.5 Ana oturumun yaptığı / yapmadığı
- YAPILDI: rapor işlendi (BM-C6ON-1); S-C6ON-1 soruldu ve yanıtlandı (A); sınama ağacı t252-c6on-sinama1 kuruldu; doğrulama yardımcısının görev metni (dy2-istem.txt) yazıldı.
- YAPILMADI: iki TZ yeniden koşu, eski kod kırmızısı, komşu taraması, sürücü yeniden koşusu, hız kabul ölçümü, ekran yürüyüşü (ekran yok), dar kontrol, birleşim, CI.

## 4. Verilmiş kararlar (sonraki sürümde AYNEN geçerli)
- S-C6ON-1 = A (kullanıcı 04.12.2026 03:51 UTC): kilit yokken etkin Kural Farkı Düzeltme Fişi varsa Gelir Tablosu ve Bilanço'da "Kural Değişikliği Farkı" nedeni fişin
  tamamıyla (Yönetim'in kilitsiz planı) gösterilir + "Fişi Ters Kaydedin" yönlendirmesi. KOD: Ç6-EKRAN turunda. (Örnek sayılar: rapor §7 tablosu.)
- BM-C6ON-1 (2.5.2 iş listesi D, 04.12.2026 01:04 UTC): (1) hız (iii) BİLİNEN SINIR + ana oturumun kendi ölçümü; (2) alt defter farkı alt durumunda Gelir Tablosu da nedeni
  ham farkın tablo hesaplarına düşen kısmıyla yazar + kalıcı test sınıfı → Ç6-EKRAN (yeni temiz tur + dar kontrol); (3) tek işlev değişmez — KALAN = 0 ve ham neden yoksa
  neden de bilgi satırı da yok; (4) P-3 "KDV Mahsubu Güncel Değil" → U (Ç6-EKRAN; sınıflama satırı o turda); (5) Defter Türü ayarı farkı bu tur (a), senaryo başına alınması (b)
  sürücü bakımına; (6) c6h-tek-okuma yaması birleşimde ana oturumca (ders 28: iki TZ yeşil + eski kodda kırmızı ve nedeni); (7) P-1 / P-2 / P-3 (Bilanço'da eksik Kesin Değil
  nedenleri; tutarlar aynı) → Ç6-EKRAN (ekrandaki "Kesin Değil" kutusu eksik görünmesin); (8) K-1 / K-2 / K-3 → kâhin bakımı (ders 40); (9) ajanın kural sapması kaydı
  (ölçümleri etkilemedi); (10) S-C6ON-1.
- ÖNCEKİ SÜRÜMLERDEN SÜRENLER: Ç6-EKRAN kapsamı (§5.4); 2.5.0 BAŞ MİMAR KARARI 20.11 11:37 (B-e) — "Biten ay mahsupsuz" uyarısı + "Önceki Yıl KDV Mahsubu Yapılmamış"
  nedeni Ç6-EKRAN ile KABUL; 2.5.0 kararı — iki yıla taşan aralık reddedilir, ekranın tarih seçicisi böyle aralık sunmaz; 2.5.0 / 2.5.1 ÖNERİSİ AYNEN: Gelir Tablosu ve Bilanço
  satışa sunulmadan önce gerçek SMMM incelemesi.

## 5. Sıradaki işler
### 5.1 2.5.2 sürerken (ana oturum)
1. `claude/ajan-252-c6on` dalı 2.5.2 yayınından sonra yedek dalları temizlenirken SİLİNMEZ.
2. 2.5.2 arşiv zip'inin git paketine bu dal da girer: önce `git fetch origin claude/ajan-252-c6on`, pakete dal adıyla eklenir, paketten klonlanarak doğrulanır.
3. 2.5.2 teslim notu: "Gelir Tablosu / Bilanço ekranları sonraki sürümde" (kapsam dışı); 2.5.0'dan gelen Gelir Tablosu hız BİLİNEN SINIR'ı aynen.

### 5.2 Yeni taban (sonraki sürümün başında)
- Dal, sonraki sürümün çalışma dalına (2.5.2 yayın ucu) birleştirilir — önce kuru birleşim. Çakışma beklenen yer: muhasebe sürücüsü (2.5.2'de KC-35 / SE2 / kilit paketleri
  de dokunuyor) ve Gelir Tablosu'nun sunucu yolu (2.5.2'nin kilit turları dokunduysa). Çakışmayı yeni temiz ajan (high) ya da ana oturum çözer; sonra rapor §12'deki komutların
  HEPSİ yeni tabanda yeniden koşulur.

### 5.3 AKIŞ (Ç6-ÖN'ün doğrulanması — docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md)
- Yeni testlerin iki TZ yeniden koşusu (ana oturum); eski kod kırmızısı ve NEDENİ (ders 7, 38; eski kod ayrı kopyada — ders 23).
- Komşular `git grep` ile yeniden çıkarılır (ders 10); c6h-tek-okuma yaması (ders 28).
- Muhasebe sürücüsü iki TZ (eşleme + P / K / R sınıfları; SINIFLANMADI 0); eşdeğerlik (taban ↔ yeni); kâhin cari / defter (CI adımları); kaynak tarayıcılar (ders 58).
- Veri: 2.5.1'in gerçek koduyla üretilmiş veri (BULGU-1 yalnız orada oluşur) + 2.5.2'nin gerçek koduyla üretilmiş veri (ders 17).
- HIZ kabul ölçümü — (iii) dahil, ana oturumun kendi ölçümü (ders 53).
- TEK dar kontrol (yeni ajan, high); bulgu varsa düzeltme turu + o farka dar kontrol.

### 5.4 Ç6-EKRAN turu (yeni temiz ajan; önce plan / tasarım notu)
- KAPSAM (2.5.1 iş listesi B, AYNEN): "Gelir Tablosu ve Bilanço ekranları, ekran = PDF = Excel, karşılaştırmalı dönem, Rapor Merkezi kaydı; aynı paketteki alış faturası KDV
  indirim dönemi alanının defter satırına taşınması, Büyük Defter ekranı / yevmiyede hesap süzgeci, Gelir Tablosu ve Bilanço hızı S224, dipnot / ad düzeltmeleri". 2.5.0'dan:
  bütün alt hesaplar.
- GİRDİ KARARLAR: S-C6ON-1 = A; BM-C6ON-1 (2), (4), (7); 2.5.0 (B-e) KDV nedenleri; iki yıla taşan aralık; kilit tarafıyla tutarlılık (§5.8).
- PLANDA YAZILACAK, GEREKİRSE SORULACAK: hangi rol görür (Muhasebe rolü Finans Raporları'nı görür — 2.4.3 kararı; Gelir Tablosu / Bilanço bu kurala mı girer); hız bütçesi
  (ders 47; 2.5.0 notu: daha hızlı yol göç ister).
- ÜRÜN KURALLARI: rapor alt TOPLAM satırı ekran = PDF = Excel; ilk açılış "Bu Yıl", son dönem hatırlanır, boş dönemde ipucu; yazım düzeni (her sözcüğün ilk harfi büyük);
  ders 11 (her süzgeç, toplam = satırlar), ders 12 (klavye), ders 57 (görünüm uyumu); ekran yürüyüşü + ekran görüntüsü (anayasa "kalite çıtası"); kılavuz hap bilgisi
  (rapor §11'deki öneri, kılavuz kuralına göre kısa) + kılavuz PDF'i aynı adayda (ders 42).
- Ç6-EKRAN'a bağlanmış eski görünüm maddeleri 2.5.0 / 2.5.1 iş listelerinin B bölümünde — tur başlamadan durumları koddan yeniden okunur (hafızadan yazılmaz).

### 5.5 Kâhin bakımı (toplu; kâhin kodu görmez — ders 5, 40)
- K-1 "Kural Farkı Düzeltildi" bilgi satırı (s30, s49); K-2 fişten önceki tarihte ham Kural Değişikliği Farkı (s30 bil0331); K-3 Gelir Tablosu'nda Kural Değişikliği Farkı
  nedeni (s90 gt25). BM-C6ON-1 (3) kararı K-1 ile karşılaştırılır; S-C6ON-1 = A'nın kâhin karşılığı. Girdi: ana oturumun yazdığı karar özeti (bu dosya VERİLMEZ).

### 5.6 Sürücü bakımı
- Defter Türü ayarı senaryonun başında (BM-C6ON-1 (5) (b)); devir planındaki cari sırası gürültüsü (program davranışı değil); kâhinin "hesaplanmadi" alanının program karşılığı yok.

### 5.7 CI ve son aday
- Yeni testler v2.5.1 etiketini ister: CI'de etiket bulunmazsa atlanır ve Doğrulama Kapısı kırmızı olur (komşu eski sürüm testleri gibi). Muhasebe sürücüsü CI'de koşmuyor —
  adım eklenirse P / K satırlarının bağlanması ana oturum kararı.
- Son aday: mali müşavir S, Gelir Tablosu / Bilanço ekranlarını ve çıktılarını denetler; gerçek SMMM incelemesi önerisi (§4).

### 5.8 Kilit tarafıyla tutarlılık
- Aynı 2.5.1 veri durumu (kilit kaldırılmış ya da aynı güne yeniden konmuş + etkin Kural Farkı fişi) 2.5.2'de Yönetim › Kural Farkı Düzeltme ve Mutabakat Testi tarafında ele
  alınıyor (2.5.2 kilit sondası; iş listesi D / C). Bilanço tarafındaki S-C6ON-1 = A yönlendirmesi onunla AYNI tanımı kullanır (tek tanım: Yönetim'in planı) — o tarafın
  kullanıcı kararı Ç6-EKRAN görev metnine girer.

## 6. 2.5.2'ye etkisi (ana oturum denetledi, 04.12.2026)
- EKRAN: istemcide Gelir Tablosu / Bilanço uçlarını kullanan ekran yok (`git grep`, 04.12) → BULGU-1 ve S-C6ON-1 durumu kullanıcıya görünmüyor.
- DEVİR ETKİLENMEZ: devirin kapanış fişleri Ç6-HESAP'ın saf hesap işlevlerini (tutarlar) çağırıyor; Ç6-ÖN yalnız Gelir Tablosu'nun sunucu yolundaki neden satırını değiştiriyor
  (kaynak okundu). NOT: 2.5.1'deki okumanın "devir modülü Gelir Tablosu modülünü çağırmıyor" cümlesi 2.5.2 kodunda artık doğru değil (devir planı bu işlevleri çağırıyor);
  sonuç aynı — tutarlar Ç6-ÖN'de değişmedi.
- Ç6-EKRAN paketindeki Büyük Defter ekranı / yevmiyede hesap süzgeci ve alış faturası KDV indirim dönemi alanı da birlikte gider (2.5.1 okuması (1) AYNEN; kullanıcı ayrı
  isterse geri alınır).
- Mali müşavir son denetimi daralır: Gelir Tablosu / Bilanço ekranı yok; devirin kapanış / açılış fişleri, Devir Raporu, KDV Özeti, Değersiz Alacak kalır (2.5.1 okuması (4) AYNEN).
- Takvim: 23 Aralık – 6 Ocak'taki Ç6 yeri devir zincirine, K turlarına ve tampona.
- Doğrulama yardımcısı: Ç6-ÖN işi (dy2-istem.txt) BAŞLATILMADI, kuyruktan çıktı; sıradaki iş D4a TUR 9.
