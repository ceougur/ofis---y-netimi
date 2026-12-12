# MUHASEBE / DEVİR KÂHİNİ BAKIMI 21 / K-D 9 — KARAR GİRDİSİ (2.5.3; bakım 20'nin altı sorusunun yanıtı + Mahsup Et sınırı metni; ana oturum yazdı, 12.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinin kendi belgelerinden okunur (`test/bagimsiz/muhasebe/README.md` — son bakım 20 / K-D 8, İ20-…).
OKUMA KURALI (bağlayıcı): §1'deki soru metinleri SENİN bakım 20 raporundan AYNEN alınmıştır (içlerindeki "girdi …" sözü bakım 20'nin girdisine işaret eder); §2'deki metinler kararların kaydından
AYNEN alınmıştır (yalnız baştaki kayıt / kaynak parantezi, programın iç tur / araç / sınıflama adları ve süreç cümleleri atıldı; yerine konan kısa söz [köşeli parantez] içindedir). İçlerindeki
"program …", "bugün …", "ölçümüne göre …" cümleleri programın DAVRANIŞININ ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, seçilen şıkkın kendi cümlesidir. "BAŞ MİMAR KARARI" satırları kullanıcıya
gösterilmiş, itiraz edilmemiş baş mimar kararlarıdır (ders 40 — kaynak olarak geçerli, adıyla yazılır). "KÂHİNE DÜŞEN" satırları ana oturumun kısa yorumudur — seçilen şıkkın cümlesiyle çelişirse
ŞIKKIN cümlesi geçer, farkı raporda yaz. Kararların kendi örnek sayılarını ELLE yeniden hesaplarsın; tutmazsa kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması
çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS). Konusu modelde HİÇ olmayan madde yalnız belgene yazılır (DENENMEYEN, nedeniyle).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 12.12.2026 07:57 UTC, AYNEN: "hepsinde önerin" — bakım 20 raporunun KULLANICIYA SORULMALI bölümündeki altı sorunun HEPSİNDE ÖNERİ seçildi: kb2-1 = A, kb2-2 = A, kb2-3 = B, kb2-4 = A,
  kb2-5 = A, kb2-6 = B. (Aynı ileti başka işlerin sorularını da yanıtladı — bu bakıma girmez.)
- 12.12.2026, AYNEN: "2.5.3 planını onaylıyorum, tek isteğim mümkünse tüm ajanlarla önce düzeltme işlerini başlatman, bir birini bekleyen iş yoksa. ajan kapsamlarını özeleştirine uygun başlat"
  — bu bakımın kendisi (yanıtlar TEK bakımda işlenir).
