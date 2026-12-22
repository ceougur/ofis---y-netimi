# P2b — KDV devir: K−2 azalışı, 2.5.2 ile devredilmiş dosya, kalemsiz iade bölmesi, Kapatılacak Fatura bağının kilidi — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/p2b-uret.py)

## 0. Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190

### C.0 Her pakette ortak kurallar (görev metnine AYNEN)
- AJAN KOŞAR, yalnız: değişen alanın testleri; eski kodda kırmızı (ders 7; eski kod AYRI kopyada — ders 23 / 51); para çekirdeğinde 3–5 mutant.
- AJANA VERİLMEZ (ana oturum / CI): tam `npm test`, uçtan uca yığını, komşu taraması, ikinci saat diliminde geniş koşu, tohum / mutabakat,
  kâhin karşılaştırması, gerçek veri, hız ölçümü.
- ANA YANIT ≤ 90 dk: düzeltme + çekirdek testler + eski kod kırmızısı commit'lenip yedek dalına (`claude/ajan-253-<ad>`) gönderilir; ana oturum o
  commit'ten yeniden koşuya paralel başlar; kalan maddeler süre hedefiyle; gerekince "bitir ve raporla" (ders 46).
- Model / efor: kuruluş modeli sınıfı, efor high (BM-SORU-45); worktree yalıtımı; her tur yeni ajan (ders 46).
- Ders 5 / 40: kâhin ve program aynı elden kural almaz — beklenen sayı kullanıcı kararından, 2.5.1'in (v2.5.1 = 2525b2f98) ya da 2.5.2'nin gerçek
  kodundan ya da kodu görmeyen kâhinden.

## 1. Kullanıcı kararları ve kayıtları — docs/devir/2.5.3-IS-LISTESI.md C ve D (AYNEN; KULLANICI KARARLARI senin dayanağın)

