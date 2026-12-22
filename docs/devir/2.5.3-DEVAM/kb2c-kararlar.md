# MUHASEBE / DEVİR KÂHİNİ BAKIMI 22 / K-D 10 — KARAR GİRDİSİ (2.5.3; bakım 21'in üç sorusu + bir baş mimar sorusu + bir ek sorunun yanıtı; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/muhasebe/README.md` — son bakım 21 / K-D 9, İ21-…).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 21 raporundan AYNEN alınmıştır; §2'deki iki metin kullanıcıya sorulan metindir, AYNEN (yalnız baştaki kayıt / süreç parantezi
ve sondaki yanıt kaydı atıldı). İçlerindeki "kodlandı", "Kâhin şimdi …" sözleri bakım 21'deki kâhin hâlinin anlatımıdır — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir.
"KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden
hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu
modelde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026 15:58 UTC, AYNEN: "hepsinde önerin" — bakım 21 raporunun KULLANICIYA SORULMALI bölümündeki üç soru ile BAŞ MİMAR KARARI GEREKİYOR maddesinden kullanıcıya sorulan soru
  (S-KD3AF-1) birlikte soruldu; HEPSİNDE ÖNERİ seçildi: S-K2DUS-1 = A, S-K32-TEYIT = A, S-KSEML-S20 = B, S-KD3AF-1 = A.
- 12.12.2026 15:59 UTC, AYNEN: "hepsinde önerin" — S-KSEML-S20 = B'nin devamı olarak AYNI iletide sorulan S-KSEML-S20b'de ÖNERİ: A.

## 1. Bakım 21'in üç sorusu — soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 S-K2DUS-1 = A
1. **S-K2DUS-1 (kb2-2 düşen fiş — KAPAMA / KDV, ders 43).** K−2 ve öncesinin mahsuplu ayında düşülmemiş İndirilecek KDV azalışı devri durduruyor (kb2-2 = A, kodlandı). Azalışı hangi mahsup
   DÜŞER? Örnek (s206 verisi): 2024 Aralık mahsubundan SONRA 2024 Aralık'ının alış faturası (KDV 10,00) iptal edildi → 2024-12 dönemli 191 artığı −10,00; 2026 devri RET ["2024-12"].
   - A (ÖNERİ): devredilen yılın (2026) Aralık mahsubu düşer — fişe "Al 191 10,00 (dönem 2024-12)" eklenir, 2026 Aralık'ın ödenecek KDV'si (360) 10,00 artar; 2025 fişleri değişmez.
     Gerekçe: S-O1K-1 = A'nın kendi sözü "devredilen yılın son mahsubunda düşülür"; tek düzeltme yeri, kilitli 2025'e dokunmaz.
   - B: azalışın izleyen yılının (2025) Aralık mahsubu düşer — 2025 Aralık fişine aynı satır, 2025'in 360'ı 10,00 artar (2025 kilitliyse önce kilit açılır); 2026 Aralık fişi değişmez.
   - C: Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu alanda susar (devir durur, düşen fiş karşılaştırılmaz).
   Yaygın programlarda: okunmadı. Kâhin şimdi: devir RET kesin; (s1) / (s2) alanlarında SUS.
YANIT: A (öneri).
KÂHİNE DÜŞEN: (s1) / (s2) SUS'u kalkar. K−2 ve öncesinin mahsuplu ayındaki, mahsuptan sonra oluşmuş ve düşülmemiş İndirilecek KDV azalışını DEVREDİLEN YILIN (K) Aralık mahsubu düşer;
ara yılın (K−1) fişleri ve kilidi DEĞİŞMEZ. Düşen satırın hesabı, borç / alacak yönü ve dönem etiketi senin bakım 20 İ20-3 (ii) düzeninle (bir yılın Aralık mahsubu önceki yılın artığını ayrı
satırla düşer) AYNI biçimde kurulur; şıktaki "Al 191 10,00" yazılışının yönü bu düzenle çelişirse düzenin yönü geçer, farkı yaz. Devir RET'inin kalkması: K'nin Aralık mahsubu azalıştan SONRA
yapılmışsa (ya da Geri Al + yeniden yapılmışsa) ve azalışı düşmüşse devir o neden için durmaz; azalış K'nin Aralık mahsubundan SONRA oluşmuşsa devir RET kalır (kb2-2 = A aynen). Bu iki
sıranın okuması tek değilse o alanda SUS + KULLANICIYA SORULMALI. En az bir elle senaryo (s206 verisinden türetilebilir): azalıştan sonra K Aralık mahsubu → fişte düşen satır, K'nin 360'ı ve
ödenecek / devreden KDV'si, devir geçer; aynı veride K Aralık mahsubu azalıştan ÖNCE → devir RET. Ayırt edici (ders 59): şık B'yi (K−1 Aralık mahsubu düşer) uygulayan yanlış kod K'nin 360'ında
ve K−1'in fişinde farklı sayı vermeli; azalışı hiç düşmeyen (bakım 21 hâli) kod devri RET'te bırakmalı.