- 27.11.2026 20:26 UTC, AYNEN: "bir süre ekran başında olmayacağım. sorularına baş mimar önerilerini uygula" — bu yetkiyle 28.11.2026 03:52 UTC'de S-KSEML-1 = A (öneri) uygulandı; kullanıcı
  dönünce değiştirmedi (2.5.1'den beri yürürlükte).

## 1. Bakım 20'nin altı sorusu — soru metni (senin raporundan AYNEN), yanıt, KÂHİNE DÜŞEN

### 1.1 kb2-1 = A
1. **kb2-1 — Devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna eklenir mi?** (girdi 1.1'in ölçümüne göre program ekliyor: Ocak ödenecek 100; kâhinin yazılı kuralı EK-1 M8-4 / §4 (10): Ocak mahsubu dönemi ≤ Aralık satırı içermez → Ocak 40, Aralık 191 −60 kalır.)
   A (ÖNERİ): eklenmez — düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsupla (S4 A); devirli ve devirsiz dosya aynı kuralla. B: eklenir (programın bugünkü devirsiz davranışı) — kâhinin M8-4'ü değişir. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: yazılı kuralın (EK-1 M8-4 / §4 (10): Ocak mahsubu dönemi ≤ Aralık satırı içermez) seçilen şıkla AYNI → 'zaten var'; kural DEĞİŞMEZ. Bakım 20'deki "BİLİNEN AYRIŞMA (kb2-1)" notu
README'de kararın kendisi olarak yeniden yazılır (artık açık soru değil). Devirsiz dosyada, mahsuptan sonra Aralık İndirilecek KDV'si azalan ve Geri Al + yeniden mahsup YAPILMADAN Ocak mahsubu
alınan ADIMSIZ bir elle senaryo yoksa ekle (ara rapor: Ocak mahsubundan sonra 191 / 391 / 360, ödenecek / devreden); B'yi uygulayan yanlış kod bu senaryoda farklı sayı vermeli (ders 59).

### 1.2 kb2-2 = A
2. **kb2-2 — Devirde K−2 ve öncesinin mahsuplu ayında düşülmemiş İndirilecek KDV azalışı.** A (ÖNERİ): K−1 gibi devri durdurur (aynı neden; düşen fiş — o yılın Aralık mahsubu kilitli olabilir, adım yolu yazılmalı). B: yalnız bilgi. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı. (Kâhin bugün SUSAR.)
YANIT: A (öneri).
KÂHİNE DÜŞEN: bakım 20'nin İ20-3 (i)'si K−2 ve öncesinin mahsuplu ayına GENİŞLER — SUS kalkar → devir RET (aynı neden), `aylar` = azalışın ayı (K ve K−1 aylarıyla tek listede, artan). Şıkkın
"düşen fiş" ve "o yılın Aralık mahsubu kilitli olabilir, adım yolu yazılmalı" sözü için kendi İ20-3 (ii)'ni (bir yılın Aralık mahsubu önceki yılın artığını ayrı satırla düşer) oku: tek okuma
çıkıyorsa kodla ve gerekçesini yaz; iki okuma çıkıyorsa YALNIZ düşen fiş / adım alanlarında SUS + KULLANICIYA SORULMALI (devrin DURMASI kesin — şık A). En az bir elle senaryo: K−2'nin mahsuplu
ayında mahsuptan sonra düşülmemiş azalış → K devri RET; kuralı yalnız bir yıl geriye (K−1) uygulayan yanlış kod bu senaryoyu GEÇİRMELİ (ders 59).

### 1.3 kb2-3 = B
3. **kb2-3 — K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan KDV değişimi ya da İndirilecek ARTIŞI** (karar yalnız azalışı söyler; kâhinde bugün yalnız bilgi — s189 aynen). A: K'deki gibi devri durdurur (S-DKD2-2 = A simetrisi). B (ÖNERİ): bilgi kalır (karar yalnız azalışı durdurdu). C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
YANIT: B (öneri).
KÂHİNE DÜŞEN: zaten var — K−1'in mahsuplu ayında mahsuptan sonraki Hesaplanan KDV değişimi ya da İndirilecek ARTIŞI yalnız bilgi kalır (s189 aynen). Model DEĞİŞMEZ; README'de kararın kendisi
olarak yazılır.

### 1.4 kb2-4 = A
4. **kb2-4 — Kalemsiz iadede KDV dahil tutarın bölünmesi (5.1 (d)).** Örnek 999,99 TL %20: A (ÖNERİ): matrah önce yuvarlanır, KDV = toplam − matrah (833,33 + 166,66). B: KDV önce yuvarlanır (833,32 + 166,67). C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
YANIT: A (öneri) — matrah önce yuvarlanır, KDV = toplam − matrah (999,99 TL %20 → 833,33 + 166,66).
KÂHİNE DÜŞEN: kalemsiz (yalnız tutarlı, KDV dahil) iadede bölme: matrah = toplam ÷ (1 + oran), kuruşa yuvarlanmış; KDV = toplam − matrah. Örneğin kendisi (999,99 ÷ 1,20 = 833,325 → 833,33)
yarım kuruşun yönünü gösterir; kendi kitabındaki yuvarlama kuralıyla çelişirse KODLAMA — SORULMALI. Bakım 20'de "kâhin kalemsiz iadenin M / K'sini senaryodan alır; bölmeye bağlı alan yok"
demiştin: dilinde KDV dahil tutardan bölme yolu VARSA şık A ile kodla; YOKSA yeni dil alanı EKLENMEZ (§5) — kalemsiz iadenin M / K'sinin şık A ile tutarlılığı (M + K = toplam, M = yuvarla(toplam
÷ (1 + oran))) öz teste DEĞİŞMEZ olarak girer ve 'SÜRÜCÜ İÇİN' satırı yazılır (programa hangi tutar girilir, hangi alanlar şık A ile karşılaştırılır). En az bir elle senaryo: kalemsiz iade
999,99 TL %20 (M 833,33, K 166,66); mizan ve devir etkisi elle. Ayırt edici (ders 59): KDV'yi önce yuvarlayan yanlış kod 833,32 + 166,67 verir; s186'nın 150 = 125,00 + 25,00'ı iki okumada AYNI
olduğu için ayırt ETMEZ.