- KB2-1…6 (SORULACAK 07:07 UTC → SORULDU 07:54 UTC turun son iletisinde; ders 43 — KDV / devir / kilit kuralı: YANITA KADAR ne kâhinde ne kodda kesinleşir, 5 dk yetkisi YOK; KB-2'nin tek listesi, tam metin docs/devir/2.5.3-DEVAM/kb2-rapor.md 'KULLANICIYA SORULMALI' AYNEN): kb2-1 devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna eklenir mi — ÖNERİ A (eklenmez; düzeltme Geri Al + yeniden mahsup; program bugün EKLİYOR — bilinen ayrışma, sürücüde adıyla); kb2-2 K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış — ÖNERİ A (K−1 gibi devri durdurur; BAŞ MİMAR YORUMU: seyrek, C de olur); kb2-3 K−1'de mahsuptan sonra Hesaplanan değişimi / İndirilecek artışı — ÖNERİ B (bilgi kalır); kb2-4 kalemsiz iadede bölme yuvarlaması — ÖNERİ A (matrah önce: 833,33 + 166,66); kb2-5 K'nin Aralık mahsubu yoksa K−1 artığını hangi mahsup düşer — ÖNERİ A (yalnız Aralık mahsubu); kb2-6 bağ / iade / Mahsup Et'in kilit ölçüsü (BM35-1 ↔ S-K4B3-2 = B, S-T2-1 = B (ii)) — ÖNERİ B (güncel kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi ve Mahsup Et yazılış kilidinde; BAŞ MİMAR YORUMU: BM35-1'in kullanıcı kararlarıyla çelişen kısmı geri çekilir — ders 40). Her birinde C = "Uç durum böyle kalsın (BİLİNEN SINIR)"; yaygın programlarda: okunmadı. ETKİ: P2 / P4a görev metinlerinde bu dallar "YANITI BEKLİYOR" diye ayrılır. → YANITLANDI 07:57 UTC (kullanıcı AYNEN: "hepsinde önerin" — her soruda ÖNERİ; D BM-253-SORU-1).

- BM-253-SORU-1 (KULLANICI KARARI 12.12.2026 07:57 UTC; AYNEN: "hepsinde önerin" — 07:54 UTC turun son iletisinde sorulan 18 kural sorusu ÖNERİYLE yanıtlandı; ders 43 soruları, yanıt beklendi): S-MMI-1 = A (iptal tarihinde ters kayıt; ZAMAN 2.5.4), S-MMI-2 = A ('Neden' seçimi, İndirim → 611 + yardım metni), S-MMI-3 = A (Tek Düzen adı), S-MMI-4 = A (Finansman → 780, tanınmayan → 770.90), S-MMI-5 = A (Değersiz Alacak KDV payı kutusu varsayılan işaretsiz), S-MMI-7 = A (uyarı + onay); S-MMI-H1 = A (eski 653 kayıtları DEĞİŞMEZ; sürüm notunda tek cümle + öneri eki: 'Banka → Diğer Gider ile girilmiş eski giderler Komisyon Giderleri (653) hesabında görünebilir; İşlemi Düzelt ile düzeltilmiş eski kayıtların hesabını da mali müşavirinizle kontrol edin'); KS41-1 = B (kilit varken yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını aşan kısmı carinin AVANSI), KS41-2 = B (kart 900 / Kalan 600; sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi; bakiye 600, 15.03 gecikmiş 300), KS41-3 = A (kilit yokken küçültme kartın açığını aşarsa ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0), KS41-4 = A (S118 B kuralı aynen: kalan kadarı kartı kapatır, artanı avans), KS41-5 = A (kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar); KB2-1 = A (devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna EKLENMEZ; düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsupla — S4 A; devirli ve devirsiz aynı kural), KB2-2 = A (K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış K−1 gibi devri durdurur; adım yolu yazılır), KB2-3 = B (K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan değişimi ya da İndirilecek artışı yalnız bilgi), KB2-4 = A (kalemsiz iadede matrah önce yuvarlanır, KDV = toplam − matrah: 999,99 → 833,33 + 166,66), KB2-5 = A (K'nin Aralık mahsubu yoksa K−1 artığını yalnız Aralık mahsubu düşer — Aralık hareketi yoksa da yapılabilir; devir iletisi 'Aralık mahsubunu yapın' der), KB2-6 = B (GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B (ii)) yazılış kilidinde; S19 karşılıksız yazım anında — BM35-1'in bu iki kararla çelişen kısmı GERİ ÇEKİLDİ, ders 40). SONUÇLAR (BAŞ MİMAR KARARLARI — sıra / kapsam, yeni kural değil; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): (1) KS41 yanıtları TOPLU KÂHİN BAKIMI kuralıyla TEK cari kâhini bakımında (KB-1b; kodu görmez); çalışan P1'e ek kapsam GÖNDERİLMEZ (ders 46) — P1 2.5.2 davranışını korur, KS41 kodu P1b'de (P1 ana yanıtı + KB-1b birleşimi sonrası). (2) KB2 yanıtları TEK muhasebe kâhini bakımında (KB-2b; kodu görmez): kâhinde SUSAN / kodlanmamış dallar (KB2-2 A, KB2-4 A, KB2-6 B) yazılır; KB2-1 A, KB2-3 B, KB2-5 A kâhinin bugünkü kuralıdır (değişmez, bakım teyit eder). Programın tarafı P2'de: KB2-1 A (program bugün Ocak mahsubuna EKLİYOR — bilinen ayrışma kapanır), KB2-2 A, KB2-5 A (ileti); KB2-4 ve KB2-6'nın programdaki karşılığı KB-2b'nin sürücü karşılaştırmasında görülen farka göre pakete ayrılır (tahminle değil — ders 6). (3) S-MMI-1…5, 7 → 2.5.4 (F-6 = A; S-MMI-1 zamanı da 2.5.4): kod ve kural kitabına işlenmesi 2.5.4'ün muhasebe kâhini bakımıyla (B). (4) S-MMI-H1 = A → 2.5.3 sürüm notu (DEGISIKLIKLER + yayın metni) — A 'Yayın notu' satırı. (5) SIRA: çalışan dk-h1, P1 (2 / 4); d3e tamamlanınca (sürücü ayrımı + commit) P2 ve KB-2b (4 / 4); ilk boşalan yerde KB-1b; P4a (F-4 = A) P2'den sonra (renew çakışması), P3b P2'den sonra, G1 P1'den sonra.

- S-P2-ESKI-B (SORULACAK → SORULDU turun son iletisinde; ders 43 — KDV kuralı, 5 dk yetkisi YOK): 2.5.2 ile zaten devredilmiş dosyada devirden önce yapılmış, devredilen yılın azalışını taşımış Ocak mahsubu. Bugün 2.5.2'nin kendisinde açık: Ocak 'Mahsuptan Sonra Değişti' görünür; kullanıcı uyup Geri Al + yeniden mahsup yaparsa 191'de 60 TL açık kalır. A (ÖNERİ): 2.5.2'nin taşıması geçerli sayılır, işaret görünmez, yeniden mahsupta artık yine Ocak'a taşınır (sayılar bugünkü gibi). B: işaret kalır; artık yeni yılın Aralık mahsubunda ayrı satırla düşülür. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda: okunmadı. → YANITLANDI 15:43 UTC, kullanıcı AYNEN: "hepsinde önerin" → A (D BM-253-SORU-6).

- BM-253-SORU-6 (KULLANICI KARARI 12.12.2026 15:43 UTC; AYNEN: "hepsinde önerin" — turun son iletisinde sorulan iki ders 43 sorusunun yanıtı): S-P2-ESKI-B = A — 2.5.2 ile devredilmiş dosyada devirden önce yapılmış Ocak mahsubunun taşıması geçerli sayılır ('Mahsuptan Sonra Değişti' görünmez; Geri Al + yeniden mahsupta açılıştaki dönem etiketli 191 artığı yine Ocak'a taşınır) → P2b'de kodlanır, KB-2b sonrası kâhine de girer (kâhin bakımında). S-P2-OZET-1 = B — yeniden yapılması gereken mahsup KDV Özeti'nde bugünkü hesaptan + 'mahsubu geri alıp yeniden mahsup edin' notu (P2'nin uyguladığı; kesinleşti). Aynı iletide gösterilen BM-253-P2-R (1) baş mimar kararına (ayrı satır göçsüz, A 2.5.4'e) itiraz yok.

- S-K2DUS-1 (SORULACAK → SORULDU turun son iletisinde; ders 43 — KDV kapama): iki yıl önceki Aralık'ın düşülmemiş KDV azalışını hangi Aralık mahsubu düşer? Örnek: 2024 Aralık mahsubundan sonra 2024 Aralık alış faturası (KDV 10,00) iptal; 2026 devri durur. A (ÖNERİ): 2026 Aralık mahsubu (360 +10,00; kilitli 2025'e dokunmaz). B: 2025 Aralık mahsubu (kilit açılır). C: Uç durum böyle kalsın (BİLİNEN SINIR). → YANITLANDI 15:58 UTC, kullanıcı AYNEN: "hepsinde önerin" → A (D BM-253-SORU-8).

- S-K32-TEYIT (SORULACAK → SORULDU; ders 43 — kapama teyidi): güncel kilit tarihi bağın gününü kapsar mı? s160: A (ÖNERİ, kâhine işlendi) kilit 30.06 → fatura açığı 408,00, gecikmiş 408,00; B eski sayı (kilit 31.03) 280,00; C Uç durum böyle kalsın. → YANITLANDI 15:58 UTC, kullanıcı AYNEN: "hepsinde önerin" → A (D BM-253-SORU-8).

- BM-253-SORU-8 (KULLANICI KARARI 12.12.2026 15:58 UTC; AYNEN: "hepsinde önerin" — turun son iletisinde sorulan dört ders 43 sorusunun yanıtı): S-K2DUS-1 = A (iki yıl önceki Aralık'ın düşülmemiş azalışını K'nin Aralık mahsubu düşer; kilitli ara yıla dokunulmaz); S-K32-TEYIT = A (güncel kilit bağın gününü kapsar; s160 408,00 — kâhindeki hâli kesinleşti); S-KSEML-S20 = B (yedekten / eski sürümden gelen açığı aşan Mahsup Et aynen korunur, alış Mahsup Et ile kapanır) → satış tarafının görünümü S-KSEML-S20b olarak AYNI iletide soruldu; S-KD3AF-1 = A (devir açık faturayı fatura görünümündeki kalanıyla taşır). SONUÇ: muhasebe kâhininde KB-2c (S-KSEML-S20b yanıtıyla birlikte, tek tur); P2b / P1b kâhinle karşılaştırır. → 15:59 UTC S-KSEML-S20b = A (kullanıcı AYNEN: "hepsinde önerin"): satış faturası 0 kalır, fazla tutar carinin karşı bakiyesinde (avans / alacak) görünür; cari bakiyesi değişmez.

- BM-253-P2-OKU (09:02 UTC; BAŞ MİMAR OKUMASI — kararların birlikte okunuşu, YENİ KURAL DEĞİL (ders 40); P2 görev metnine AYNEN girer; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): (1) S4 = A (YIL İÇİ: mahsuptan sonra girilen, İndirilecek KDV'yi azaltan kayıt girildiği ayın mahsubuna girer) DEĞİŞMEZ — P2 yıl içi taşımayı ve onun satır etiketini değiştirmez. KB2-1 = A ve KB2-5 = A YIL SINIRINDA uygulanır: (a) K'nin mahsuptan sonra azalan İndirilecek KDV'si K+1'in mahsubuna KATILMAZ (program bugün Ocak mahsubuna katıyor — bilinen ayrışma kb2-1); düzeltme K'nin mahsubunu Geri Al + yeniden mahsupla (S-DKSON-1 = A: azalış devredilen yılın son mahsubunda düşülür); (b) önceki yılın (K−1) mahsupla düşülmemiş azalışı K'nin Aralık DIŞI mahsuplarına KATILMAZ; yalnız K'nin Aralık mahsubu onu AYRI satırla (dönem etiketi azalışın ayı — KB-2 raporu İ20-3 (ii)) düşer; yeni yıl açılışında dönem etiketi başına 191 artığı kalmaz. (2) K−1 azalışında devir durur; ileti azalışın AYINI ve TUTARINI söyler (S-O1K-1 = A), reddin ay listesi azalışın ayıdır; adımlar: (varsa K+1 mahsuplarını yeniden eskiye Geri Al →) K'nin Aralık mahsubunu Geri Al → yeniden mahsup (→ geri alınan her ayı sırayla yeniden — B 215 D-2) → Ön İzleme; K'nin Aralık mahsubu yoksa 'Aralık mahsubunu yapın' (KB2-5 = A — Aralık hareketi olmasa da Aralık mahsubu yapılabilmeli; program bugün izin vermiyorsa P2 izin verir). (3) KB2-2 = A (K−2 ve öncesinin düşülmemiş azalışı da devri durdurur) KESİN; ama düşecek fiş (K−2'nin yılı kapalı / devredilmiş olabilir — hangi yılın Aralık'ı) ve adım yolu iki okumalı → P2 bu dalı KODLAMAZ (bugünkü davranış korunur), raporda 'KB2-2 YANITI BEKLİYOR' tablosu (bugünkü davranış örnek sayıyla · her okumada ne değişir · kodda nereye dokunulur); kodu P2b'de — KB-2b'nin okumasından ya da kullanıcı yanıtından sonra. (4) B 246 (i) (Devri Yenile Bitir'inde ikinci istisna) koddan değerlendirmesi P2'ye verilir; yalnız testle yeniden üretilirse düzeltilir, değilse DOĞRULANMADI. (5) KB2-4 ve KB2-6'nın programdaki karşılığı P2'de DEĞİL — KB-2b'nin sürücü karşılaştırmasında görülen farka göre ayrı pakete (ders 6). (6) 2.5.2 VERİSİ — Aralık artığını taşımış, 2.5.2'nin yazdığı Ocak mahsubu: (a) devirden önceki dosyada yeni kural Ocak'ı 'Mahsuptan Sonra Değişti' sayar, devir durur, B 251'in adımları düzeltir (karar içinde — test); (b) 2.5.2 ile ZATEN devredilmiş dosyada (yeni yıl açılışında 191 artığı + onu taşımış Ocak mahsubu) yeni kural Ocak'ı işaretleyebilir ve yeniden mahsup artığı Aralık'a kaydırır — kararlarda YOK: P2 v2.5.2'nin GERÇEK koduyla üretilmiş veride önce → sonra ölçer, raporun başına yazar; kural seçimi gerekirse 'KULLANICIYA SORULMALI' (A: 2.5.2'nin kaydettiği taşıma geçerli sayılır, işaret doğmaz; B: işaretlenir, yeniden mahsupta artık Aralık'ta düşülür; C: Uç durum böyle kalsın (BİLİNEN SINIR)); yanıta kadar (b)'ye özel kod YAZILMAZ — kodu P2b'de. (7) BEKÇİ (kararlardan: S4 = A + S-O1K-1 = A 'düşülmemiş'): K−1'de YIL İÇİNDE düşülmüş azalış (ör. Mart mahsubundan sonra girilen Mart azalışını Nisan mahsubu düşmüş) sonraki devri DURDURMAZ — kalıcı test. (8) Plan satırındaki 'p-kusku (KDV 80 / KDV 20) ve p-kusku-b (Y 0 / Y 20) sayıları' 2.5.2'nin yıl aşan taşımasıyla yazılmıştı; KB2-1 = A ile beklenen sayılar kâhinin elle hesabından (p2-surucu.md — s198 / s199 aileleri) ve ana oturumun elle hesabından (görev metnindeki KABUL TABLOSU) alınır; betiklerin verisi ve akışı kalıcı teste taban olur. (9) B 241: KDV Mahsup Fişi listesinde 'Mahsuptan Sonra Değişti' YENİDEN YAPILACAK mahsubun satırında görünür (ön denetimin adım listesiyle AYNI hesap — tek formül); azalışın kendi ayı S4 düzeninde 'Etkin' kalabilir; ileti ikisini de adıyla söyler. (10) Mutant sayısı plan satırındaki 3 yerine 5 (para çekirdeği 3–5; beş ayrı davranış değişiyor). (11) ALAN: planın listesine `server/lib/general-ledger.mjs` (YALNIZ KDV mahsup fişinin satırları — ayrı satır için) ve `server/routes/devir.mjs` (YALNIZ tek ölü anahtar) eklenir; çalışan P1'in dosyaları (faturalar, göç, arşiv faturaları, taksit planları, mutabakat motoru) ve kâhin dizini YASAK; göç YASAK.

- BM-253-P2-R (15:41 UTC; ANA OTURUM — P2 raporu okundu; BAŞ MİMAR KARARLARI kullanıcıya turun son iletisinde gösterilir, değiştirebilir): P2 BİTTİ (yedek dalı ucu 6ef66b7cc — git ls-remote; ANA YANIT 09:51 UTC 43fc40edc; son kod 2926fd89c + yeni test abc4d4d42; rapor docs/devir/2.5.3-DEVAM/p2-rapor.md). Ajanın beyanı (ana oturum yeniden koşusu SIRADA): yeni kod UTC 440/440, İst 104/104, yıl dönümü rastgele 150 tohum sapma 0; eski kodda yeni test 10/11 ve değişen KDV Özeti testleri 9 + 1 iptal kırmızı; mutant a–i öldü (i eksik testle kapandı). Kullanıcının göreceği değişiklikler raporun §3'ünde (önceki yılın mahsubundan sonraki azalış UYARIR → DURDURUR; X=80 devir durur; s200 ret ayı Aralık 2025, ayrı satır '191 İndirilecek KDV (Aralık 2025)'). KARARLAR: (1) AYRI SATIRIN SAKLANMASI — BAŞ MİMAR KARARI: B (göçsüz türetme) 2.5.3'te kalır, BİLİNEN SINIR (tutar ve denge doğru; Ana Defter maddesinde 191 tek satır, dönem etiketi yok); göçle sütun (A) 2.5.4 listesine — gerekçe ÖZ ELEŞTİRİ (4): para / defter sayısını düzeltmiyor, yeni göç sürüm ortasında yapısal risk. (2) S-P2-ESKI-B ve S-P2-OZET-1 C'de (ders 43; yanıta kadar P2b'de kodlanmaz; P2'nin uyguladığı OZET B okuması yanıta kadar kesin değil). (3) B 246 (i) (runRenew'de ileti kurucusu hata atarsa iş 'running' kalabilir) DOĞRULANMADI → B listesi (yeniden üretilirse tura). (4) SONRAKİ SÜRÜME: pos-bekleyen-kismi iletisinde üç ölü satır, rozet punto farkı (önceden de vardı). (5) KDV Özeti hesabı istek başına iki kez yürüyor → ana oturumun hız ölçümünde (ders 53) okunur. (6) CI listesine test/devir-p2-kdv-yil-siniri-253.test.mjs birleşimde. (7) KB2-2 P2b'de (BM-253-P2-OKU (3)).

- BM-253-P2-YK (16:31 UTC): P2 ANA OTURUM YENİDEN KOŞUSU BİTTİ (ağaç ana-yk/p2-yk = 6ef66b7cc; betik ve kanıt ana yedek dalında d3/p2/). YENİ KOD: UTC 4 dosya 36/36, İstanbul 12 dosya 108/108 (P2 raporu §18 düzeni). ESKİ KOD (t253-d3e + 12 test dosyası, iki TZ AYNI): 79/108 — 28 kırmızı + 1 iptal; 28 kırmızının nedenleri OKUNDU (ders 38): 27'si iddia farkı P2 kurallarının kendisi (KB2-1 = A 'Mahsuptan Sonra Değişti', reddin ay listesi = azalışın ayı, Aralık DIŞI mahsup önceki yılın artığını düşmez, 'durdurur []' ↔ beklenen kdv-mahsup-sonrasi-degisti, KDV Özeti satır adları), 1'i B 245 testinin yeni yardımcı modülü eski kodda yok (Cannot find module … vat-carry — beklenen); 1 iptal (kdv-ozeti-kayitsiz-atlama-252 içindeki yeni test, 'ebeveyni bitti') — nedeni beklenen neden DEĞİL, tek başına kırmızı SAYILMAZ (ajan raporundaki '9 + 1 iptal' ile aynı). MUTANTLAR (UTC): a, a2, b, c, d, e, f, g, h, i — 10/10 ÖLDÜ, hepsi iddia hatasıyla (çöküş yok; 1–10 kırmızı). SONUÇ: P2 yeniden koşuyla DOĞRULANDI; kâhin ↔ program karşılaştırması, hız ABBA ve dar kontrol P2b'de (KB-2c'den sonra), birleşimde CI listesine devir-p2-kdv-yil-siniri-253 (BM-253-P2-R).