### 1.2 S-K32-TEYIT = A
2. **S-K32-TEYIT (s160 — kb2-6 = B'nin bakım 15 kararına etkisi; KAPAMA, teyit).** Veri: TF 350,40 (01.03), Borç TB 1.245,40 (05.03, vade 19.02.2027), iade 175,20, 15.03 bağsız tahsilat 175,20, TF2 408,00
   (22.03); kilit 31.03; 15.05 Kapatılacak Fatura (TF) bağlı tahsilat 128,00; kilit 31.12'ye ilerler, sonra 30.06'ya geri alınır. 15.01.2027 Açık Faturalar / gecikmiş:
   - A (ÖNERİ; kodlandı — kb2-6 = B "güncel kilit"): güncel kilit 30.06 bağın gününü kapsar → bağ 15.03 bağsız kapanıştan 128'i geri alır; serbest kalan 128 15.03'te Borç TB'ye → TF2 408,00 açık,
     gecikmiş 408,00.
   - B (bakım 15 S-K3-2 = A'nın sayısı): bağın sınırı geri alınmamış en eski kilit (31.03) → 128 bağsız gibi TF2'ye → TF2 280,00, gecikmiş 280,00.
   - C: Uç durum böyle kalsın (BİLİNEN SINIR).
   Yaygın programlarda: okunmadı. Not: BAŞ MİMAR KARARI 12.12 s160'ı "daraltılmış kuralla yeniden okunacak" testler arasında saydı; kâhin A'yı uyguladı.
YANIT: A (öneri) — teyit.
KÂHİNE DÜŞEN: zaten var (bakım 21'de kodlandı). Model DEĞİŞMEZ; README'de "açık soru" değil KARAR olarak yazılır (s160: TF2 408,00 açık, gecikmiş 408,00).

### 1.3 S-KSEML-S20 = B (ve devamı S-KSEML-S20b = A — §2.2)
3. **S-KSEML-S20 (Mahsup Et açık sınırı × yedekten / eski sürümden gelen veri — KAPAMA, uç durum).** S-KSEML-1 = A Mahsup Et'i girildiği anda açığı aşıyorsa reddediyor; S20 A (Y15) yedekten /
   eski sürümden gelen veriyi "aynen" kabul ediyor. Örnek (B21 birim testi, ELLE): C1'e F1 100,00 satış (01.11), 10.11 bağsız nakit tahsilat 100,00 (F1'i kapatır), A1 100,00 alış (12.11);
   yedekte 20.11 tarihli 100,00'lık Mahsup Et (F1 ↔ A1) var → yazıldığı anda F1'in açığı 0, Mahsup Et 100,00 açığı aşıyor.
   - A: yedekteki bu Mahsup Et de reddedilir (geri yükleme o kaydı almaz ya da durup "Mahsup Et açığı aşıyor" cümlesini yazar); A1 100,00 açık kalır.
   - B (ÖNERİ): yedek aynen korunur (S20 A); kural yalnız yeni girilen Mahsup Et'te; A1 Mahsup Et'le kapanır. F1 tarafının görünümü (tahsilat 100,00 bağsız artık mı, F1 fazla kapanış mı) kararda
     yok — B seçilirse o da sorulur.
   - C: Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin bu alanda susar.
   Gerekçe (B): eski sürümde kurala tabi olmadan girilmiş veriyi geri yüklemede reddetmek kullanıcının yedeğini açılmaz kılar; yaygın programlar: okunmadı. Kâhin şimdi: SUS.
YANIT: B (öneri).
KÂHİNE DÜŞEN: "İ21-7 × S20" SUS'u kalkar. `yedekten` işaretli (geri yüklenen / eski sürümden gelen) Mahsup Et, girildiği anki açığı aşsa da AYNEN kabul edilir; Mahsup Et açık sınırı
(S-KSEML-1 = A) YALNIZ yeni girilen Mahsup Et'te. Alış (A1) Mahsup Et ile kapanır. Satış tarafının görünümü §2.2'deki S-KSEML-S20b = A ile.

## 2. Kullanıcıya sorulan iki ek soru — metin (AYNEN), yanıt, KÂHİNE DÜŞEN

### 2.1 S-KD3AF-1 = A (senin bakım 21 raporunun BAŞ MİMAR KARARI GEREKİYOR maddesinden)
Senin maddenin metni (AYNEN): - (değerlendirmeye) İ21-7 × KD3-AF: Mahsup Et sınırını devirli dosyada Açık Faturalar'ın devirli ↔ devirsiz ayrışmasında SUSTURDUM (KD3-17 (iv) açık sorusu çözülmeden ölçü iki okumalı). KD3-17 (iv) yanıtlanınca
  (öneri a: devir açık faturayı fatura görünümü kalanıyla taşır) SUS kalkar. Başka mimari seçim yok.
Kullanıcıya sorulan metin (AYNEN): devirli dosyada Açık Faturalar devirsizden ayrışınca devir açık faturayı hangi kalanla taşır? A (ÖNERİ): fatura görünümündeki kalanıyla; B: Uç durum böyle kalsın (kâhin susar, BİLİNEN SINIR).
YANIT: A (öneri).
KÂHİNE DÜŞEN: KD3-17 (iv) kapanır. Devir, açık faturayı (fatura görünümü — Açık Faturalar raporu) FATURA GÖRÜNÜMÜNDEKİ KALANIYLA taşır; devirli dosyanın Açık Faturalar'ı devirsiz eşinkiyle
AYNI olur. Böylece "İ21-7 × KD3-AF" SUS'u kalkar (Mahsup Et açık sınırı devirli dosyada da hesaplanır). Carinin devir bakiyesi (toplam) DEĞİŞMEZ; fatura görünümü kalanı ile açık kalem kalanı
arasındaki fark carinin devirde nereye düştüğü (bağsız artık / avans, karşı belgenin kalanı) senin modelinde TEK okumaysa kodla ve gerekçesini yaz; iki okumaysa YALNIZ o alanlarda SUS +
KULLANICIYA SORULMALI. Gecikmiş / hatırlatma / Tek Yükümlülük Kuyruğu sayıları değişiyorsa alan alan G3'te ve 'SÜRÜCÜ İÇİN'de. En az bir elle senaryo: kısmi mahsuplu, karşı yönlü faturası bağsız
kapanmış cari (B16 / C8 türü) — devirli ve devirsiz Açık Faturalar aynı, devirli dosyada Mahsup Et sınırı RET / KABUL'ü devirsizle aynı. Ayırt edici (ders 59): açık kalem (TYK) kalanıyla taşıyan
(bakım 21 hâli) kod devirli Açık Faturalar'da farklı sayı vermeli; farkı cari bakiyesine yansıtan yanlış kod cari bakiyesinde farklı sayı vermeli.

### 2.2 S-KSEML-S20b = A (S-KSEML-S20 = B'nin devamı)
Kullanıcıya sorulan metin (AYNEN): yedekten gelen Mahsup Et alışı kapatırken satış faturası zaten bağsız tahsilatla kapanmışsa satış tarafında ne görünür? A (ÖNERİ): satış faturası 0 kalır, fazla 100,00 carinin karşı bakiyesinde (avans / alacak) görünür — cari bakiyesi değişmez; B: satış faturası −100,00 (fazla kapanmış) görünür; C: Uç durum böyle kalsın (BİLİNEN SINIR; kâhin susar). Yaygın programlarda: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: soru metnindeki örnek senin 1.3'teki B21 verindir (F1 100,00 satış, 10.11 bağsız nakit tahsilat 100,00, A1 100,00 alış, yedekte 20.11 Mahsup Et 100,00). Beklenen: A1 Mahsup Et ile
kapanır (açık 0); F1 Açık Faturalar'da 0 (eksi değil); fazla 100,00 carinin karşı bakiyesinde (avans / alacak) görünür; carinin bakiyesi Mahsup Et öncesiyle AYNI. Mizan (120 / 320 ve karşı
hesaplar) ve büyük defter ELLE hesaplanır. Ayırt edici (ders 59): şık B (F1 −100,00) ve S-KSEML-S20 şık A (yedekteki Mahsup Et reddedilir, A1 100,00 açık) uygulayan yanlış kodlar bu senaryoda
farklı sayı vermeli. Fazlanın "avans / alacak" olarak hangi açık kalem / hangi hesap satırında göründüğü senin modelinde tek okumaysa kodla; iki okumaysa o alanda SUS + SORULMALI.

## 3. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı). Yalnız süre kalırsa README'nin DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 4. BU BAKIMA GİRMEYENLER
- Cari kâhini (`test/bagimsiz/cari/**`) — dokunulmaz.
- Bakım 21 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticinin S-T2-1 ekleri / S-K3-1 sırası) — programın davranışını değiştirmez → sonraki sürüm (kullanıcının 20.11 'döngüye girme'
  kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ.
- Alacak Yaşlandırma raporu ve Mutabakat Testi modelde yok — dile EKLENMEZ.

## 5. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