### 1.5 kb2-5 = A
5. **kb2-5 — K'nin Aralık mahsubu yoksa K−1 artığını hangi mahsup düşer?** A (ÖNERİ): kâhindeki gibi yalnız Aralık mahsubu (Aralık hareketi yoksa da yapılabilir); devir iletisi "Aralık mahsubunu yapın" der. B: K'nin son yapılmış mahsubu düşer. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı.
YANIT: A (öneri).
KÂHİNE DÜŞEN: zaten var (yalnız K'nin Aralık mahsubu K−1 artığını düşer; Aralık hareketi yoksa da Aralık mahsubu yapılabilir). Şıktaki ileti sözü ("Aralık mahsubunu yapın") programın ileti
metnidir — kâhinde alan YOK (DENENMEYEN; 'SÜRÜCÜ İÇİN'e bir satır). Bakım 20'de DENENMEYEN kalan "K'nin Aralık mahsubu olmayan sınıf" için elle senaryo: K−1 artığı var, K'nin yalnız Aralık
dışı mahsubu var → devir RET (`aylar` = azalışın ayı); Aralık hareketi OLMADAN Aralık mahsubu yapılınca → devir geçer. B'yi (K'nin son yapılmış mahsubu düşer) uygulayan yanlış kod ilk adımda
devri GEÇİRİR (ders 59).

### 1.6 kb2-6 = B
6. **kb2-6 — Bağ / iade / Mahsup Et'in kilit ölçüsü (BM35-1 ↔ S-K4B3-2 = B ve S-T2-1 = B (ii)).** Baş mimar kararı BM35-1 "bağ / iade / Mahsup Et için GÜNCEL kilit" diyor; kullanıcının
   S-K4B3-2 = B kararı iade küçültmesinde ASIL YAZILIŞ kilidini, S-T2-1 = B (ii) devirsiz eşte Mahsup Et'in yazılış kilidini söylüyor. A: GÜNCEL kilit her bağda (iade küçültmesi ve Mahsup Et
   dahil; iki eski karar bu ölçüde değişir — 18 öz test beklentisi yeniden hesaplanır). B (ÖNERİ): GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi
   (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B) yazılış kilidinde kalır; S19 karşılıksız yazım anında. C: Uç durum böyle kalsın (BİLİNEN SINIR) — iki kâhin bu sınıfta farklı sayı verir (KS35-1 / BM35-1 aynen).
   Yaygın programlarda: okunmadı. (Kâhin bugün yazılış kilidinde — DEĞİŞMEDİ.)