## 2. P2 raporundan (commit 6ef66b7cc, docs/devir/2.5.3-DEVAM/p2-rapor.md; AYNEN) — ESKİ VERİ (b) ölçümü ve S-P2-ESKI-B seçenekleri

## ESKİ VERİ (b) — 2.5.2 ile ZATEN devredilmiş dosya (ölçüm; özel kod YAZILMADI)
Veri: v2.5.2'nin GERÇEK koduyla (git worktree, etiket v2.5.2 = bad65977a) programın API'sinden üretilen KABUL TABLOSU Y = 0 verisi (Ocak mahsubu devirden ÖNCE yapılmış, Aralık'ın 60 TL
azalışını taşımış — ödenecek 100), sonra 2.5.2'nin KENDİ devriyle (05.02.2027, K 31.12.2026) kurulan yeni yıl dosyası. Ölçüm betiği docs/kanit/2026-12-12/p2-eski-veri-b-betik-olc.mjs.txt;
dosyanın kopyası üç kodla açıldı: v2.5.2, t253-d3e (P2'den önce), P2.

| Okunan | v2.5.2 | t253-d3e | P2 (sonra) |
|---|---|---|---|
| KDV Mahsup Fişi listesi: Ocak 2027 | Ödenecek 100, İ −60, 'Mahsuptan Sonra Değişti' = EVET | aynı | aynı |
| Mizan (Ocak–Şubat 2027): 191 / 190 / 360 | 0 / 0 / −340 | aynı | aynı |
| KDV açılışları (yeni yıl) | 191 dönem 2026-12 −60; 360 −240 | aynı | aynı |
| Ocak Geri Al → ön izleme | Ödenecek 40 (60 TL'lik taşıma YOK) | aynı | aynı |
| Ocak yeniden mahsup (Y = 0) | Ödenecek 40; mizan 191 −60 / 190 0 / 360 −280; liste 'Değişti' kalkar | aynı | aynı |
| Y = 20 (20.01.2027 alış 100 + 20, Ocak yeniden) | Ödenecek 20; 191 −60 / 360 −260 | aynı | aynı |

SONUÇ: P2 bu dosyada HİÇBİR sayıyı ya da işareti değiştirmiyor (önce = sonra; üç kodun çıktısı bayt bayt aynı JSON). AMA ölçüm 2.5.2'nin KENDİSİNDE bir açık gösterdi: 2.5.2 ile
devredilmiş dosyada Ocak mahsubu (devirden önce yapılmış, Aralık azalışını taşımış) yeni yıl dosyasında 'Mahsuptan Sonra Değişti' görünüyor (devredilen yılın mahsupları yeni yıl
dosyasında yok; taşımanın kaynağı görünmüyor). Kullanıcı bu işarete uyup Ocak'ı Geri Al + yeniden mahsup ederse Ocak 40 olur ve 191'de dönem 2026-12 etiketli 60 TL HİÇBİR mahsupla
kapanmaz (360 −340 → −280). İşaretlenmeden bırakılırsa sayılar devirsiz eşle aynı (191 0, 360 −340).

KULLANICIYA SORULMALI (S-P2-ESKI-B; para / KDV kuralı — ders 43, 5 dk yetkisi UYGULANMAZ): 2.5.2 ile devredilmiş dosyada, devirden önce yapılmış ve devredilen yılın azalışını
taşımış Ocak mahsubu ne olsun?
- A (ÖNERİ): 2.5.2'nin kaydettiği taşıma geçerli sayılır — Ocak 'Mahsuptan Sonra Değişti' görünmez; Geri Al + yeniden mahsupta açılıştaki dönem etiketli 191 artığı yine Ocak'a
  taşınır (Ocak 100). Sayılar bugünkü hâliyle doğru (191 0, 360 −340 = devirsiz eş); yalnız 2.5.2 dosyalarını etkiler (2.5.3'ün devri bu durumda DURUR, açılışta dönem etiketli artık doğmaz).
  Kodda: KDV Mahsup Fişi listesi / ön izleme (routes/tax.mjs listOf, preview) ve ortak yürüyüş (lib/vat-carry.mjs) yeni yıl dosyasının devir açılışındaki 191 artığını (dönem ≤ K)
  yılın ilk mahsubunun taşıması sayar (P2b).
- B: işaret kalır; yeniden mahsupta açılış artığı yeni yılın ARALIK mahsubunda ayrı satırla düşülür (KB2-5 = A'nın yeni yıl dosyasındaki karşılığı) — Ocak 40, Aralık 2027 +60 ayrı satır.
  Kodda: ortak yürüyüş açılış artığını 'önceki yıl' havuzuna koyar (P2b).
- C: Uç durum böyle kalsın (BİLİNEN SINIR) — bugünkü hâl: işaret görünür, uyulursa 60 TL 191'de açık kalır (kullanıcı elle düzeltir).
Yaygın programlarda: okunmadı. Yanıta kadar (b)'ye özel kod YAZILMADI.

SÜREN KOŞU: YOK.

## 3. P2 raporundan — ayrı satırın saklanması (P2'nin uyguladığı yol; BM-253-P2-R (1) ile B kesinleşti: göçsüz türetme)

## 1. Mimari not — BAŞ MİMAR KARARI GEREKİYOR (ayrı satırın saklanması)
Aralık mahsubunun önceki yılın artığını AYRI satırla düşmesi (KB2-5 = A, S-O1K-1 = A) fişte ayrı tutar ister; `vat_offsets` tablosunda bu tutarın sütunu yok ve göç bu pakette yasak. Uygulanan
(göçsüz): ayrı pay fişin bugünkü artı farkından ESKİDEN BAŞLAYARAK çıkarılır (önce önceki yılın artığı, sonra yılın kendi azalışları). Devrin geçtiği her durumda kesin; aynı Aralık fişi hem
önceki yılın hem kendi yılının azalışını düşmüşken ikisinden biri SONRADAN değişirse hangi ayın artığı olduğu eskiden başlayarak okunur (ret yine çıkar, adımlar aynı; yalnız iletideki ay adı
farklı olabilir). KDV Mahsup Fişi penceresi (ön izleme + liste) ve devrin yeni yıl açılışı (dönem etiketi) ayrı satırı gösterir; Ana Defter'in maddesi (routes/ledger.mjs — P2'nin alanı
dışında) tek 191 satırı kalır (tutar ve denge aynı).
- A (öneri): sonraki pakette göçle `vat_offsets`'e önceki yıl payı sütunu (yazımda saklanır; defter maddesi iki satır).
- B: göçsüz türetme kalır (BİLİNEN SINIR).

## 4. P2 raporundan — KB2-2 dalı (P2'de kodlanmadı; kullanıcı KB2-2 = A ve S-K2DUS-1 = A dedi → tablonun 'B' satırının yolu)

## 12. KB2-2 YANITI BEKLİYOR (iki yıldan eski artık — P2'de KODLANMADI)
| Dal | Bugünkü davranış (örnek) | Her okumada ne değişir | Kodda nereye (P2b) |
|---|---|---|---|
| A — bugünkü gibi (tek satır, sonraki mahsup) | Mart 2024 alışı (KDV 30) bütün 2024–2026 mahsuplarından sonra iptal; K = 2026: devir DURUR, satır Aralık 2026 "bu aya ya da önceki aylara … 30,00 TL", adım Aralık 2026 Geri Al + yeniden → Aralık 2026 İ'si 30 eksik, TEK satır (dönem etiketi yok) | — | — |
| B — Aralık K'de ayrı satır (KB2-5 gibi, dönem = azalışın ayı) | aynı veri | Aralık 2026 fişinde "191 İndirilecek KDV (Mart 2024) 30" ayrı satır; ret ayı Mart 2024; iletide "ya da önceki aylara" kalkar | vat-carry.mjs isPrev (origin ≤ yıl − 1), preflight.mjs left.old dalı (ikiYilOnce → oncekiYil), tax.mjs linesView etiketi |
| C — Uç durum böyle kalsın (BİLİNEN SINIR) | = A | — | — |

## 5. P2 raporundan — komşu listesi

## 10. KOMŞU LİSTESİ (ders 10 / 58 / 60 — ana oturum koşar)
Komut: `git grep -lE "vat-offset|vatOffset|vat_offsets|vat-carry|kdvMahsupSonrasi|yenileAdimi|vatOffsetLines|kdv-mahsup-sonrasi|mahsup-ayirimi|POS_KISMI|kdvMahsupsuzAylar|vatOffsetPrev|kdv-ozeti|Mahsuptan Sonra Değişti" -- server client test tools | grep -v "^test/bagimsiz/"`
→ 147 dosya (sunucu / istemci 25, test 122, e2e 22). Ajanın koştuğu: /root/destek-ortam/p2/alan-listesi.txt'teki 33 KDV / devir dosyası + kaynak tarayıcılar (ci-kapi-listesi, kanit-araci,
kanit-araci-253, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni). ANA OTURUMA KALAN (ders 60 — para çekirdeği): bütün mutabakat ve güvenilirlik testleri
(test/mutabakat/motor.mjs, test/guvenilirlik/m30-*), tam npm test, e2e: senaryo-kdv-donemi-250, senaryo-kdv-mahsup-sonrasi-251, senaryo-kdv-kayitsiz-atlama-252, senaryo-kdv-zincir-251,
senaryo-kdv-devreden-251, senaryo-ktb-sirayla-mahsup-252, senaryo-c7b-kabul-250, senaryo-son-mm1, senaryo-ui251-gorunum, senaryo-d5-devir-252, senaryo-d5-v251-devir-252, senaryo-d5t2-*,
senaryo-d5t3-*, senaryo-ktaiade-iade-devir-252, senaryo-defter-243, senaryo-banka-210, senaryo-bkt1-bildirim-252, senaryo-mobil-247; kâhin adımları (npm run test:kahin-cari, test:kahin-defter).
E2E taraması (grep): KDV e2e'lerinin hiçbiri yıl sınırında mahsuptan sonra azalış kurmuyor (senaryo-kdv-donemi-250 ve senaryo-son-mm1 yıl dönümünde ama azalışsız) — beklenti değişikliği
BEKLENMİYOR, koşulmadı (DENENMEYEN).

## 6. Kâhinin sürücüye notları — KB-2b (commit 094811db1) ve KB-2c (commit 7487e0a26) raporlarının 'SÜRÜCÜ İÇİN' bölümleri (AYNEN; MODEL KODU DEĞİL)

## 3. SÜRÜCÜ İÇİN
README "SÜRÜCÜ İÇİN (bakım 21)" 1–5: kalemsiz iade bölmesi sürücüde ayrıca (örnekler TL: 999,99/%20 → 833,33 + 166,66; 100,01/%10 → 90,92 + 9,09; 1,00/%1 → 0,99 + 0,01); kb2-5 ileti metni; kart tahsilatı = `taksit_karti` alanı; `MAHSUP_ACIK_ASIMI` + yazılış sırası; yeni SUS alanları (s1), (s2), KD3-AF, S213.

## 3. SÜRÜCÜ İÇİN
- Yeni dil adımı / alanı YOK.
- `kdv_mahsup` (ay = Y-12): fiş Y−2 ve öncesinin düşülmemiş azalışını da ayrı satırla (191 borç, kendi dönem etiketi) içerebilir. Ekranda: KDV Mahsup Fişi (Aralık).
- `acik_faturalar` (devirli dosya): devirsiz eşiyle aynı satırlar / kalanlar. Ekranda: Açık Faturalar.
- `mahsup {yedekten: true}`: açık sınırına girmez, RET yok; satış faturası 0, fazla carinin avans açık kalemi (Açık Kalemler / ekstre).

## 7. Kâhin ↔ program farkları — ana oturumun muhasebe sürücüsü özeti (docs/devir/2.5.3-DEVAM/p2b-surucu.md, AYNEN; başlık düzeyleri iki alta indirildi; P2b'nin kabul hedefi)

### P2b — kâhin ↔ program farkları (ANA OTURUMUN ÖZETİ, 13.12.2026)

Kaynak: ana oturumun muhasebe sürücüsü koşusu, sınama ağacı t253-p2b-taban (= çalışma dalı + P2 + muhasebe / devir kâhini bakımı 22). Sürücü her senaryoyu UTC ve
Europe/Istanbul'da koşar; aşağıdaki farklar iki saat diliminde AYNI. "Kâhin" = programın kodunu görmeden yalnız kullanıcı kararlarından yazılmış bağımsız muhasebe /
devir modeli (CLAUDE.md ders 5). Kâhinin ve sürücünün dosyalarını (`test/bagimsiz/**`) OKUMA — gereken her şey bu dosyada. Kâhin ↔ program karşılaştırmasını ana
oturum koşar; §1–§3'teki satırlar P2b birleşince AYNI olmalı (P2b'nin kabul hedefi), §4 bilgi içindir, §5 gerileme bekçisidir.

Gösterim: tutarlar TL; "191 @ 2024-12" = 191 hesabının o KDV dönemi etiketli bakiyesi. d1 = devir denemesi (K = kesim, "devir günü" = devrin yapıldığı gün).
P2'nin kapattığı farklar (s198a1, s199b1, s199b2, s200, s202e4) bu tabanda 0 fark.

#### 1. s206 — iki yıl önceki (K−2) mahsuplu ayda mahsuptan sonra İndirilecek KDV azalışı (KB2-2 = A, S-K2DUS-1 = A)
Olaylar: 2024: 01.12 alış A0 (gider) 100 (KDV 0); 10.12 satış F0 100 + KDV 20; 11.12 alış A00 (gider) 50 + KDV 10; Aralık 2024 KDV mahsubu.
2026: 10.11 satış F1 1.000 + 200; 12.11 alış A1 (gider) 200 + 40; Kasım 2026 mahsubu; 05.12 satış F2 500 + 100; 06.12 alış A2 (gider) 300 + 60; Aralık 2026
mahsubu. SONRA A00 iptal (Aralık 2024 İndirilecek KDV 10 → 0; 191 @ 2024-12 −10). d1: K 31.12.2026, devir günü 05.02.2027. 2025'te kayıt yok.
- Kâhin: d1 RET, neden "KDV mahsubundan sonra değişen ay", aylar ["2024-12"] (AZALIŞIN AYI).
- Program (p2b-taban): d1 RET (409, aynı neden kodu) ama aylar ["2026-12"]; ileti AYNEN (başı): "Mahsuptan Sonra Değişen KDV Ayı Var: Aralık 2026 KDV mahsubundan
  sonra bu aya ya da önceki aylara İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi): İndirilecek KDV 60,00 TL
  iken 50,00 TL " — azalışın ayı (Aralık 2024) ve tutarı (10,00) adıyla yok.
