# CARİ KÂHİNİ BAKIMI 42 — KARAR GİRDİSİ (2.5.3; bakım 41'in beş sorusunun yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/cari/KARARLAR.md` — son bakım 41 = §53).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 41 raporundan AYNEN alınmıştır (içlerindeki senaryo ve kural adları senin belgelerine işaret eder). İçlerindeki "program …", "bugün …",
"2.5.1 …", "BAŞ MİMAR …" sözleri programın DAVRANIŞININ ÖLÇÜMÜ ya da seçilmeyen bir şıktır — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "KÂHİNE DÜŞEN" satırları ana oturumun
kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre
hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde ya da dilde HİÇ olmayan madde yalnız belgene
yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026 07:57 UTC, AYNEN: "hepsinde önerin" — bakım 41 raporunun KULLANICIYA SORULMALI bölümündeki beş sorunun HEPSİNDE ÖNERİ seçildi: KS41-1 = B, KS41-2 = B, KS41-3 = A,
  KS41-4 = A, KS41-5 = A. (Aynı ileti başka işlerin sorularını da yanıtladı — bu bakıma girmez.)
- 12.12.2026, AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"
  — bu bakımın kendisi (yanıtlar TEK bakımda işlenir).

## 1. Bakım 41'in beş sorusu — soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 KS41-1 = B
**KS41-1 — Kilit VARKEN yazılmış taksitli fatura iadesinin, faturanın kilit tarihindeki açığını aşan kısmı nerede görünür?** (para gösterimi — ders 43)
En küçük örnek (k40-05 LB3): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), eski borç D 200 TL (11.12), 10.12 bağsız tahsilat 300 TL (F'nin 1. taksitini kapatır), Dönem Kilidi 31.12, 10.01.2027 F'nin TAMAMI iade (900 TL). İade önce F'nin kilit günündeki açığını (600) kapatır, artan 300 önce D'yi (200) kapatır, 100 kalır.
- A: kalan 100 iade belgesinde AÇIK görünür (biz borçluyuz; mevcut C13.4 (10) "faturanın açığını aşan iade" kuralı — taksitsiz faturada böyle).
- B (ÖNERİ): kalan 100 carinin AVANSI (iade belgesi açık 0) — kilitsiz hâlin kararıyla (S-D82-1 = A) aynı; kilit kalkınca da gösterim değişmez.
- C (uç durum): böyle kalsın — kâhin susar, BİLİNEN SINIR olarak yazılır.
Her okumada AYNI: cari bakiye −100, gecikmiş 0, F açık 0, D açık 0, kart Toplam 900 / Kalan 0. AYIRAN: iade belgesinin açık sütunu (A 100 / B 0) ve Açık Kalemlerde 100'ün durduğu belge.
YANIT: B (öneri).
KÂHİNE DÜŞEN: kilit VARKEN yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını ve sırayla kapattığı açık borçları aşan kalanı carinin AVANSIDIR: iade belgesinde açık
görünmez (açık 0); gösterim kilitsiz hâlin kararıyla (S-D82-1 = A — bakım 41'in 1.4 okuması) AYNI; bakiye ve gecikmiş değişmez. Kilit kalkınca da gösterim DEĞİŞMEZ (şıkkın sözü). Bakım 41'de
bu sınıfa koyduğun SUS KALKAR (k40-05 … k40-08'in iade belgesi açığı ve rastgele bölümün kilitli hâl anahtarları DEĞERLE). Taksitsiz faturanın açığını aşan iade (C13.4 (10)) DEĞİŞMEZ — şık
yalnız taksitli faturanın bu sınıfını söyler. Ayırt edici (ders 59): A'yı uygulayan yanlış kod iade belgesinde 100 açık gösterir; kilit kalkınca artanı belgeye geri taşıyan yanlış kod için
kilidin sonradan kalktığı bir senaryo gerekir (bakım 41'in senaryolarında yoksa ekle).

### 1.2 KS41-2 = B
**KS41-2 — Faturanın tamamını içine alan Mevcut Borç kartı, kilit varken yazılan iade ve karttan Taksit Tahsilatı sınırı** (para / kapama — ders 43; BAŞ MİMAR'ın 1.5 değerlendirmesi kullanıcının S-KLDK-2 = A örneğiyle çelişiyor, kâhin değiştirilmedi)
En küçük örnek (k40-16 M): satış F 900 TL (01.12.2026), F'nin tamamını içine alan Mevcut Borç kartı 900 TL (02.12; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12, 10.01.2027 F'nin 1 adedi iade (300 TL), kilit sürerken 20.01 karttan Taksit Tahsilatı 700 TL.
- A (kâhin bugün; S-KLDK-2 = A'nın kendi cümlesi + "kartın kendi kalanı = kart tutarı − karttan alınan para" sınırı): kart küçülmez (Toplam 900, iade kartın 300'ünü kapatır, Kalan 600); 700 KABUL (sınır 900); bakiye −100, 15.03 gecikmiş 0, Kasa +700.
- B (ÖNERİ): kart küçülmez (Toplam 900, Kalan 600 — S-KLDK-2 = A'nın örneği "kart ödenen 0 / kalan 600" AYNEN) ama tahsilat sınırı görünen Kalan'dır (600; K8 "kilitli hâlde tahsilat sınırı 2.5.1'deki gibi" bu karta da) → 700 "Kalanı Aşan Tutar", yanıtsız RET; bakiye 600, 15.03 gecikmiş 300 (2. taksit), Kasa 0. Programla para sonuçları AYNI, yalnız kart Toplam'ı 900 (program 600).
- C (BAŞ MİMAR / program / 2.5.1): kart 2.5.1'deki gibi küçülür (Toplam 600, Kalan 600); 700 RET; bakiye 600, gecikmiş 300, Kasa 0. S-KLDK-2 = A'nın örneğiyle (kart küçülmez) çelişir.
- D (uç durum): böyle kalsın (BİLİNEN SINIR).
YANIT: B (öneri).
KÂHİNE DÜŞEN: kart küçülmez — S-KLDK-2 = A ve bakım 41'deki okuman AYNEN (örnekte Toplam 900, Kalan 600). DEĞİŞEN yalnız karttan Taksit Tahsilatının sınırı: kilit sürerken sınır kartın
GÖRÜNEN Kalan'ıdır (şıkkın sözü: K8'in "kilitli hâlde tahsilat sınırı 2.5.1'deki gibi" kuralı bu karta da); Kalan'ı aşan tutar "Kalanı Aşan Tutar", yanıtsız RET, hiçbir satır yazılmaz.
Bakım 41'deki "kartın kendi kalanı = kart tutarı − karttan alınan para" sınırı bu sınıfta (faturanın tamamını içine alan Mevcut Borç kartı, kilit varken yazılmış iade) GEÇERSİZ. Sorunun C
şıkkındaki beklenti (kart 2.5.1'deki gibi küçülür) kullanıcı B'yi seçtiği için GEÇERSİZ; bakım 41 girdisinin 1.5'indeki baş mimar beklentisi de bununla kapanır (kullanıcı kararı — ders 43).
Kilit KALKTIKTAN sonraki hâl bu sorunun konusu değil: kendi kuralların tek okuma veriyorsa onunla (gerekçesiyle); iki okuma çıkarsa KODLAMA — SORULMALI. "Fazlasını Avans Yaz"lı hâl kendi
S118 B kuralınla: sınırın değişmesi tek okuma veriyorsa değerle, iki okumaysa SUS + SORULMALI. Ayırt edici (ders 59): A'yı uygulayan yanlış kod 700'ü KABUL eder (bakiye −100, Kasa +700,
gecikmiş 0); C'yi uygulayan yanlış kod Toplam 600 gösterir; sınır kenarında (Kalan'a EŞİT tutar KABUL, bir kuruş fazlası RET) iki karşılaştırmayı karıştıran yanlış kod ayrışır.

### 1.3 KS41-3 = A
**KS41-3 (1.6'nın soru taslağı) — Kilit yokken yazılan iadenin küçültmesi taksit kartının açık kalanını aşarsa, ödenmiş taksit kartta kalır mı?** (yalnız gösterim — para sayıları iki okumada aynı)
En küçük örnek (k40-02 AB2): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), 10.12 bağsız tahsilat 300 TL (1. taksit kapanır), eski borç D 1.000 TL (11.12), kilit yok, 10.01.2027 F'nin tamamı iade (900).
- A (ÖNERİ — kâhinin bugünkü okuması): ödenmiş 1. taksit kartta kalır — kart Toplam 300, Ödenen 300, Kalan 0; iadenin açık taksitleri aşan 300'ü carinin avansı → D'yi kapatır.
- B (program / 2.5.1): kart iade kadar kesilir — Toplam 0, Ödenen 0, Kalan 0; 1. taksite yatan 300 bağsız sayılır → D'yi kapatır.
- C (uç durum): böyle kalsın — kâhin bu sütunda susar (BİLİNEN SINIR).
Her okumada AYNI: cari bakiye 700 (1.000 + 900 − 300 − 900), 15.01 gecikmiş 700 (D), F açık 0, D açık 700, kart Kalan 0. 'Taksitte' sütunu iki okumada da kâhinde SUS (Y23-6 (ii), ayrı BAŞ MİMAR maddesi). AYIRAN: kartın Toplam / Ödenen sütunları.
YANIT: A (öneri) — bakım 41'deki okuman.
KÂHİNE DÜŞEN: okuma zaten var (bakım 41'in 1.6 okuması); bu sınıftaki SUS KALKAR — kilit yokken yazılan iadenin küçültmesi kartın açık kalanını aştığında ödenmiş taksit kartta kalır: kart
Toplam / Ödenen / Kalan DEĞERLE (örnekte 300 / 300 / 0), aşan kısım carinin avansı. 'Taksitte' sütunu SUS AYNEN (soru metni: Y23-6 (ii), ayrı baş mimar maddesi). Bakım 41'de bu sınıfta SUS'a
dönen kendi kart Toplam anahtarları (d82 ve k40-02 … k40-04) DEĞERLE. Bakım 41 girdisinin 1.6'sındaki "BELİRSİZ ve etiketli" sınıfın bu sorunun sözüne GİRMEYEN alt hâli kalıyorsa adıyla yaz:
tek okuma mı (gerekçesiyle); iki okumaysa SUS + SORULMALI. Ayırt edici (ders 59): B'yi uygulayan yanlış kod Toplam 0 / Ödenen 0 gösterir; bakiye ve gecikmiş iki okumada aynı olduğu için kart
sütunları denetlenmeden ayırt EDİLMEZ.

### 1.4 KS41-4 = A
**KS41-4 — Faturanın kendi taksit kartına kalanı aşan Taksit Tahsilatında "Fazlasını Avans Yaz"** (uç; kâhin SUS / DENENMEYEN): örnek k41-06'nın 20.01 adımı (kartın kendi kalanı 300, tahsilat 700). A (ÖNERİ): Mevcut Borç kartındaki S118 B kuralı AYNEN — 300 kartı kapatır, 400 carinin avansı; B: tamamı karta yazılır (kart eksiye düşer); C (uç durum): böyle kalsın (BİLİNEN SINIR). Bakiye her okumada 600 (1.300 − 700). A: kart Kalan 0, avans 400 en eski açık D'yi kapatır → D açık 600, 02.04 gecikmiş 600. B: kart Kalan −400, D açık 1.000; gecikmiş kartın eksi kalanının düşülüp düşülmemesine bağlı (kâhinde tanımsız). AYIRAN: kart Kalan'ı, avans satırı, D'nin açığı ve gecikmiş.
YANIT: A (öneri) — Mevcut Borç kartındaki S118 B kuralın AYNEN.
KÂHİNE DÜŞEN: faturanın KENDİ kartına "Fazlasını Avans Yaz" ile kalanı aşan Taksit Tahsilatında kartın kendi kalanı kadarı kartı kapatır, artanı carinin avansıdır (S118 B'nin kendi sözüyle).
Örnek sayılar soru metninde (kart Kalan 0, avans 400, D açık 600, 02.04 gecikmiş 600, bakiye 600). Bakım 41'de bu hâl için koyduğun SUS / DENENMEYEN KALKAR — dilinde bu seçenek kendi kart
tahsilatı adımında VARSA değerle; YOKSA yeni alan EKLENMEZ (§4): DENENMEYEN + 'SÜRÜCÜ İÇİN'. Ayırt edici (ders 59): B'yi uygulayan yanlış kod kart Kalan −400 ve D açık 1.000 verir; verinde
avansın kapatacağı iki açık borç varsa sıra da ayırt edilmeli.

### 1.5 KS41-5 = A
**KS41-5 — Kartı Kapat ya da Düzenle görmüş taksitli faturanın kendi kartına Taksit Tahsilatı** (uç; kâhin SUS / DENENMEYEN): kartın "kendi kalanı" kapanmış / düzenlenmiş karta göre mi okunur? A (ÖNERİ): Kartı Kapat görmüş karta Taksit Tahsilatı girilemez (kart kapalı); Düzenle görmüş kartta sınır düzenlenmiş tutara göre; B: her iki durumda ilk tutara göre; C (uç durum): böyle kalsın (BİLİNEN SINIR).
YANIT: A (öneri).
KÂHİNE DÜŞEN: Kartı Kapat görmüş faturanın kendi kartına Taksit Tahsilatı girilemez — adım RET, hiçbir satır yazılmaz (ret nedeni adıyla: kart kapalı); Düzenle görmüş kartta bakım 41'deki
sınırın "kart tutarı" düzenlenmiş tutardır. Dilinde faturanın KENDİ kartı için kapatma / düzenleme adımı VARSA değerle; YOKSA yeni adım EKLENMEZ (§4): DENENMEYEN + 'SÜRÜCÜ İÇİN'. Ayırt edici
(ders 59): B'yi uygulayan yanlış kodu yakalamak için tahsilat tutarı iki sınırın (ilk tutara ve düzenlenmiş tutara göre) ARASINA düşecek biçimde seçilir; kapalı karta tahsilatı kabul eden
yanlış kod Kasa'da ve kartta ayrışır.

## 2. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı; bakım 41'deki tamamlayıcı taramayla birlikte — her elle senaryo × beş kip; YAŞAYAN hükmü birleşik sonuçtan). Yalnız süre kalırsa
  KARARLAR'ın DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 3. BU BAKIMA GİRMEYENLER
- Muhasebe kâhini (`test/bagimsiz/muhasebe/**`) — DEĞİŞMEZ ve okunmaz (bu bakımın maddelerinde onun sözü yok).
- Bakım 41 raporunun SONRAKİ SÜRÜME maddeleri (öz teste bölüm seçeneği, tam mutasyon aracının kip seçimi, rastgele bölümün yeni değişmezlerinin mutant dişi, kanıt parça özeti) — programın
  davranışını değiştirmez → sonraki sürüm (kullanıcının 20.11 'döngüye girme' kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ; SUS'u kalkan alanlar rastgele bölümde DEĞERLE denetlenir.
- Bakım 41'in 1.3'ü (devirli dosya) — devir adımı dilde yok, kapsam dışı AYNEN.

## 4. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
