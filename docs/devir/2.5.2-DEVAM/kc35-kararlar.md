# CARİ KÂHİNİ BAKIMI 35 + MUHASEBE KÂHİNİ BAKIMI 15 — KARAR GİRDİSİ (2.5.2; TOPLU KÂHİN BAKIMI; ana oturum yazdı, 03.12.2026)

Bu dosya bu bakımın TEK yeni karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Önceki kararlar YALNIZ kâhinlerin kendi belgelerinden okunur (cari: `test/bagimsiz/cari/KARARLAR.md`; muhasebe: `test/bagimsiz/muhasebe/README.md`).
OKUMA KURALI (bağlayıcı): aşağıdaki soru metinleri iş listesinden AYNEN alınmıştır; içlerindeki "bugün …", "program …", "ölçüldü …", "kod …", "2.5.1 kodunda …" cümleleri programın DAVRANIŞININ
ÖLÇÜMÜDÜR — kural kaynağı DEĞİLDİR; kural, satır başındaki "YANITLANDI … = X" ile seçilen şıktır. "Sayılar ajanın türettiği" diye yazılan örnek sayıları sen kendin ELLE hesaplarsın; tutmazsa
kuralın metnine göre hesapladığını yaz, farkı raporda göster. Bir kuralın iki okuması çıkarsa KODLAMA — raporda "KULLANICIYA SORULMALI" (o alanlarda SUS).