- Son mizan (120, 191, 320, 360, 600, 770, cariler) AYNI (devir durduğu için).
- Kâhinin kuralı (bakım 22, S-K2DUS-1 = A; KB-2c raporu "SÜRÜCÜ İÇİN", girdi §6): K'nin Aralık mahsubu (ay = K-12) K−2 ve öncesinin düşülmemiş azalışını da AYRI
  satırla düşer (191 borç, kendi dönem etiketi); kilitli ara yıla dokunulmaz. Kâhinin s206'sı adımları koşmuyor — adımların sayıları için girdi / görev metnindeki
  KABUL TABLOSU (ana oturumun elle hesabı).

#### 2. s207 — kalemsiz iadede bölme yuvarlaması (KB2-4 = A)
Olaylar: 10.11.2026 satış F1 1.000 + KDV 200; Kasım 2026 mahsubu; 01.12 satış F2 1.000 + 200; 05.12 satış iadesi I1 (asıl fatura F1; kalemsiz; kâhinde KDV dahil
999,99 → matrah 833,33 + KDV 166,66); mizan 01.12–05.12; Aralık 2026 mahsubu; d1: K 31.12.2026, devir günü 05.01.2027.
- Kâhin: iade 999,99 = 833,33 + 166,66 (matrah önce: 999,99 / 1,20 = 833,325 → 833,33; KDV = 999,99 − 833,33). Cari C1 1.400,01; 120 1.400,01; 360 −233,34; devirde
  açık kalem F1 200,01 (F2 1.200,00).
