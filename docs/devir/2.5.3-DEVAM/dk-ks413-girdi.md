# DAR KONTROL dk-ks413 — KARAR METİNLERİ (AYNEN; ana oturum belgelerden çekti, 22.12.2026)

Fark: t253-ks413-taban (544a68ffb) → t253-ks413-aday (f45a9515d). Karar metinleri aşağıda AYNEN; içlerindeki örnekler ölçüttür. Seçilmeyen şıkkın cümlesi kural DEĞİLDİR.

## A. Bu farkın kararı
- S-KS413-1 (YANITLANDI 03:46 UTC 22.12.2026 = A, kullanıcı AYNEN: "Önerini uygula, kuralı geri al"; D BM-253-SORU-KS413 — önceki durum: SORULDU, SORULACAK 03:05 UTC 22.12.2026 → turun son iletisinde; ders 43 — kullanıcının KS41-3 = A kararını değiştirir; ders 46 FRENİ — P1 ailesi son turunu doldurdu ('P1f de tutmazsa yeniden sorulur'); 5 dk yetkisi YOK, yanıt BEKLENİR; D BM-253-UD5899-R): iade sonrası ödenmiş taksit kartta kalsın mı? A (ÖNERİ): kural geri alınır, iade kartı 2.5.2'deki gibi küçültür (örnekte kart Toplam 0 / Ödenen 0; ödenen 300 cari hesapta durur) — iki hata birlikte kalkar, değişiklik hazır ve küçük; kâhin bakımı + test beklentileri + dar kontrol + tam test + CI + Uzun Doğrulama yeniden (~8–9 saat). B: kural kalır, iki hata ayrı ayrı düzeltilir — para çekirdeğine yeni kod (kart, ödemesi kalkınca yeniden küçülür; kilitli dönem etkisi), yeni gerileme riski, 1–2 gün. C: böyle yayınlansın (BİLİNEN SINIR) — önerilmez: müşteri borcunu taksitlendirirken takılır, karşılıksız çekte Gecikmiş eksik görünür.

- BM-253-SORU-KS413 (KULLANICI KARARI 03:46 UTC 22.12.2026; AYNEN: "Önerini uygula, kuralı geri al" — S-KS413-1'in yanıtı; önce sorduğu iki soru: "Geri aldığında başka sorunlar çıkar mı", "Bu kuralı neden koymuştuk?"): S-KS413-1 = A — KS41-3 = A (12.12.2026 07:57 UTC) GERİ ALINDI, yerine KS41-3 = B: kilit yokken yazılan iade taksitli faturanın kendi kartını 2.5.2 / 2.5.1'deki gibi küçültür (F 900, bağsız 300, D 1.000, tam iade → kart Toplam 0 / Ödenen 0 / Kalan 0; bakiye 700, gecikmiş 700). KS41-1, KS41-2, KS41-4, KS41-5, KS42-1…4, KS43, KS44 DEĞİŞMEZ. İŞ SIRASI: kod t253-ks413-aday (ana oturum; bulgu düzeltmeleri ana oturumda) → kâhin bakımı KB-1g (kodu görmeyen yeni ajan) → dar kontrol (yeni ajan) → birleşik aday → tam kapı + CI + Uzun Doğrulama + Windows × 2 → paket. İLERİYE NOT (kullanıcıya önerildi, karar YOK): kartta 'İadeden önce ödenen: 300 TL' notu — 2.5.4 plan taslağı B.3'te öneri (03:57 UTC'de eklendi).

## B. Geri alınan karar — KS41-3'ün 12.12.2026'daki soru metni (o gün A seçilmişti; bugün A GERİ ALINDI, yürürlükteki şık B)
**KS41-3 (1.6'nın soru taslağı) — Kilit yokken yazılan iadenin küçültmesi taksit kartının açık kalanını aşarsa, ödenmiş taksit kartta kalır mı?** (yalnız gösterim — para sayıları iki okumada aynı)
En küçük örnek (k40-02 AB2): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), 10.12 bağsız tahsilat 300 TL (1. taksit kapanır), eski borç D 1.000 TL (11.12), kilit yok, 10.01.2027 F'nin tamamı iade (900).
- A (ÖNERİ — kâhinin bugünkü okuması): ödenmiş 1. taksit kartta kalır — kart Toplam 300, Ödenen 300, Kalan 0; iadenin açık taksitleri aşan 300'ü carinin avansı → D'yi kapatır.
- B (program / 2.5.1): kart iade kadar kesilir — Toplam 0, Ödenen 0, Kalan 0; 1. taksite yatan 300 bağsız sayılır → D'yi kapatır.
- C (uç durum): böyle kalsın — kâhin bu sütunda susar (BİLİNEN SINIR).
Her okumada AYNI: cari bakiye 700 (1.000 + 900 − 300 − 900), 15.01 gecikmiş 700 (D), F açık 0, D açık 700, kart Kalan 0. 'Taksitte' sütunu iki okumada da kâhinde SUS (Y23-6 (ii), ayrı BAŞ MİMAR maddesi). AYIRAN: kartın Toplam / Ödenen sütunları.