YANIT: B (öneri).
BAŞ MİMAR KARARI 03.12.2026 (bakım 20 girdisinde verilmişti; kullanıcıya gösterildi), AYNEN: (2) BM35-1 (kilit sınırının ölçüm anı) — YENİ KARAR GEREKMEZ: kullanıcının S-T4-1-K = A kararı (27.11.2026 23:47 UTC, 20:26 yetkisiyle öneri; metni: "bağ için tarih + güncel kilit … karşılıksız çek (S19) yazım anında kalır") bağ / iade / Mahsup Et için GÜNCEL kilidi söylüyor; muhasebe kâhininin "yazıldığı anın kilidi" okuması (README bakım 3 Y11 / Y12) bağlar için bu karara göre güncellenir, S19 yalnız karşılıksız çekte kalır → muhasebe kâhininin SONRAKİ bakımına. Kâhin programa uydurulmuyor: dayanak kullanıcının karar metni (ders 40).
BAŞ MİMAR KARARI 12.12.2026 (kullanıcının kb2-6 = B yanıtıyla; kullanıcıya gösterildi): yukarıdaki kararın kb2-6 B ile çelişen kısmı GERİ ÇEKİLDİ — GÜNCEL kilit YALNIZ Kapatılacak Fatura ve
kart tahsilatı bağında; iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B) yazılış kilidinde kalır; S19 (karşılıksız çek) yazım anında kalır.
KÂHİNE DÜŞEN: bakım 3'teki Y11 / Y12 "yazıldığı anın kilidi" okuman YALNIZ Kapatılacak Fatura ve kart tahsilatı bağı için GÜNCEL kilide çevrilir; iade küçültmesi, Mahsup Et ve S19 DEĞİŞMEZ.
Bakım 20'de ayrı kopyada denediğin 18 test (s67, s73, s136a, s137a, s137c, s138a, s149a, s149b, s155, s156, s160, s162, s197, ST21 × 2, KD3_AF, KD3 rastgele, Dosyalar) bu DARALTILMIŞ kuralla
yeniden okunur: hangilerinin beklentisi değişir (eski → yeni, alan alan) G3'te adıyla; iade / Mahsup Et sınıfındakiler değişmez. "Kart tahsilatı bağı"nın senin dilindeki karşılığı (adım / alan)
README'de adıyla yazılır; dilinde yoksa DENENMEYEN + 'SÜRÜCÜ İÇİN'. En az bir elle senaryo aynı veride üç bağı birlikte taşır (Kapatılacak Fatura bağı → güncel kilit; iade küçültmesi ve Mahsup
Et → yazılış kilidi): her bağa GÜNCEL ya da her bağa YAZILIŞ kilidini uygulayan yanlış kod farklı sayı vermeli (ders 59).