- Program: iade adımında 120 ve cari 0,01 fazla düşer, 191 0,01 fazla (iade toplamı 1.000,00 / KDV 166,67); Aralık mahsubunda 191 / 360 0,01 kayar; cari C1 1.400,00;
  360 −233,33; devirde açık kalem F1 200,00, ekstre satırları ve arşiv / yeni yıl açılışı aynı 0,01 ile.
- ANA OTURUM NOTU: sürücü programda kalemsiz iadeyi asıl faturanın satırından MİKTAR seçerek kuruyor (programda iade belgesi asıl faturadan kalem + miktar seçilerek
  yapılır; kâhinin kalemsiz iadesi KDV dahil tutardır). Programda KDV DAHİL TUTARIN bölündüğü bir iade / belge yolu VARSA KB2-4 = A orada uygulanır; YOKSA fark sürücünün
  eşlemesinden doğar (programın kuralı değil) — önce koddan bak, raporda hangi yol olduğunu yaz (kod yoksa DOĞRULANMADI + sürücü bakımı önerisi; uydurma kod YAZMA).
- Kararın örnekleri (KB-2b raporu "SÜRÜCÜ İÇİN", girdi §6 AYNEN): 999,99 / %20 → 833,33 + 166,66; 100,01 / %10 → 90,92 + 9,09; 1,00 / %1 → 0,99 + 0,01.