## C. DEĞİŞMEYEN komşu kararlar
### C.1 KS41-1 = B
**KS41-1 — Kilit VARKEN yazılmış taksitli fatura iadesinin, faturanın kilit tarihindeki açığını aşan kısmı nerede görünür?** (para gösterimi — ders 43)
En küçük örnek (k40-05 LB3): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), eski borç D 200 TL (11.12), 10.12 bağsız tahsilat 300 TL (F'nin 1. taksitini kapatır), Dönem Kilidi 31.12, 10.01.2027 F'nin TAMAMI iade (900 TL). İade önce F'nin kilit günündeki açığını (600) kapatır, artan 300 önce D'yi (200) kapatır, 100 kalır.
- A: kalan 100 iade belgesinde AÇIK görünür (biz borçluyuz; mevcut C13.4 (10) "faturanın açığını aşan iade" kuralı — taksitsiz faturada böyle).
- B (ÖNERİ): kalan 100 carinin AVANSI (iade belgesi açık 0) — kilitsiz hâlin kararıyla (S-D82-1 = A) aynı; kilit kalkınca da gösterim değişmez.
- C (uç durum): böyle kalsın — kâhin susar, BİLİNEN SINIR olarak yazılır.
Her okumada AYNI: cari bakiye −100, gecikmiş 0, F açık 0, D açık 0, kart Toplam 900 / Kalan 0. AYIRAN: iade belgesinin açık sütunu (A 100 / B 0) ve Açık Kalemlerde 100'ün durduğu belge.
YANIT: B (öneri).

### C.2 KS41-2 = B
**KS41-2 — Faturanın tamamını içine alan Mevcut Borç kartı, kilit varken yazılan iade ve karttan Taksit Tahsilatı sınırı** (para / kapama — ders 43; BAŞ MİMAR'ın 1.5 değerlendirmesi kullanıcının S-KLDK-2 = A örneğiyle çelişiyor, kâhin değiştirilmedi)
En küçük örnek (k40-16 M): satış F 900 TL (01.12.2026), F'nin tamamını içine alan Mevcut Borç kartı 900 TL (02.12; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12, 10.01.2027 F'nin 1 adedi iade (300 TL), kilit sürerken 20.01 karttan Taksit Tahsilatı 700 TL.
- A (kâhin bugün; S-KLDK-2 = A'nın kendi cümlesi + "kartın kendi kalanı = kart tutarı − karttan alınan para" sınırı): kart küçülmez (Toplam 900, iade kartın 300'ünü kapatır, Kalan 600); 700 KABUL (sınır 900); bakiye −100, 15.03 gecikmiş 0, Kasa +700.
- B (ÖNERİ): kart küçülmez (Toplam 900, Kalan 600 — S-KLDK-2 = A'nın örneği "kart ödenen 0 / kalan 600" AYNEN) ama tahsilat sınırı görünen Kalan'dır (600; K8 "kilitli hâlde tahsilat sınırı 2.5.1'deki gibi" bu karta da) → 700 "Kalanı Aşan Tutar", yanıtsız RET; bakiye 600, 15.03 gecikmiş 300 (2. taksit), Kasa 0. Programla para sonuçları AYNI, yalnız kart Toplam'ı 900 (program 600).
- C (BAŞ MİMAR / program / 2.5.1): kart 2.5.1'deki gibi küçülür (Toplam 600, Kalan 600); 700 RET; bakiye 600, gecikmiş 300, Kasa 0. S-KLDK-2 = A'nın örneğiyle (kart küçülmez) çelişir.
- D (uç durum): böyle kalsın (BİLİNEN SINIR).
YANIT: B (öneri).

### C.3 KS42-1 = A
1. **KS42-1 — Kapsayan Mevcut Borç kartında, kart seçilmeden alınan paranın karta düşen payı varken Taksit Tahsilatı sınırı.**
   Örnek (k42-03 M4): satış F 900 (3 × 300), Mevcut Borç kartı 900, Dönem Kilidi 31.12; 05.01 kart seçilmeden 100 tahsilat (kartın 1.
   taksitine düşer); 10.01 F'ye 300 iade (kilit varken; kart küçülmez). Kartın görünen Kalan'ı 900 − 100 − 300 = **500**; "2.5.1'deki gibi"
   sınır (kart dışı pay sınırı küçültmez) 900 − 300 = **600**. 20.01 karttan 550 Taksit Tahsilatı:
   - A) Görünen Kalan sınırdır (500) → 550 'Kalanı Aşan Tutar', RET; bakiye 500.
   - B) Kart dışı pay sınırı küçültmez (600) → 550 KABUL; bakiye −50 (50 avans).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — kâhin susar.
   ÖNERİ: A (kullanıcının KS41-2'de seçtiği "görünen Kalan" cümlesi; ekranda görünen sayıyla tutarlı). Yaygın programlarda nasıl: okunmadı.
YANIT: A (öneri).

### C.4 KS42-4 = A
Kullanıcıya sorulan şıklar (ana oturumun sorusu; örnek senin k41-08 senaryon): A — böyle kalsın: kilit VARKEN yazılmış iade, kilit sonradan KALKINCA kartı iade KAYDINA göre küçültür (Y41-1 (d);
örnekte Toplam 0, kart seçilmeden alınmış 300 avans); B — kilitsiz iadedeki gibi (KS41-3 = A): ödenmiş 300'lük taksit kartta kalır (Toplam 300, Ödenen 300). Avans 300 ve bakiye −300 iki
yolda da aynı.
YANIT: A.
(k41-08'in kurgusu: C.1'in örneği — F 900, D 200, bağsız 300, kilit 31.12, tam iade — sonra kilit kaldırılır.)

### C.5 Karar (4) 2B-S3 = A
(4) 2B-S3 = A: kart küçülmesi (iade borçtan düşülünce, kartın faturası iptal / silinince) vadesi en önce gelen açık taksitten başlar; küçülme kartın açık kalanını aşarsa fazlası carinin avansı;
(Aynı kararın devamı: "parası geri verilen iadede kart değişmez".)

### C.6 S-KS35-2 = A ve S-KLDK-2 = A
- S-KS35-2 (SORULACAK 03.12.2026 14:10 UTC; SORULDU 03.12.2026 ~14:12 UTC turunun son iletisinde (seçenekler + öneri + örnek sayılar; beşi tek iletide); YANITLANDI 03.12.2026 14:12 UTC = A (öneri) — kullanıcı AYNEN: "ÖNERİLERİNİ UYGULA" (D KULLANICI KARARI S-KS35); KÂHİN TOPLU BAKIMI KC-35 raporu (docs/devir/2.5.2-DEVAM/kc35-rapor.md, uç t252-kc35-uc = bea847516) "KULLANICIYA SORULMALI"; PARA / KAPAMA kuralı → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar iki kâhin bu sınıfta SUSAR ya da bugünkü okumayı tutar; yaygın programların belgesi okunmadı → dayanak yazılmıyor; TOPLU KÂHİN BAKIMI kuralıyla beşi TEK iletide; UÇ DEĞİL): kilitten sonra yazılan iade, kilitli dönemdeki TAKSİTLİ faturanın KENDİ kartını küçültecekse. ÖRNEK: Fatura 01.12 900, kendi kartı 3 × 300 (vade 01.02 / 01.03 / 01.04.2027); 10.12 tahsilat 300; kilit 31.12; 10.01 faturaya bağlı iade 300. A (ÖNERİ): kural aynen, kart küçülmez — kart 900, taksit 1 ve 2 ödenmiş, taksit 3 300 açık (vade 01.04); bakiye 300. B: taksitli faturanın kendi kartı istisna — kart 600, açık taksit 300 (vade 01.03); bakiye 300. Fark yalnız kartın toplamı ve açık taksitin vadesi (gecikmiş / takvim).

- S-KLDK-2 (SORULACAK 03.12.2026 02:47 UTC; SORULDU 02:49 UTC turunun son iletisinde; YANITLANDI 03.12.2026 03:57 UTC = A (öneri) — D BM-SORU-1 — kilit birleşiminin dar kontrolü BULGU 2: ORTA, ÖNCEDEN VAR (2.5.1 kodunda aynı sayılar, iki saat diliminde aynı); KAPAMA kuralı → ders 43, 5 dk yetkisi YOK; KODLANMADI — yanıta kadar bugünkü davranış; uç durum; D BM-KLDK-0): Dönem Kilidi'nden SONRA, kilitli dönemdeki bir faturaya BAĞLI İADE faturası kesilirse iade nereye sayılsın? Örnek: SKF faturası 01.12.2026 900 TL; 02.12 Mevcut Borç taksit kartı 600 TL (3 taksit, ilk vade 01.02.2027); 10.12 bağsız tahsilat 300 TL; kilit 31.12.2026; 05.01.2027 SKF2 faturası 300 TL; 10.01.2027 SKF'ye bağlı 300 TL iade. BUGÜN: iade SKF'yi kapatıyor, kilitli dönemde SKF'yi kapatmış olan 10.12 tahsilatı karta kayıyor (kart ödenen 300 / kalan 300); SKF2 300 açık ve GECİKMİŞ 300 — kilit anındaki kapanış kayıyor (S-T4-1 = A bunu kilitten sonra bağlanan tahsilat / mahsup için yasakladı; iade için kural yok). A (ÖNERİ): iade de kilitten sonra bağlanan tahsilat gibi davransın (S-T4-1 = A ile aynı çizgi): kilit anındaki kapanış yerinde kalır, iadenin 300'ü bağsız gibi en eski borca gider → SKF2 kapanır, gecikmiş 0, kart ödenen 0 / kalan 600 (vadesi gelmemiş). B: iade kartı keser (kilitten ÖNCE kesilen iadedeki gibi): kart 300'e iner, SKF2 300 açık ve gecikmiş kalır. C: Uç durum böyle kalsın (BİLİNEN SINIR). Üçünde de cari bakiye 600. Yaygın programlardaki karşılığı doğrulanmadı.

### C.7 S-P1-FREN = A (WhatsApp / Ödeme Hatırlatma)
- BM-253-SORU-P1FREN (KULLANICI KARARI 08:58 UTC 21.12.2026; AYNEN: "önerini uygula ANCAK düzeltmeleri ana oturumda sen yap, ajana verme" — S-P1-FREN'in yanıtı): S-P1-FREN = A — P1 ailesinin TEK ve SON turu P1f: madde 2 geri (BM-253-P1E-A, hazır) + B1 (WhatsApp / Ödeme Hatırlatma'nın eski anlam gecikmişi kartın görünen dağılımını kullanır; ekranlar AYNEN) + B2 + B4 (Kartı Kapat'la kapanmış kartta var olan tahsilat büyütülemez). S-DKP1-B2 = A — 1.000: iadenin yazıldığı anda kestiği taksiti bağsız para belirlemez (kayıtlı önceki iadeler → kartın tahsilatları → bu iade; 2.5.2 ve göçle gelen dosya ile aynı). S-P1E-KAHIN-2 = B — Uç durum böyle kalsın: kilit geri alınıp yeniden İLERİ alınınca eşiğin kalkması BİLİNEN SINIR (iş listesi B; k46-01'in kâhin kayıtları BILINEN.json'a, yapım listesinden çıkar), 2.5.4'te.
DİKKAT: yukarıdaki satırda yazan S-DKP1-B2 = A aynı gün 10:35 UTC'de B'YE DÖNDÜ; yürürlükteki hâli C.8'dir.

### C.8 S-DKP1-B2 = B (kilit varken yazılan iadenin kestiği taksit KAYDI bağsız parayı da sayar)
- BM-253-SORU-P1F-DUZELT (KULLANICI KARARI ~10:35 UTC 21.12.2026, AYNEN: "bulguyu düzelt eğer gerçekten hataysa" — ana oturumun 'kâhin k40-23 dk-p1'in S3'üyle birebir aynı ve 1.300 bekliyor (önceki kararınız S-DKUD4586E-1)' iletisinden sonra): HATA GERÇEK (59 kâhin denetimi; 2.5.2 S7; KS41-3 = A, Y40-2, S-DKUD4586E-1, F-5 = A ile çelişki). DÜZELTME (P1f içinde, ana oturumda; BAŞ MİMAR YORUMU kullanıcıya gösterilir — ders 40 / 43): (1) B2 GERİ ALINIR → canlı kesim kaydı bağsız parayı sayar (1. adım = kâhin 577/577); S-DKP1-B2 A'dan B'ye döner (B: '1.300 — bağsız para da sayılır, göç buna göre düzeltilir'), çünkü A'nın öncülü yanlış çıktı ve kullanıcı 'düzelt' dedi; S3'te canlı 1.300 (S-DKUD4586E-1, F-5 = A). (2) GÖÇ 68: karta dışarıdan para (bağsız tahsilat, mahsup, başka kartın / bağın fazlası) değmişse işlem geçmişi o paranın iadenin yazıldığı gün hangi taksiti kapattığını okuyamaz → F-5 = A'nın KENDİ B yolu ('kayıt geçmişinden okunamayan dosyada B'ye düşülür ve kullanıcıya söylenir'; B = güncelleme anındaki dağıtım donar) + Mutabakat Günlüğü'ne açık Türkçe cümle; yalnız kartın kendi tahsilatı ve faturanın iadeleri varsa olay sırası (1.300) AYNEN. Sonuç beklentisi: S7 göç = canlı = 2.5.2 = kâhin (300 / 1.000); S3 canlı 1.300, göç 1.000 (B yolu, kullanıcıya cümle). Yeni para kuralı YOK (F-5 = A'nın uygulaması); itiraz olursa birleşimden önce geri dönülür.