## 2. S-KSEML-1 = A — MAHSUP ET SINIRI (bakım 20 raporun bu metni istedi: "bir sonraki bakım girdisine metin olarak eklenmeli")
Soru metni (kararın kaydından AYNEN; baştaki kayıt parantezi atıldı): S-KSEML-1 (MAHSUP ET SINIRI — KAPAMA, ders 43; UÇ DURUM): bağsız tahsilatla kapanmış satış faturasına (MF1 10.000) sonradan alış faturasıyla (MA 10.000) Mahsup Et yapılmak istenirse — [programın 2.5.0'daki ölçümü — kural kaynağı DEĞİL]: Mahsup Et reddediliyor ('Mahsup tutarı faturanın açık tutarını (0,00 TL) aşamaz'). A (ÖNERİ; uygulandı): Mahsup Et yalnız faturanın bağsız tahsilattan sonra kalan açığına yapılır — MA açık 10.000, MF3 açık 10.000, elle Borç Kalan 10.000. B ('bağlar önce'): bağsız tahsilat MF1'den çıkıp sıradaki borca kayar — MA, MF3 ve elle Borç 0. C: uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: belgesi okunmadı. Öneri A: kapanmış faturada karşılıklı kapamaya konu açık yok; Mahsup Et formu da yalnız açık belgeleri listeliyor.
YANIT: A (öneri; 27.11.2026 20:26 yetkisiyle uygulandı — §0; kullanıcı değiştirmedi).
BAŞ MİMAR KARARI 04.12.2026 (kullanıcıya gösterildi, değiştirilmedi) — iki kararın ayrımı, AYNEN (kesimli): TEK OKUMA — iki karar çelişmiyor, [iki ayrı olay sırası]: S-KSEML-1 = A [28.11.2026] bağsız tahsilatla ÖNCEDEN kapanmış faturaya sonradan girilen Mahsup Et'in REDDİNİ söyler (s159'un sırası); S-K3-1 = A [03.12.2026] ise Mahsup Et ÖNCE kabul edilmiş, sonra geriye tarihli bağsız tahsilat girilmiş, kilit en son konmuş durumu söyler ([cari kâhininin bir senaryosundaki kurgu] — mahsup kabul). Muhasebe kâhininin s159 beklentisi (kabul; MHA 0, MHF3 0) S-KSEML-1 = A'ya aykırı.
Aynı kararın cari tarafı: `test/bagimsiz/cari/KARARLAR.md`'de 'S-KSEML-1' ve 'Y34-4' geçen satırlar (OKUNUR, YAZILMAZ — öbür kâhinin okuması; kendi modelinle AYRI yazarsın, farkı raporda göster).
KÂHİNE DÜŞEN: bakım 20 girdisinin 5.1 (e) maddesindeki altı senaryoyu (s138a, s138b, s149a, s149b, s149c, s159) S-T2-1 = B ailesinde KABUL okumuştun; bu metinle yeniden oku: Mahsup Et
girildiği anda tutar, faturanın (ve karşı belgenin) bağsız tahsilat / ödemeden SONRA kalan açığını aşıyorsa RET (hiçbir satır yazılmaz; ret nedeni adıyla). S-T2-1 = B (kilit ölçüsü) ile
S-KSEML-1 = A (açık ölçüsü) AYRI koşullardır — ikisi birlikte varsa ikisi de uygulanır. Olay sırası S-K3-1 = A'nınki gibiyse (Mahsup Et ÖNCE kabul, geriye tarihli bağsız tahsilat SONRA, kilit
en son) mahsup KABUL kalır. Her senaryonun hangi sıraya düştüğü ve değişen beklentileri G3'te adıyla. En az bir elle senaryo AYNI veriyle iki sırayı taşır (önce bağsız tahsilat → Mahsup Et RET;
önce Mahsup Et → sonra geriye tarihli bağsız tahsilat → KABUL); "bağlar önce" okuyan (şık B) ya da sırayı görmeyen yanlış kod farklı sayı vermeli (ders 59).

## 3. ANA YANITTAN SONRA (süre hedefi içinde; kalmazsa raporun SONRAKİ SÜRÜME başlığına)
- G3 tam dökümü ve TAM mutasyon (yalnız UTC, parçalı). Yalnız süre kalırsa README'nin DENENMEYEN / BİLİNEN SINIRLAR'ı.

## 4. BU BAKIMA GİRMEYENLER
- Cari kâhini (`test/bagimsiz/cari/**`) — yalnız §2'deki satırlar OKUNUR, YAZILMAZ.
- Bakım 20 raporunun SONRAKİ SÜRÜME maddeleri (rastgele üreticiye çok yıllı akış, çok kalemli şüpheli devri, kilit geri alınıp yeniden konan POS iadesi) — programın davranışını değiştirmez →
  sonraki sürüm (kullanıcının 20.11 'döngüye girme' kuralı). Rastgele üretici bu bakımda DEĞİŞMEZ.
- Alacak Yaşlandırma raporu ve Mutabakat Testi modelde yok — dile EKLENMEZ.

## 5. DİL
Yeni dil adımı ya da var olan adıma yeni alan EKLENMEZ. Eksik varsa: SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı (adım adı, alanlar, anlamı, hangi kullanıcı işlemine denk geldiği —
programın ekranındaki adıyla). Var olan alanın anlamı değişiyorsa "SÜRÜCÜ İÇİN"de alan alan yazılır.