#### 3. s160 — Kapatılacak Fatura bağı ve GÜNCEL kilit (KB2-6 = B, S-K32-TEYIT = A)
Olaylar: 01.03.2026 satış TF 350,40; 05.03 Borç Yaz TB 1.245,40 (vade 19.02.2027); 10.03 satış iadesi TI (asıl TF) 175,20; 15.03 bağsız havale tahsilatı 175,20;
22.03 satış TF2 408,00; 31.03 dönem kilidi; 15.05 havale tahsilatı 128,00 (Kapatılacak Fatura = TF); 31.12 dönem kilidi; SONRA kilit 30.06'ya geri alınır (güncel
kilit 30.06 — bağın günü 15.05'i KAPSAR); raporlar 15.01.2027: Açık Faturalar ve Gecikmiş (C1).
- Kâhin: Açık Faturalar TF2 açığı 408,00; Gecikmiş C1 408,00 (S-K32-TEYIT = A: "güncel kilit bağın gününü kapsar; s160 408,00").
- Program: TF2 280,00; Gecikmiş 280,00 (S-K32-TEYIT'in B şıkkındaki eski sayı — bağı 31.03 kilidiyle ölçen hâl).
- Öbür bütün satırlar (102, 120, 600, 602, 610, cari) AYNI.

#### 4. Bu tabanda süren, P2b'nin DOKUNMAYACAĞI farklar (bilgi — ana oturumda)
- POS iadesi adım farkları (s191b, s192b, s193a–d, s194b; son durum AYNI) ve s195a / s195b (aynı POS'a aynı güne iki valör): kökleri 2.5.2'de yazılı, sürücü /
  sınıflama bakımı; program değişmez.
- s159 Açık Faturalar alış MHA (kâhin şüphesi sınıfı, 2.5.2'den); s174a, s14, s103 (program sınırı, sınıflı); s141 (ret nedeni kümesi, sınıflı); s169, s181a, s181b
  (ölçülemedi, sınıflı) — d3e'den beri aynı.

#### 5. Gerileme bekçisi (ana oturum koşar)
P2'nin kapattığı s198a1 / s199b1 / s199b2 / s200 / s202e4 ve P2 sürücü özetinin §3 komşuları AYNI kalır; KDV Mahsup Fişi listesi ile devir ön denetimi tek hesap;
YIL İÇİ S4 taşıması değişmez; K−1 kuralları (KB2-1 / KB2-5 / S-O1K-1) değişmez.