## 0. Yanıtların dayanağı (kullanıcının kendi iletileri, AYNEN)
- 02.12.2026 13:30 UTC, AYNEN: "önerilerini uygula" — Gider Ödemesi soruları S-PG-1 … S-PG-9 (hepsi öneriyle: S-PG-1 … S-PG-8 = A, S-PG-9 = B).
- 03.12.2026 03:57 UTC, AYNEN: "sorularına önerini uygula" — S-KLDK-1, S-KLDK-2, S-K3-1, S-K3-2, S-SUR7-1 (hepsi A) ve bu bakıma girmeyen devir soruları.
- 03.12.2026 05:55 UTC, AYNEN: "önerilerinide uygula sıkıştırma öncesi" — S-GRT-1 = A.
- 27.11.2026 16:16 UTC, AYNEN: "önerilerini uygula açık sorulara" — S-SUR-1 = B (POS iadesi; kararın metni cari kâhininin KARARLAR §46'sında zaten var — Y34-7).

## 1. CARİ KÂHİNİ — BAKIM 35

### 1.1 Gider Ödemesi ("Karşılığını da Yaz") — S-PG-1 … S-PG-9 = öneriler (YENİ ÖZELLİK; program bugün bunu YAPMIYOR)
Ortak örnek (soruların hepsinde): ev sahibine (cari türü Diğer, açık borcu yok) 16.10'da 9.000 TL havale. Bugün (özellik yokken) sonuç: bakiye Borçlu 9.000, Vade Takip'te 9.000'lik kalem, gider 0.
Kullanıcının seçtiği şıklar (iş listesindeki soru satırları AYNEN; seçilen şık: S-PG-1 … S-PG-8 = A, S-PG-9 = B):
- S-PG-1 Gider Türü → hesap: A (öneri) faturadaki gider listesi + 'Maaş ve Personel'; Demirbaş, Banka Masrafları, POS Komisyonları yok; Kira 770, Reklam 760, Diğer / türsüz 770.90 | B her zaman 770.90.
- S-PG-2 Gider Raporu (Türüne Göre) Gider Ödemelerini gösterir mi: A (öneri) evet | B yalnız fatura.
- S-PG-3 açık borç varken aşan kısım (3.000 açık + 12.000 ödeme): A (öneri) otomatik bölme — karşılık 9.000, bakiye 0 | B açık borç varken kutu görünmez.
- S-PG-4 Çek / Senetle ödeme: A (öneri) kutu görünmez + 'önce Alacak Yaz' cümlesi | B kutu evrakla bağlı | C uç durum böyle kalsın.
- S-PG-5 toplu 'Karşılığını Yaz'ın tarihi ve kilitli dönem: A (öneri) ödemenin tarihi; kilitli dönemdeki kalem nedeniyle 'yazılamayanlar'da | B bugünün tarihi (gider Aralık'a; Ekim mizanında 9.000 kalır).
- S-PG-6 karşılıksız ödeme önerileri: A (öneri) bilgi satırı + 'Verilen Avans (Karşılığı Girilmedi)' etiketi + 'Karşılığını Yaz' düğmesi + kılavuz (sayılar aynı) | B yalnız bilgi satırı + kılavuz.
- S-PG-7 mobil Ödeme: A (öneri) mobilde de kutu (carinin varsayılanıyla, görünür) | B mobilde kutu yok, ödeme avans kalır.
- S-PG-8 düzeltmede karşılık tutarı (12.000 → 10.000): A (öneri) kayıttaki bölünme korunur, karşılık 7.000 | B o anki açık borca göre yeniden (örnekte 5.000) | C uç durum böyle kalsın.
- S-PG-9 devirden önceki karşılığı girilmemiş avans: A devirli dosyada yeni yılın tarihiyle yaz | B (öneri) devir ön izlemesinde bilgi satırı, devir durmaz | C uç durum böyle kalsın.

KURALLAR (ana oturumun özeti — yanıtlar yerine konmuş hâli):
- G1. Ödeme formunda "Gider Ödemesi" işareti konursa ödeme İKİ hareket yazar: aynı tarihli bir Alacak (karşılık; carinin alacağı — "ödenecek" yönünde) ve Ödeme. Karşılık önce, ödeme sonra (aynı günün sırasında karşılık ödemeden ÖNCE).
  Karşılığın bir Gider Türü vardır (aşağıdaki liste; carinin varsayılanıyla gelir, değiştirilebilir).
- G2. Karşılık tutarı (S-PG-3 = A): ödeme − ödeme tarihinde carinin açık "ödenecek" kalemlerinin toplamı (alt sınır 0). Önce açık borç kapanır, kalan karşılık olur.
  Örnek (S-PG-3): 01.10 elle Alacak Yaz 3.000 (Eylül kirası); 16.10 ödeme 12.000, işaretli → 3.000 açık borcu kapatır, karşılık 9.000, bakiye 0.
- G3. (BAŞ MİMAR KARARI BM-PG-1) Karşılık ile ödemenin karşılık tutarı kadar kısmı TEK BORÇ SIRASININ ve fatura kapamasının GİRDİSİNDE birlikte çıkar (ikisi 0'a iner): hiçbir borç kalemiyle
  netleşmez, hiçbir kalemi kapatmaz, avans sayılmaz, mahsup adayı olmaz. Ödemenin KALAN kısmı bugünkü bağsız ödeme kuralıyla dağılır. Kapama sırasına yeni bağ türü EKLENMEZ — bugünkü kapama
  sırası değişmez, yalnız yeni çift birbirini kapatır. Cari bakiyesine ikisi de girer (net etki: kalan kısım kadar).
- G4. Açık borcu olmayan caride tam gider ödemesi: bakiye değişmez; Vade Takip / takvim / zil / nakit akışında kalem YOK; gecikmiş borç değişmez. Ortak örnekte: bakiye 0, Vade Takip'te kalem yok.
- G5. Ödeme silinince karşılık da silinir; geri alınınca ikisi birlikte döner; karşılık tek başına silinemez / düzeltilemez (RET; ekstrede karşılık satırında düzelt / sil yok).
- G6. Ödeme düzeltmesi (S-PG-8 = A): tarih ve cari karşılığa taşınır; tutar değişince KAYITTAKİ bölünme korunur — açık borca giden kısım SABİT, karşılık = yeni tutar − o kısım (alt sınır 0).
  Örnek (S-PG-8): S-PG-3 örneği, ödeme 12.000 → 10.000 düzeltilir → açık borca giden 3.000 aynı, karşılık 7.000, bakiye 0. İşaret kaldırılınca karşılık silinir, ödeme bağsız ödeme olur.
- G7. Sonradan "Karşılığını Yaz" (S-PG-5 = A, S-PG-6 = A): işaretsiz girilmiş (karşılığı girilmemiş) bir ödemenin "Verilen Avans" kalemine sonradan karşılık yazılır — tutar kalemin KALANI
  (ödemenin sonradan bir faturayla kısmen kapanmış kısmı karşılığa girmez), tarih ÖDEMENİN tarihi. Tek kalem ya da toplu (seçilenler): yazılabilenler TEK işlemde birlikte yazılır; yazılamayanlar nedeniyle
  ayrı listelenir ve yazılmaz — nedenler: "Dönem kilitli (<tarih>'e kadar) — önce Dönem Kilidi'ni kaldırın" (kalemin ödeme tarihi kilitli dönemde), "Devirden önceki yıl" (arşiv yılı kalemi),
  "Çek / senetle ödeme". Karşılığı sonradan yazılan ödeme G1–G6'daki çifttir (ödeme silinince karşılık da).
  Örnek (S-PG-5): 16.10 ödemesi (işaretsiz, 9.000 avans), Dönem Kilidi 31.10'a kadar, bugün 02.12 → kalem YAZILAMAYANLAR'da (dönem kilitli), sayılar değişmez; kilit kalkınca Karşılığını Yaz →
  16.10 tarihli 9.000 karşılık, bakiye 0, Vade Takip'te kalem yok.
- G8. Kalemin etiketi (S-PG-6 = A): karşılığı girilmemiş ödemenin alacak kalemi "Verilen Avans (Karşılığı Girilmedi)" (öbür alacak kalemleri bugünkü gibi "Tahsil Edilecek Borç"); zil grubu
  "Karşılığı Girilmedi". Tutar, gün ve durum DEĞİŞMEZ — yalnız metin (modelinde kalem rolü / etiketi yoksa bu madde yalnız KARARLAR'a yazılır).
- G9. İşaret yalnız cari türü Tedarikçi ve Diğer olan caride (Müşteri türlü caride RET). Çek / Senetle ödemede işaret YOK (S-PG-4 = A; RET). Faturaya ya da iadeye BAĞLI ödemede ve POS İadesi'nde
  işaret YOK (RET). Mobil Ödeme formunda da aynı kural (S-PG-7 = A — kanal fark etmez).
- G10. Devir (S-PG-9 = B): devirden önceki yılda karşılığı girilmemiş avans devir ön izlemesinde BİLGİ satırı verir, devir DURMAZ; devirden sonra arşiv yılı kalemi için Karşılığını Yaz YOK
  (G7'nin "Devirden önceki yıl" nedeni). ≤K'deki karşılık + ödeme çifti arşivde kalır ve yeni yıla açık kalem TAŞIMAZ (bakiyesi 0).
- G11. Dönem Kilidi: kilitli döneme karşılık yazılmaz, oradan silinmez (çifte birlikte uygulanır — iki hareket birlikte reddedilir).

GİDER TÜRÜ LİSTESİ (S-PG-1 = A; karşılığın gider hesabı — muhasebe kâhini için, bkz. 2.1):
Kira, Elektrik Su ve Doğalgaz, İnternet ve Telefon, Kırtasiye ve Ofis Malzemesi, Yakıt ve Ulaşım, Bakım ve Onarım, Danışmanlık Muhasebe ve Hukuk, Yemek ve İkram, Sigorta, Yazılım ve Abonelik,
Temizlik ve Güvenlik, Maaş ve Personel → 770 · Reklam ve Pazarlama, Nakliye ve Kargo → 760 · Diğer Giderler ve türsüz → 770.90. Demirbaş, Banka Masrafları, POS ve Ödeme Kuruluşu Komisyonları
listede YOK (seçilemez).

Senaryo önerileri (kendin kurarsın; beklenenler ELLE): tam gider ödemesi (ortak örnek); açık Alacak Yaz + aşan ödeme (S-PG-3); aynı gün Borç Yaz + gider ödemesi (aynı gün netleşme kuralı karşılığa
DOKUNMAZ); gider ödemesinden SONRA girilen, ödemeden önceye tarihli alış faturası (fatura açık kalır, karşılık kapalı kalır); silme / geri alma; düzeltme (tutar, tarih, cari; işaret kaldırma);
eski avansa sonradan Karşılığını Yaz (kısmen faturayla kapanmış olanı dahil — kalanı kadar); kilitli dönem (YAZILAMAYANLAR); Müşteri türlü caride / çekle / faturaya bağlı ödemede işaret RET.

### 1.2 POS iadesi (S-SUR-1 = B) — DİL ADIMI BU BAKIMDA (BAŞ MİMAR KARARI, 03.12.2026)
Kural metni KARARLAR §46'da (Y34-7) zaten var: POS ile alınmış tahsilatın (kısmi) iadesi, iade edilen TAHSİLATI azaltır; tahsilatın kapattığı fatura / kalem o kadar KENDİ VADESİYLE yeniden açılır
(ayrı borç kalemi DEĞİL). Bakım 34 raporunda dil adımı olmadığı için kodlamadın ve bir dil eki önerdin (tahsilatı, tutarı ve tarihi alan bir iade adımı). KARAR: bu bakımda o dil eki EKLENİR ve kural
kodlanır (elle senaryo + rastgele üreticide düşük oranla). Kararın örneği: fatura 3.577,42; POS tahsilatı 189,00; 12.11'de POS iadesi 10,00 → fatura 627,63 açık, kendi vadesiyle; 12.11'de gecikmiş 627,63.
İade, tahsilatın tutarını aşamaz (aşan iade RET). Programın sürücü eşlemesi senin işin DEĞİL — yeni adımı raporun "SÜRÜCÜ İÇİN" bölümünde alan alan yaz.

### 1.3 SK-63 = C — SUSMA (bakım 34 yalnız metnini ekledi)
SK-63 = C ("uç durum böyle kalsın — kâhin SUSAR, program değişmez"): Tablodan Aktar ile açılan mevcut borç kartının carinin öbür kartının taksitini içine alıp almaması. Bakım 34 KARARLAR'a metni yazdı,
ama Tablodan Aktar özetinin (atlanan / kapsanan / oluşan sayıları — senin d72 senaryondaki Tablodan Aktar adımı) beklenenleri hâlâ yazılıyor. Bu bakımda o sınıfın beklenenleri SUS'a alınır
(SUS'a dönen her anahtar adıyla G3'te).

### 1.4 S-K3-2 = A — KİLİT SIRASI (kâhinin okuması DEĞİŞİR)
- S-K3-2 (SORULACAK 02.12.2026 18:12 UTC; SORULDU 18:24 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = A (öneri) — D BM-SORU-1 — kilit paketi tur 3 raporu §9; KAPAMA kuralı → ders 43, 5 dk yetkisi YOK; kararların söylemediği kilit sırası — kâhinin karar notu (Y34-6 (a)) programdan AYRI okuyor, kâhinin senaryolarında bu sıra YOK; uç durum): kilit önce 31.03'e, sonra 31.12'ye konup 30.06'ya GERİ alınırsa, hiç geri alınmamış 31.03 kilit günü, 15.05 tarihli bir bağın (tahsilatın faturaya bağlanması) sınırında sayılsın mı? A (ÖNERİ — bugünkü davranış, kilit tur 2'den aynen): sayılır, sınır 31.03 — örnek takvim sayıları TF2 280,00 / Borç 1.245,40. B (kâhinin okuması): sayılmaz, bağ önceliği — TF2 408,00 / Borç 1.117,40. C: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Sayılar ajanın TÜRETTİĞİ değerler (ölçülmedi) — ana oturum yanıttan önce ölçer; bakiye üçünde aynı. Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz).
KÂHİNE DÜŞEN: KARARLAR §46 Y34-6 (a)'daki okuman (geri alınmış zincirde eski kilit günü bağ sınırında SAYILMAZ, bağ önceliği) DEĞİŞİR → hiç geri alınmamış eski kilit günü (örnekte 31.03), sonraki
bir bağın sınırında SAYILIR. Kararın senaryosunu (kilit 31.03 → 31.12 → 30.06'ya geri; 15.05 tarihli bağ) elle kur, beklenenleri kendin hesapla (örnekteki sayılar ölçülmemiş türetmedir).

### 1.5 S-K3-1 = A — kâhinin bugünkü okuması (DEĞİŞMEZ)
- S-K3-1 (SORULACAK 02.12.2026 18:12 UTC; SORULDU 18:24 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = A (öneri) — D BM-SORU-1 — kilit paketi tur 3 raporu §9; KAPAMA kuralı → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar bugünkü davranış; kâhinle program AYRIŞIYOR — 12 fark satırı, ajan ölçtü; uç durum): kilitten SONRA tarihli bir Mahsup Et'in bağlandığı satış faturası, kilit anında bağsız tahsilatla kapanmış çıkarsa Mahsup Et'in kesilen tutarı ne olsun? Örnek (kâhinin d75 kurgusu): MHF1 satış 10.000 (01.11); Borç Yaz 10.000 (05.12, vade 31.03); MHF3 satış 10.000 (05.01); MHA alış 10.000 (06.01); 07.01'de Mahsup Et MHF1 ↔ MHA; sonra 20.11 tarihli bağsız 10.000 tahsilat girilir; kilit 31.12. A (ÖNERİ — kâhinin okuması): Mahsup Et alış faturasını kapatır; satış tarafının kesilen kısmı bağsız tahsilat gibi en eski açık alacağa gider — MHA 0, MHF3 0, Borç 10.000. B (bugünkü davranış): Mahsup Et iki belgede birlikte kesilir, uygulanmamış sayılır — MHA 10.000 açık (ödenecek), MHF3 10.000 açık, Borç 10.000. C: uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Üçünde de cari bakiyesi 10.000 ve net görünüm (gecikmiş, takvim, zil, Vade Takip) aynı; ayrışma yalnız fatura durumunda (Açık Faturalar, fatura kartı, Faturalar listesi). Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz). Yanıt kilit paketinin sonraki küçük turuna (A) ya da kâhine (B / C) girer.
KÂHİNE DÜŞEN: A senin okumandır. Modelinde zaten böyleyse "zaten var — §X" yaz, yeniden işleme; SUS ise SUS'tan çıkar ve beklenenleri yaz.

### 1.6 S-KLDK-2 = A — kilitten sonra kilitli dönemdeki faturaya BAĞLI iade
- S-KLDK-2 (SORULACAK 03.12.2026 02:47 UTC; SORULDU 02:49 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = A (öneri) — D BM-SORU-1 — kilit birleşiminin dar kontrolü BULGU 2: ORTA, ÖNCEDEN VAR (2.5.1 kodunda aynı sayılar, iki saat diliminde aynı); KAPAMA kuralı → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar bugünkü davranış; uç durum; D BM-KLDK-0): Dönem Kilidi'nden SONRA, kilitli dönemdeki bir faturaya BAĞLI İADE faturası kesilirse iade nereye sayılsın? Örnek: SKF faturası 01.12.2026 900 TL; 02.12 Mevcut Borç taksit kartı 600 TL (3 taksit, ilk vade 01.02.2027); 10.12 bağsız tahsilat 300 TL; kilit 31.12.2026; 05.01.2027 SKF2 faturası 300 TL; 10.01.2027 SKF'ye bağlı 300 TL iade. BUGÜN: iade SKF'yi kapatıyor, kilitli dönemde SKF'yi kapatmış olan 10.12 tahsilatı karta kayıyor (kart ödenen 300 / kalan 300); SKF2 300 açık ve GECİKMİŞ 300 — kilit anındaki kapanış kayıyor (S-T4-1 = A bunu kilitten sonra bağlanan tahsilat / mahsup için yasakladı; iade için kural yok). A (ÖNERİ): iade de kilitten sonra bağlanan tahsilat gibi davransın (S-T4-1 = A ile aynı çizgi): kilit anındaki kapanış yerinde kalır, iadenin 300'ü bağsız gibi en eski borca gider → SKF2 kapanır, gecikmiş 0, kart ödenen 0 / kalan 600 (vadesi gelmemiş). B: iade kartı keser (kilitten ÖNCE kesilen iadedeki gibi): kart 300'e iner, SKF2 300 açık ve gecikmiş kalır. C: Uç durum böyle kalsın (BİLİNEN SINIR). Üçünde de cari bakiye 600. Yaygın programlardaki karşılığı doğrulanmadı.
KÂHİNE DÜŞEN: kilitten SONRA tarihli, kilitli dönemdeki bir faturaya BAĞLI iade, kilitten sonra bağlanan tahsilat gibi davranır (S-T4-1 = A çizgisi — KARARLAR §44 / §46'daki kilit sınırında bağ kuralı):
kilit anındaki kapanış yerinde kalır, iadenin tutarı bağsız gibi en eski açık borca gider.

### 1.7 S-SUR7-1 = A — Excel / Sheets taksit kartının ödenmiş kısmının TARİHİ
- S-SUR7-1 (SORULACAK 03.12.2026 00:29 UTC; SORULDU 00:29 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = A (öneri) — D BM-SORU-1 — sürücü bakımı 7 raporu P-1; PARA kuralı (Cari Mizanı tarihi) → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar bugünkü davranış): Excel / Sheets'ten yüklenen taksit kartının 'Excel'de ödenmiş' (önceden ödenen) kısmı programın cari defterinde YÜKLEME GÜNÜNDE yazılıyor; muhasebe defteri ise kartın Kayıt Tarihi'ni kullanıyor (S-KD-3 = B). Örnek: Kayıt Tarihi 15.11, Ödenen 100,00, yükleme 05.01 → 31.12'de Cari Mizanı program 900,00, defter 800,00 (aynı caride modül ≠ defter); devir planında kartın ilk taksiti 300,00 ↔ 200,00. Aynı kök neden devirsiz dosyada da var (Kayıt Tarihi ile yükleme günü arasındaki günlerde Cari Mizanı defterden farklı); bugünkü bakiye iki seçenekte de aynı. A (ÖNERİ): ödenmiş kısım Kayıt Tarihi'nde yazılır — modül = defter (31.12'de 800,00 / 800,00), S-KD-3 = B ile tutarlı; geçmiş Kayıt Tarihli Excel kartlarında o aralıktaki Cari Mizanı defterle aynı olacak biçimde değişir. B: bugünkü davranış — yükleme gününde; modül ≠ defter kalır, devir bu farkı yeni yıla taşır. Excel'den geçen müşteride yaygın → uç durum DEĞİL. Yaygın programlarda nasıl: belgesi okunmadı (dayanak yazılmaz). Yanıt D4a TUR 2'ye (tek borç sırası / kart girdisi) girer.
KÂHİNE DÜŞEN: modelinde Excel / Sheets kartının "önceden ödenen" kısmı bir tarih / hareket olarak varsa o tarih kartın Kayıt Tarihi'dir (yükleme günü DEĞİL). Modelin bunu tarihsiz tutuyorsa
"kapsam dışı — tarih yok" yaz.

### 1.8 S-GRT-1 = A — rapor toplamı (yalnız modelinde rapor toplamı varsa)
- S-GRT-1 (SORULACAK 03.12.2026 05:35 UTC; SORULDU 05:38 UTC turunun son iletisinde (A / B + öneri A + sayılar); YANITLANDI 03.12.2026 05:55 UTC = A (öneri; kullanıcı AYNEN: "önerilerinide uygula sıkıştırma öncesi") — D BM-SORU-2 — Mİ-2 + BKT-1 TEK DAR KONTROLÜNÜN sorusu; RAPOR TOPLAMI kuralı → ders 43, 5 dk yetkisi YOK; ana oturum KENDİ küçük verisiyle iki TZ + eski kodda yeniden üretti — D BM-DKMB-1; yanıta kadar kod DEĞİŞMEZ): 'Grup Bazında Tahsilat ve Gecikme' raporunun 'Tahsilat' sütunu ve TOPLAM'ı Excel'den gelen açılışı (Önceden Ödenen) içermiyor; açılış ayrı 'Önceden Ödenen (Açılış)' sütununda. Örnek (Bu Yıl; A Grubu: Excel'den 1.200 TL / 4 taksit, Ödenen 300; karttan 200 nakit tahsilat; ikinci cari 100 nakit): grup raporu Tahsilat 300 + ayrı sütunda açılış 300; Cari Bazında Tahsilat Toplam 600 (açılış dahil); Taksit Tahsilatları Toplam 500 (karttaki 200 + açılış 300); Cari ekranındaki Grup Özeti (2.5.1'den beri) Tahsilat 300, açılış ayrı. 03.10.2026 kalıcı kararı: 'Tahsilat raporlarında toplam Excel'den gelen açılışı (önceden ödenen) DAHİL eder; Kasa raporları değişmez'. A (ÖNERİ): grup raporunun Tahsilat'ı ve TOPLAM'ı açılışı içerir (örnekte 600; 'Önceden Ödenen (Açılış)' sütunu Nakit / POS gibi kırılım olarak kalır) ve Cari ekranındaki Grup Özeti de aynı (600) — üç rapor aynı sayıyı gösterir. B: bugünkü hâl kalır (300, açılış ayrı); iki ekranda sütun adı 'Tahsilat (Açılış Hariç)' olur, fark görünür. Uç durum değil (Excel'den yüklenen her taksit kartında açılış var) → üçüncü seçenek yok. Yaygın programlardaki karşılığı doğrulanmadı (dayanak 03.10 kararı).
Beklenti cümlesi (kod turunun raporundan, yalnız karar metninden): "Grup Bazında Tahsilat ve Gecikme raporunun Tahsilat sütunu ve TOPLAM'ı, Excel'den gelen açılışı (Önceden Ödenen) İÇERİR. 'Önceden
Ödenen (Açılış)' Nakit / POS / Havale / Çek / Senet gibi kırılım sütunudur; kırılımların toplamı = Tahsilat. Cari ekranındaki Grup Özeti'nin Tahsilat'ı da aynı kuraldır. Kararın örneğinde (A Grubu:
Excel'den 1.200 TL / 4 taksit, Ödenen 300; karttan 200 nakit; ikinci cari 100 nakit) grup raporu Tahsilat 600 = Cari Bazında Tahsilat 600 = Grup Özeti 600; Taksit Tahsilatları 500 (yalnız taksit tarafı)."
KÂHİNE DÜŞEN: modelinde grup / tahsilat raporu toplamı YOKSA yalnız KARARLAR'a kural olarak yaz, senaryo ve dil eki AÇMA (DENENMEYEN'e). Varsa kuralı uygula.

## 2. MUHASEBE KÂHİNİ — BAKIM 15

### 2.1 Gider Ödemesi (1.1'in defter tarafı; S-PG-1 = A, S-PG-2 = A, S-PG-9 = B)
- M1. Karşılık maddesi: B gider hesabı / A carinin kontrol hesabı (cari türüne göre); tarih karşılığın tarihi; KDV YOK. Gider hesabı Gider Türü'nün hesabı (1.1'deki liste: 770 / 760;
  Diğer Giderler ve türsüz → 770.90).
- M2. Ödeme maddesi DEĞİŞMEZ (nakit B cari / A 100; havale B cari / A 102 alt hesabı; kredi kartı B cari / A 309 alt hesabı — bugünkü ödeme kuralın).
- M3. Gelir Tablosu: 770 / 770.90 → Genel Yönetim Giderleri; 760 → Pazarlama Satış ve Dağıtım Giderleri. Kasa / banka bakiyesi karşılıktan ETKİLENMEZ.
- M4. Silinen çiftin iki maddesi de yok sayılır; kilitli dönem dondurması çifte birlikte uygulanır (kilitli döneme karşılık yazılmaz, oradan silinmez).
- M5. Devir (S-PG-9 = B): ≤K'deki çift arşivde; yeni yıla açık kalem TAŞIMAZ; ≤K'de karşılığı girilmemiş avans bugünkü devir kuralınla açık kalem olarak geçer ve devir ön izlemesi BİLGİ satırı
  verir (durdurmaz); devirden sonra arşiv yılı kalemi için Karşılığını Yaz YOK.
- M6. Sonradan Karşılığını Yaz (G7): madde ÖDEMENİN tarihiyle; kilitli dönemdeyse yazılmaz (ret nedeni "dönem kilitli").
- S-PG-2 = A: "Gider Raporu (Türüne Göre)" Gider Ödemesi karşılıklarını türüyle gösterir (Belge sayısı ayrı, KDV 0). Modelinde bu rapor yoksa yalnız KARARLAR'a yaz (DENENMEYEN).
Elle örnek (ortak örnek, tür Kira): 16.10 karşılık B 770 9.000 / A cari 9.000; ödeme B cari 9.000 / A 102.xx 9.000 → Ekim Gelir Tablosu Genel Yönetim Giderleri 9.000; cari kontrol hesabı 0;
banka −9.000 (bugünkü gibi).

### 2.2 S-KLDK-1 = A — Kural Farkı Düzeltme Fişi varken Dönem Kilidi'nin geri alınması
- S-KLDK-1 (SORULACAK 03.12.2026 02:47 UTC; SORULDU 02:49 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = A (öneri) — D BM-SORU-1 — kilit birleşiminin dar kontrolü BULGU 1: YÜKSEK, GERİLEME (kilit tur 1'deki S-KD2-3 = A uygulaması); DÖNEM KİLİDİ / DEFTER kuralı → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar bugünkü davranış; D BM-KLDK-0): Kural Farkı Düzeltme Fişi yazıldıktan sonra Dönem Kilidi ileri alınırsa kilit bir daha geri alınamıyor. Örnek (gerçek 2.4.9 verisi): kilit 31.12.2025; fiş 01.01.2026, 22.300,00 TL (31.12.2025 ve öncesindeki farkı düzeltiyor); kilit sonra 31.03.2026'ya alındı; kilidi 31.01.2026'ya geri almak REDDEDİLİYOR (fişin düzelttiği gün yine kilitli kalacakken); iletinin önerdiği 'önce Ters Kaydet' ekrandan yapılamıyor (ters kayıt fişin tarihine, 01.01.2026'ya atılmak istiyor; o gün kilitli) → ÇIKIŞSIZ; iletide dönem de yanlış (31.03.2026 yazıyor; fişin düzelttiği dönem 31.12.2025 ve öncesi). 2.5.1 kodunda aynı geri alma yapılıyor, fark ikinci kez yazılmıyor. A (ÖNERİ): ret YALNIZ kilit fişin düzelttiği günün (örnekte 31.12.2025) ÖNCESİNE alınmak istendiğinde; o güne kadar geri alma serbest, fiş yerinde kalır (2.5.1'deki gibi, ikinci fiş açılmaz). Daha geriye inmek için ileti üç adımı ve fişin düzelttiği dönemi yazar: kilidi 31.12.2025'e al → fişi Ters Kaydet (kendi tarihiyle) → kilidi istediğin tarihe al (o dönemde fark hâlâ varsa program yeni fişi önerir). Ölçüldü (aynı adımlar 2.5.1 kodunda): üç adım geçti; fiş ve ters kaydı aynı gün → fark hiçbir gün iki kez sayılmıyor; kilit 30.11.2025'e alınınca program 22.300 TL'lik farkı yeni fişle düzeltmeyi öneriyor (fark o dönemde gerçekten var). B: bugünkü ret kalsın (kilit geri alınamaz), ekrandaki Ters Kaydet kilitten sonraki ilk güne (örnekte 01.04.2026) atılsın. Ölçüldü: ters kayıt 01.04.2026'ya, kilit 31.01.2026'ya alınınca program aynı farkı 01.02.2026 tarihli İKİNCİ fişle yazdırıyor → 01.02–31.03.2026 arasında 22.300 TL iki kez sayılır. C: Uç durum böyle kalsın (BİLİNEN SINIR) — kullanıcı kilidi geri alamaz. Yaygın programlardaki karşılığı doğrulanmadı.
KÂHİNE DÜŞEN: K-D 3'teki "Kilidi Aç + etkin Kural Farkı Düzeltme Fişi" reddin DEĞİŞİR: geri alma YALNIZ hedef gün fişin DÜZELTTİĞİ günün ÖNCESİNDEYSE reddedilir (fiş başına; iki etkin fişte her biri
kendi düzelttiği günle); o güne kadar (o gün dahil) geri alma KABUL, fiş yerinde kalır, İKİNCİ fiş açılmaz; kilidin kaldırılması (tarihsiz Kilidi Aç) da aynı kuralla (düzelttiği günün öncesine
inmek sayılır — ret). Üç adımlı yol: kilidi fişin düzelttiği güne al → fişi Ters Kaydet (fişin KENDİ tarihiyle) → kilidi istenen güne al (o dönemde fark hâlâ varsa yeni fiş önerilir). İleti metni senin
işin değil — ret kodu + kabul / ret ayrımı.

### 2.3 S-SUR7-1 = A — Excel / Sheets kartının ödenmiş kısmı (modül = defter)
(Karar metni 1.7'de AYNEN.) KÂHİNE DÜŞEN: K-D 2'de (S-KD-3 = B) madde kartın Kayıt Tarihi'nde, yükleme anı yok sayılıyordu; bu karar CARİ DEFTER (modül) tarafını da Kayıt Tarihi'ne alır →
Kayıt Tarihi ile yükleme günü arasındaki günlerde de modül = defter (Cari Mizanı defterle aynı). Modelinde "modül ≠ defter" diye susulan / ayrıştırılan bir alan varsa kalkar.

### 2.4 Kilit sınırı kuralları (S-KLDK-2 = A, S-K3-1 = A, S-K3-2 = A) — muhasebe kâhininin Tek Yükümlülük Kuyruğu
Karar metinleri 1.4–1.6'da AYNEN. Kuyruk modelin bu sınıfları (kilitten sonra bağlanan iade, kilitten sonraki Mahsup Et, geri alınmış kilit zinciri) kapsıyorsa cari kâhiniyle AYNI kural; kapsamıyorsa
"kapsam dışı" yaz (yeni dil adımı açma).

### 2.5 POS iadesi (S-SUR-1 = B)
K-D 3'te işlendi (bakımın başlığında). Defter tarafı tamam mı denetle; yoksa 1.2'deki kuralla işle (iade tahsilatı azaltır, kapattığı kalem kendi vadesiyle yeniden açılır).

## 3. BU BAKIMA GİRMEYENLER
- Devir kuralları (S-DKDV-1, S-D4B2-1, S-D4B1-1, S-YEN-1, S-D4A2-1): muhasebe kâhininin SONRAKİ devir bakımına (ayrı girdiyle). Bu bakımda dokunma.
- WhatsApp kâhini (Gider Ödemesinin Ödeme Hatırlatma tutarına etkisi — "kime kaç kez" kuralı DEĞİŞMEZ): ayrı küçük bakım.
- Yanıtı gelmemiş sorular: hiçbiri işlenmez (SUS bile açılmaz).

## 4. DİL EKİ YETKİSİ (BAŞ MİMAR KARARI, 03.12.2026)
Bu bakımda YENİ DİL ADIMI / ALANI EKLENEBİLİR, yalnız şunlar için: (a) POS iadesi (1.2); (b) Gider Ödemesi — ödemede işaret + Gider Türü (G1, G9), işaretin kaldırılması / düzeltme (G6),
sonradan Karşılığını Yaz (tek kalem ve toplu; G7). Başka her yeni adım gerekirse EKLEME — SUS + DENENMEYEN + raporda "SÜRÜCÜ İÇİN" satırı. Her yeni adım / alan raporun "SÜRÜCÜ İÇİN" bölümünde alan alan
(adım adı, alanlar, anlamı, beklenen ret kodları). Programda Gider Ödemesi BUGÜN YOK: Gider Ödemesi senaryolarını AYRI dosyada / ayrı önekle tut ki ana oturum programla karşılaştırmada onları "Gider Ödemesi
(yapım aşaması)" diye ayırabilsin; senaryo adlarını raporda listele.
