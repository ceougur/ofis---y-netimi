# P1c — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/p1c-uret.py)

## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; docs/devir/2.5.3-IS-LISTESI.md AYNEN — senin dayanağın)

- KS41-1…5 (SORULACAK 06:51 UTC → SORULDU 07:54 UTC turun son iletisinde; ders 43 — para / kapama kuralı: YANITA KADAR ne kâhinde ne kodda kesinleşir, 5 dk yetkisi YOK; KB-1'in tek listesi, tam metin docs/devir/2.5.3-DEVAM/kb1-rapor.md 'KULLANICIYA SORULMALI' AYNEN; kâhin bu alanlarda SUSAR; 'yaygın programlarda nasıl' belgesi okunmadı): KS41-1 kilit varken yazılmış taksitli fatura iadesinin faturanın kilit günündeki açığını aşan kısmı (örnek: F 900, D 200, 300 tahsil, kilit 31.12, 10.01 tam iade → 100 artar): A iade belgesinde açık / B (ÖNERİ) carinin avansı / C uç — bakiye her okumada −100. KS41-2 faturanın tamamını içine alan Mevcut Borç kartı + kilit varken iade 300 + karttan Taksit Tahsilatı 700: A (kâhin bugün) kart 900 / Kalan 600, 700 kabul (bakiye −100) / B (ÖNERİ) kart 900 / Kalan 600, sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi (bakiye 600, 15.03 gecikmiş 300) / C (program, 2.5.1) kart 600'e küçülür, 700 ret / D uç. KS41-3 kilit yokken iadenin küçültmesi kartın açığını aşarsa (F 900, 300 tahsil, D 1.000, tam iade): A (ÖNERİ) ödenmiş taksit kartta kalır (Toplam 300 / Ödenen 300 / Kalan 0) / B (program) kart 0 / C uç — para sayıları her okumada aynı (bakiye 700). KS41-4 (uç) faturanın kendi kartına kalanı aşan tahsilatta 'Fazlasını Avans Yaz': A (ÖNERİ) S118 B kuralı aynen (kalan kadarı kartı kapatır, artanı avans) / B kart eksiye düşer / C uç. KS41-5 (uç) Kartı Kapat / Düzenle görmüş karta Taksit Tahsilatı: A (ÖNERİ) kapalı karta girilemez, düzenlenmiş kartta sınır düzenlenmiş tutar / B ilk tutar / C uç. BAŞ MİMAR YORUMU (KS41-2): KB-1 girdisindeki 1.5 değerlendirmem (C — kart küçülür) kullanıcının S-KLDK-2 = A örneğiyle ('kart ödenen 0 / kalan 600') çelişiyordu; KB-1 bunu yakaladı, kâhini değiştirmedi. B hem S-KLDK-2 = A'nın örneğiyle hem S-UD4932-2 = A'nın K8 cümlesiyle (kilitli hâlde sınır = kartın kendi kalanı) uyumlu → öneri B. ETKİ: P1 bu beş dalı kodlamaz (2.5.2 davranışı kalır); yanıt gelince tek kâhin bakımı + P1b (TOPLU KÂHİN BAKIMI). → YANITLANDI 07:57 UTC (kullanıcı AYNEN: "hepsinde önerin" — her soruda ÖNERİ; D BM-253-SORU-1).

- BM-253-SORU-1 (KULLANICI KARARI 12.12.2026 07:57 UTC; AYNEN: "hepsinde önerin" — 07:54 UTC turun son iletisinde sorulan 18 kural sorusu ÖNERİYLE yanıtlandı; ders 43 soruları, yanıt beklendi): S-MMI-1 = A (iptal tarihinde ters kayıt; ZAMAN 2.5.4), S-MMI-2 = A ('Neden' seçimi, İndirim → 611 + yardım metni), S-MMI-3 = A (Tek Düzen adı), S-MMI-4 = A (Finansman → 780, tanınmayan → 770.90), S-MMI-5 = A (Değersiz Alacak KDV payı kutusu varsayılan işaretsiz), S-MMI-7 = A (uyarı + onay); S-MMI-H1 = A (eski 653 kayıtları DEĞİŞMEZ; sürüm notunda tek cümle + öneri eki: 'Banka → Diğer Gider ile girilmiş eski giderler Komisyon Giderleri (653) hesabında görünebilir; İşlemi Düzelt ile düzeltilmiş eski kayıtların hesabını da mali müşavirinizle kontrol edin'); KS41-1 = B (kilit varken yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını aşan kısmı carinin AVANSI), KS41-2 = B (kart 900 / Kalan 600; sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi; bakiye 600, 15.03 gecikmiş 300), KS41-3 = A (kilit yokken küçültme kartın açığını aşarsa ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0), KS41-4 = A (S118 B kuralı aynen: kalan kadarı kartı kapatır, artanı avans), KS41-5 = A (kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar); KB2-1 = A (devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna EKLENMEZ; düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsupla — S4 A; devirli ve devirsiz aynı kural), KB2-2 = A (K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış K−1 gibi devri durdurur; adım yolu yazılır), KB2-3 = B (K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan değişimi ya da İndirilecek artışı yalnız bilgi), KB2-4 = A (kalemsiz iadede matrah önce yuvarlanır, KDV = toplam − matrah: 999,99 → 833,33 + 166,66), KB2-5 = A (K'nin Aralık mahsubu yoksa K−1 artığını yalnız Aralık mahsubu düşer — Aralık hareketi yoksa da yapılabilir; devir iletisi 'Aralık mahsubunu yapın' der), KB2-6 = B (GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B (ii)) yazılış kilidinde; S19 karşılıksız yazım anında — BM35-1'in bu iki kararla çelişen kısmı GERİ ÇEKİLDİ, ders 40). SONUÇLAR (BAŞ MİMAR KARARLARI — sıra / kapsam, yeni kural değil; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): (1) KS41 yanıtları TOPLU KÂHİN BAKIMI kuralıyla TEK cari kâhini bakımında (KB-1b; kodu görmez); çalışan P1'e ek kapsam GÖNDERİLMEZ (ders 46) — P1 2.5.2 davranışını korur, KS41 kodu P1b'de (P1 ana yanıtı + KB-1b birleşimi sonrası). (2) KB2 yanıtları TEK muhasebe kâhini bakımında (KB-2b; kodu görmez): kâhinde SUSAN / kodlanmamış dallar (KB2-2 A, KB2-4 A, KB2-6 B) yazılır; KB2-1 A, KB2-3 B, KB2-5 A kâhinin bugünkü kuralıdır (değişmez, bakım teyit eder). Programın tarafı P2'de: KB2-1 A (program bugün Ocak mahsubuna EKLİYOR — bilinen ayrışma kapanır), KB2-2 A, KB2-5 A (ileti); KB2-4 ve KB2-6'nın programdaki karşılığı KB-2b'nin sürücü karşılaştırmasında görülen farka göre pakete ayrılır (tahminle değil — ders 6). (3) S-MMI-1…5, 7 → 2.5.4 (F-6 = A; S-MMI-1 zamanı da 2.5.4): kod ve kural kitabına işlenmesi 2.5.4'ün muhasebe kâhini bakımıyla (B). (4) S-MMI-H1 = A → 2.5.3 sürüm notu (DEGISIKLIKLER + yayın metni) — A 'Yayın notu' satırı. (5) SIRA: çalışan dk-h1, P1 (2 / 4); d3e tamamlanınca (sürücü ayrımı + commit) P2 ve KB-2b (4 / 4); ilk boşalan yerde KB-1b; P4a (F-4 = A) P2'den sonra (renew çakışması), P3b P2'den sonra, G1 P1'den sonra.

- BM-253-SORU-5 (KULLANICI KARARI 12.12.2026 10:43 UTC; AYNEN: "1A 2A 3A 4A" — ~10:42 UTC turun son iletisinde sorulan KS42-1…4'ün yanıtı; ders 43 sorusu, yanıt beklendi): KS42-1 = A (kapsayan Mevcut Borç kartında kart seçilmeden alınan paranın payı varken Taksit Tahsilatı sınırı GÖRÜNEN Kalan; aşan RET); KS42-2 = A ('Fazlasını Avans Yaz'lı aşanda fazla = tutar − görünen Kalan, avans; iade belgesinde açık 0); KS42-3 = A (Kartı Kapat → Yeniden Aç görmüş kart açık sayılır, normal sınırla KABUL); KS42-4 = A (kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür — Y41-1 (d) AYNEN; kâhin ve kod değişmez). UYGULAMA: KS42-1…3 kâhinde SUS'tan değere çevrilir — tek kâhin bakımı (KB-1c, cari kâhini bakımı 43; TOPLU KÂHİN BAKIMI kuralı) KB-1b birleşiminin üstüne; kod P1b'de (P1 + KB-1b + KB-1c). KS42-4 için iş yok.

- BM-253-SORU-7 (KULLANICI KARARI 12.12.2026 15:54 UTC; AYNEN: "hepsinde önerin" — turun son iletisinde sorulan iki ders 43 sorusunun yanıtı): KS43-1 = A — kilitli iadeli Mevcut Borç kartında 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tahsilatta 'Tahsil Edilen' alınan paranın tamamı (örnek 700). KS43-2 = A — avanslı aşan tahsilattan sonra kilit kalkar ya da iade iptal edilirse kayıt yazıldığı andaki bölünmeyle kalır. SONUÇ: kâhinde KB-1d (küçük bakım, tek tur) — yanıtlar KARARLAR'a + susan alt hâller değere; program tarafı P1b'de kâhinle karşılaştırılır (yeni kayıt çıkarsa P1b'ye).

- BM-253-SORU-9 (KULLANICI KARARI 13.12.2026 03:40 UTC; AYNEN: "Öenirini uygula" — turun son iletisinde sorulan KS44-1'in yanıtı; ders 43 sorusu, yanıt beklendi): KS44-1 = A — sınıfı bitmiş, yeniden açık kalan kartta 'Tahsil Edilen' karttan alınan paranın tamamı (k44-01: 700; 1.1 ve S154 B ile aynı gösterim). SONUÇ (BAŞ MİMAR — sıra, yeni kural değil): KB-1d bu alt hâli SUS bırakmıştı ([KS44-1, KP1]) → küçük cari kâhini bakımı KB-1e (yalnız bu SUS → değer; yeni ajan, kodu görmez, high, tek ajan — BM-253-KULLANIM) P1b'den ÖNCE; sonra P1b (kâhin ↔ program).

- BM-253-SORU-4 (KULLANICI KARARI 12.12.2026 09:57 UTC; AYNEN: "B" — ~09:57 UTC turun son iletisinde sorulan S-P1-GOC-1'in yanıtı; ders 43 sorusu, yanıt beklendi): S-P1-GOC-1 = B — P1'in göç 68'deki 'okunamaz' sınıfı (planın dört sınıfından geniş: iade Düzenle görmüş, kart sonradan değişmiş, peşin / çek / ciro dışı ödeme, geri ödemeli iade, okunamayan tahsilat geçmişi, asıl fatura arşivde) OLDUĞU GİBİ kalır: bu iadeler güncelleme anındaki dağıtımda bırakılır + Mutabakat Günlüğü cümlesi; BİLİNEN SINIR (B). SONUÇ: P1 kodu bu konuda değişmez; P1b kapsamına ek iş YOK; kâhine yansıması yok (göç kâhinin dilinde değil). Aynı iletide gösterilen baş mimar kararlarına (BM-253-P1-R (1), (3)–(5), BM-253-D3E, BM-253-H1B-0) itiraz yok.

## 2. P1b2'nin sonucu ve ana oturum kararları (docs/devir/2.5.3-IS-LISTESI.md AYNEN)

- BM-253-P1B2-R (00:20 UTC 18.12.2026; ANA OTURUM — P1b2 raporu okundu; BAŞ MİMAR KARARLARI kullanıcıya turun son iletisinde gösterilir, değiştirebilir): P1b2 KISMİ BİTTİ (ANA YANIT 4b0c9edeb; yedek dalı ucu 86df2821a = YEREL etiket t253-p1b2; rapor docs/devir/2.5.3-DEVAM/p1b2-rapor.md; kapsayıcı yeniden başlayınca sürdürüldü). Kod farkı t253-p1b-taban2..t253-p1b2: obligation-queue, invoices, plans, whatsapp (+ matris testi, kf testi adı, yeni p1b-iade-taksit-253). Ajan beyanı: KS41-5 / KS42-3 (kapalı karta tahsilat 409 + Türkçe ileti), KS41-3, KS41-1, kf (S-K32-TEYIT = A), WhatsApp {Son Ödeme} YAPILDI; 91 yapım kaydının 50'si kapandı; 6 BİLİNEN (k40-09…14 FUB2 toplam, BM-KC40-K2) kâhine eşitlendi; mutant 5/5; komşu 71 dosya iki TZ 788/788. YAPILMADI: KS41-2 / KS42-1 / KS42-2 (kapsayan Mevcut Borç kartı, 35 kayıt — taslak yama docs/kanit/2026-12-17/p1b2-ks41-2-kapsayan-kart-taslak.patch, kilit kalkınca ödenmişin altına küçültme ve 'Fazlasını Avans Yaz' Tahsil Edilen'i tutmadığı için geri alındı), KS43-2 / KS44-1 (iade iptali, 4 kayıt); B 259 DOĞRULANMADI. KARARLAR: (1) d78 ↔ kf: cari kâhinin d78 beklentisi (TF2 280, 2.5.2'nin S-K3-2'si) kullanıcının SONRAKİ kararı S-K32-TEYIT = A (12.12, güncel kilit; 408) ile çelişiyor → kâhin bakımı KB-1f (kodu görmeyen ajan, karar metni yalnız S-K32-TEYIT yanıtı); o zamana kadar d78 farkları yapım listesinde 'KB-1f'. (2) Kalan KS41-2 / KS42-1 / KS42-2 / KS43-2 / KS44-1 + B 259 → P1c (yeni ajan, ders 46; taslak yamadan başlar). (3) kf ara durumu (kilit geri alınıp yeniden ileri) → S-P1B2-1 (ders 43, uç). Ana oturum yeniden koşusu sürüyor (yedek-ana/d3/p1b2-yk).

- BM-253-P1B2-YK (00:21 UTC 18.12.2026; ANA OTURUM — yeniden koşu, kanıt yedek-ana/d3/p1b2-yk): t253-p1b2'de p1b-iade-taksit-253 + kf-guncel-kilit-253 + devir-p345e-matris-253 UTC 32/32, İstanbul 32/32 (fail / cancelled / skipped 0). ESKİ KOD (t253-p1b-taban2 ayrı kopya, yeni test dosyaları) UTC 22/32, 10 kırmızı BEKLENEN NEDENLE okundu: matris M21 kart 300 kabul (200; KS41-5 öncesi), WhatsApp son tahsilat tutar 0 açılış satırını sayıyor (M01/M24/M30/M49/M50/M63/M64/M65 ve M74 BİLİNEN FARK alanına ek alan), kf TF2 280 (408 beklenir), KS41-3 AB2 / AB4 kart toplam 0, KS41-1 iade belgesi açık 10000 (0 beklenir), KS41-5 kapalı karta tahsilat 200 (409 beklenir), WhatsApp yardımcısı yok. → DAR YENİDEN KOŞU DOĞRULANDI; kâhin ↔ program, komşular, hız, ekran ve dar kontrol P1c ile birlikte birleşim adayında (öz eleştiri (5)). P1c tabanı: t253-p1b2 + BİLİNEN'den 6 FUB2 kaydı (BM-KC40-K2; KS41-3 ile kâhine eşitlendi) + yapım listesi yeniden üretimi (koşuyor).

- S-P1B2-1 (SORULACAK → SORULDU 18.12.2026; ders 43 — uç durum): kilit geri alınıp sonra yeniden ileri alınırsa (31.12 → 30.06 → 30.09) Kapatılacak Fatura / kart bağının günü hangi kilitle ölçülür? A (ÖNERİ; programın bugünkü hâli): son adım geri alma değilse bağın yazıldığı andaki kilit; B: geçmişte herhangi bir geri alma varsa güncel kilit; C: Uç durum böyle kalsın (BİLİNEN SINIR).

## 3. P1b2 raporundan (yedek dalı commit 86df2821a; AYNEN) — yapılanlar, değişen dosyalar, madde tablosu, taslağın neden geri alındığı, doğrulanmayanlar

## 1. Davranış değişiklikleri (önce → sonra)
- KS41-5 = A / KS42-3 = A: Kartı Kapat görmüş karta yeni Taksit Tahsilatı (ve Silinenler'den geri yükleme, çek) kabul ediliyordu → 409 `plan-closed`, ileti: "Bu taksit kartı kapatıldı (Kartı Kapat); kapalı karta tahsilat girilmez, yeni tahsilat yazılmaz. Parayı cari kartından (taksit kartı seçmeden) tahsilat olarak yazın ya da kartı önce Yeniden Aç ile açın." Var olan tahsilatın düzeltilmesi aynı kalır. Yeniden Aç'tan sonra normal sınırla kabul.
- KS41-3 = A: kilit yokken tam iade, kart seçilmeden alınmış parayla ödenmiş taksiti de kesiyordu (kart Toplam 0) → ödenmiş kısım kartta kalır (AB2: Toplam 300 / Kalan 0; AB4: 150 / 0). Bakiye değişmez.
- KS41-1 = B (ve KS42-2'nin "iade belgesinde açık 0" kısmı): taksitli faturanın (fatura kendi kartlı) iadesinden artan, iade belgesinde açık görünüyordu (ör. 100) → iade belgesinde açık 0; artan bağsız alacak (avans) olarak kuyrukta kalır. Bakiye, gecikmiş ve K1 dağıtımı değişmez; yalnızca gösterim değişir.
- S-K32-TEYIT = A (kf): kilit geri alınmışsa (son adım geri alma) ve bağın günü güncel kilidin içindeyse Kapatılacak Fatura ve kart tahsilatı bağları GÜNCEL kilitle ölçülür (s160: TF2 280 → 408). İade ve Mahsup Et yazılış kilidinde kalır (KB2-6 = B).
- BM-253-P345E-WA: devirli dosyada devrin açılış satırı tutar 0 ise {Son Ödeme}'de '01.01.2027 · 0,00 TL' gidiyordu → sayılmaz. Tutarı > 0 olan açılış satırı ve öbür satırlar aynı kalır.
- Muhasebe fişi değişmedi. Göç, ayar ve yedek alanı yok.

## 2. Değişen dosyalar
- server/routes/plans.mjs: assertRoom, kapalı kart reddi.
- server/routes/invoices.mjs: cardMoneyPaid; ownCard küçültme tabanı (floor); writeIssued yazım öncesi taban.
- server/lib/obligation-queue.mjs: rolledBackOf, lockAtOf.rolledBack, bagLockOf (sıra 3 bağı ve kart tahsilatı); assemble içinde ownCardReturn (iade belgesinin açığı).
- server/routes/whatsapp.mjs: paymentLinesOf yardımcısı.
- test/p1b-iade-taksit-253.test.mjs (yeni, 7 hücre).
- test/kf-guncel-kilit-253.test.mjs (git mv ile alındı).
- test/devir-p345e-matris-253.test.mjs: SON_TAHSILAT_BILINEN → SON_TAHSILAT_HICBIR; M21 "kart 300" beklenen ret.

## 3. Madde tablosu
| Madde | Durum | Kanıt |
|---|---|---|
| KS41-5 / KS42-3 | YAPILDI (k42-06 10 + k43-03 8 kayıt kapandı) | hücre (C), mutant m1 |
| KS41-3 | YAPILDI (k42-04 2, k40-02/03/04 6, d82 TFP 1) | hücreler (A) AB2 / AB4, mutant m2 |
| KS41-1 / KS42-2 (iade açığı, kendi kartlı fatura) | YAPILDI (k40-05..08 12, k42-01 8, d82 SIR 3) | hücre (B), mutant m3 |
| KS41-4 | iş yok: S118 B aynen (yapım listesinde kaydı yok) | — |
| KS41-2 / KS42-1 / KS42-2 (kapsayan Mevcut Borç kartı) | YAPILMADI — taslak birleşmedi (§9) | k40-16/17, k42-02, k42-03, k43-01, k43-02: 35 kayıt açık |
| KS43-1 / KS43-2 / KS44-1 | YAPILMADI (k44-01 3, k45-01 1 açık; k43-04 kapsayan kart taslağına bağlı) | — |
| kf (S-K32-TEYIT = A) | YAPILDI; test adı .test.mjs, 2/2 | mutant m4; ÇELİŞKİ d78 (§9) |
| B 259 devirli kart | DOĞRULANMADI, kod yok | §11 |
| WhatsApp {Son Ödeme} | YAPILDI; istisna kalktı; hücreler tutar 0 / > 0 | matris iki TZ, (D1) / (D2), mutant m5 |

## 9. BAŞ MİMAR KARARI GEREKİYOR
1. **d78 ↔ kf çelişkisi.**
   - Cari kâhininin d78 senaryosu (KARARLAR §47 Y35-12, S-K3-2 = A, 2.5.2) s160 ile AYNI veride TF2 280 bekliyor. S-K32-TEYIT = A (kf testi) aynı veride 408 bekliyor.
   - Kod 408 veriyor: d78'de 6 anahtar kâhinden uzaklaştı (k2 TF2 açık / gösterilen / liste, cari T gecikmiş, takvim; ilk okumadaki tutarlar 28000 → 40800).
   - Öneri: cari kâhini bakımı. d78 k2 beklentisi S-K32-TEYIT = A ile 408'e çevrilir (kullanıcının sonraki kararı önceki S-K3-2 okumasını aşar); o zamana kadar d78 anahtarları yapım listesine.
2. **KS41-2 / KS42-1 / KS42-2 (kapsayan Mevcut Borç kartı, 35 kayıt).**
   - Taslak yapıldı ve birleştirilmedi; yaması docs/kanit/2026-12-17/p1b2-ks41-2-kapsayan-kart-taslak.patch.
   - Taslağın içeriği: trimCovers `keep`; iade belgesine `keptCovers`; assertRoom sınıfta görünen Kalan sınırı ve açık ret iletisi; kuyrukta sınıf kartlarında iade / kırpılmış payın 'İade ile Kapanan' sayılması.
   - Taslakla 43 / 49 kayıt kapandı, ama şunlar kaldı ya da bozuldu:
     - k43-04'te (kilit kalkar) kart 900 kalıyor, kâhin 600 bekliyor. KS42-4 = A: kilit kalkınca kart iade kaydına göre küçülür. Bunun için kapsayan kartın ÖDENMİŞ kısmının altına inen küçültme gerekiyor; shrinkPlan buna izin vermiyor.
     - 'Fazlasını Avans Yaz'lı kartta 'Tahsil Edilen' 600 çıkıyor, KS43-1 = A 700 istiyor.
     - k43-02 A2'de iade belgesi açık 100 çıkıyor.
   - Bu yüzden geri alındı: kâhinin geçen senaryosunu bozmamak için.
   - Gereken karar: kapsayan kartın kilit kalkınca ödenmişin altına küçültülmesi (kart Toplam < Ödenen, fazla avans) plans.mjs'in küçültme yolunda yeni bir dal ister. Ayrı tur önerilir; taslak başlangıç noktasıdır.
3. **KS43-2 / KS44-1 (iade iptali: k44-01, k45-01)** kodlanmadı; aynı turda ele alınmalı.

## 11. DOĞRULANMADI
- B 259 (devirli kartın kendi Kalan'ı Cari Listesi / kart listesinde): devirli / devirsiz eş testiyle yeniden üretmeyi denemedim; kod yazılmadı. Matrisin yeşili bunun kanıtı sayılmaz.

## 4. B 259'un devirli kartı (docs/devir/2.5.3-IS-LISTESI.md AYNEN; P1 raporu d1a8a0c15 §11 AYNEN)

- BM-253-P1-R (09:53 UTC; ANA OTURUM OKUMASI + BAŞ MİMAR KARARLARI — kullanıcıya turun son iletisinde gösterilir, değiştirebilir): P1 bitti ~09:45 UTC (yedek dalı ucu d1a8a0c15 — git ls-remote; 16 commit; yazar Claude; rapor docs/devir/2.5.3-DEVAM/p1-rapor.md 19 bölüm). Program farkı (t253-d3d..d1a8a0c15, belge dışı): server/routes/invoices.mjs, server/lib/migrations.mjs (yalnız sürüm 68), server/lib/held-replay.mjs (yeni — göçün çekirdeği), server/routes/plans.mjs, test/mutabakat/motor.mjs (alan içi); ALAN DIŞI server/lib/obligation-queue.mjs + obligation-input.mjs (kural kuyruğun kendisinde), server/routes/accounts.mjs (B 259), server/app.mjs (yarıda kalan göçün açılışta tamamlanması) — gerekçeler okundu, BAŞ MİMAR KARARI: kabul (çekirdek kuralın yeri), dar kontrolde ayrıca bakılır. Ortak alana yazım (faturanın ödeme alanında kesim kaydı anahtarları; açılışta Mutabakat Günlüğü onarım satırı + denetim kaydı; göç öncesi yedek) → şema kapısı ve geri yükleme komşu. Ajanın koşuları (KANIT DEĞİL — ders 16): yeni 25 test iki TZ 25 / 25; eski kodda (t253-d3d) H / V 0 / 8, G1–G6 kırmızı (G7 beklenen yeşil), DV 0 / 3, KH2 / KH3 / KH5 kırmızı, KH1 eski kodda yeşil (P1'in ara gerilemesini tutar), KH4 davranış sabitleme; mutant a–h öldü, n3 eşdeğer (alışa bağlı kart API'de kurulamıyor); 9 dosyada BEKLENTİ BİLEREK DEĞİŞTİ (son göç 68 + t3hiz hakem sütunu). BAŞ MİMAR KARARLARI (rapor §11): (1) göçte 'B' = güncelleme anındaki 2.5.3 dağıtımı — F-5 = A'nın düşüş yolu, uygun; (2) 'okunamaz' sınıfının planın dört sınıfından geniş tutulması (iade Düzenle görmüş, kart sonradan değişmiş, peşin / çek / ciro dışı ödeme, geri ödemeli iade, okunamayan tahsilat geçmişi, asıl fatura arşivde) KAPAMA kuralına dokunur → C S-P1-GOC-1 (ders 43; öneri B — uç durum, BİLİNEN SINIR); yanıta kadar kesinleşmez; (3) bildirimin Mutabakat Günlüğü'nde pasif olması uygun (açık Türkçe cümle var; açılışta etkin uyarı yeni özellik → 2.5.4 listesi, ÖZ ELEŞTİRİ (4)); (4) B 259'un devirli kartlarda 2.5.2 hesabıyla kalması → P1b'ye (aynı B 259 kararının devirli kartı — yeni kural değil; P1b önce testle yeniden üretir, üretilemezse DOĞRULANMADI); (5) göçün kilit geçmişine dayanmaması uygun. AKIŞ (ÖZ ELEŞTİRİ (5)): şimdi değişen alanın testleri iki TZ + eski kod kırmızısı kendi kopyamda + mutantlar + kâhin ↔ program (cari iki TZ — P1'in 7 yapım kaydı kapanmalı; defter) + HIZ KABUL (ders 53 (a): iade yazımı, kilit ileri / kaldır / yeniden koy, cari kartı, kart listesi, Cari Listesi, göç 68'in 100 bin süresi) → çalışma dalına birleşim + CI → dar kontrol (yer açılınca); komşu taraması (91 dosya + göç zinciri), mutabakat / güvenilirlik (ders 60), şema kapısı / geri yükleme, tam npm test (ders 41) ve ekran yürüyüşü (hayalet7 + 2.5.2 dosyasının güncellemesinde 'Açılış Onarımı' cümlesinin okunması) birleşim adayında BİR KEZ — CI'nin tam testi her gönderimde ayrıca okunur. SONRAKİ SÜRÜME (rapor §12) → B; DOĞRULANMADI / DENENMEYEN (§13–14) teslim notuna; KS41 dalları P1b'de (KB-1b birleşiminden sonra). Kılavuz önerisi (§16) yayın notu / kılavuz kararı adayda (ders 42).

## 11. BAŞ MİMAR KARARI GEREKİYOR (uygulanan okumalar — onay ya da değişiklik)
1. Göçte "B" = güncelleme anında 2.5.3'ün kendi dağıtımı (o anki en eski açık; işaretli ve hâlâ yürürlükteki iade için kuyruk anlık görüntüsünden, yoksa ownCutItems'tan); okunamayan HER iade için o faturanın bütün bekleyen iadeleri B'ye düşer.
2. Okunamaz sayılanlar (koddan): denetim kaydı yok / eksik (G6 — geri yüklenmiş yedek), iade Düzenle görmüş (invoice.edited), kart sonradan değişmiş (Otomatik Dağıt / taksit ekle-sil-düzenle / Toplam değişimi), yeniden kurulan taksitler ilk kart toplamını tutmuyor, peşin / çek / ciro dışı ödeme, geri ödemeli iade, tahsilat geçmişi okunamıyor, havuz eksiye düşüyor, asıl fatura arşivde (devirli — "asil-fatura-yok"). Bunlarda TAM yeniden oynatma yerine B seçildi (dar ve güvenli; 2.5.2 ~1 gün yayında).
3. Bildirim yeri: Mutabakat Günlüğü → "Açılış Onarımı" (var olan düzen; pasif — kullanıcı raporu açınca görür). Açılışta etkin uyarı istenirse SONRAKİ SÜRÜME (öz eleştiri (4)).
4. Devirli kartlar keptPlanIds'te yok → Cari Listesi planOwnRemaining devirli kartta 2.5.2 hesabı (B 259 yalnız devirsiz). Bilinen sınır.
5. (c) olağan kilit kaldırma yolunun denetim kaydı: göç kilit geçmişine DAYANMIYOR (yalnız iade yazılış / iptal / tahsilat olayları), bu yüzden okunabilirliği etkilemiyor.

## 5. Cari kâhini bakımlarının 'SÜRÜCÜ İÇİN' bölümleri (kâhinin karar okuması — MODEL KODU DEĞİL; AYNEN)

### KB-1b (bakım 42)

## SÜRÜCÜ İÇİN

- Yeni alan / adım YOK; var olan alanların ANLAMI değişmedi. Değişen yalnız sonuç:
  - `kN:fatura:<iade>:acik` / `gosterilen`: kilit varken yazılmış taksitli iadenin artanı için 0 (bakım 41'de SUS).
  - `adim:<id>:durum` — `kart_tahsilat {kayit}` (Mevcut Borç kartı) kilit faturayı kapsarken GÖRÜNEN Kalan'a göre ok / ret (bakım 41'de
    kart tutarı − karttan alınan).
  - `kN:kart:fatura:<F>:toplam`: kilitsiz iade küçültmesi açık kalanı aşınca DEĞERLE (bakım 41'de SUS).
  - `kart_tahsilat {cari, fatura, fazlasiniAvansYaz: true}` kendi kartında KABUL, carinin anahtarları değerle (bakım 41'de SUS).
  - `kart_tahsilat {cari, fatura}` Kartı Kapat görmüş kendi karta RET; Düzenle görmüş kartta sınır düzenlenmiş plan.
- Kâhinin susacağı yeni yer: KS42-1 (belirsiz metni "KULLANICIYA SORULMALI KS42-1"), KS42-2, KS42-3 — sürücü bu anahtarlarda programın
  ne gösterdiğini yalnız RAPORLAR, karşılaştırmaz.

### KB-1c (bakım 43)

## SÜRÜCÜ İÇİN
- Anlamı değişen alan YOK. `kart_tahsilat {kayit, fazlasiniAvansYaz}`, `kart_tahsilat {fatura}`, `kart_kapat`, `kart_yeniden_ac`, `fatura_duzenle` aynı anlamda; yalnız sonuçlar değişti:
  - kapsayan kartın kilitli iadeli sınıfında görünen Kalan ile '2.5.1'deki gibi' sınırın ARASINDAKİ seçeneksiz tutar artık RET (önce SUS);
  - aynı sınıfta seçenekli aşan tutarın kuyruğu artık değerle (önce cari SUS);
  - Yeniden Aç görmüş kendi karta tahsilatın kuyruğu artık değerle (önce cari SUS).

### KB-1d (bakım 44)

## SÜRÜCÜ İÇİN
- Yeni adım / alan YOK. Var olan alanların ANLAMI değişmedi.
- Değişen yalnız değerle yazılan anahtarlar: `k1:kart:<kart>:odenen` ('Tahsil Edilen') sınıftaki avanslı kartta artık yazılıyor; sınıfı bitmiş carinin kuyruk alanları (kart Kalan / Toplam / taksit Ödenen, gecikmiş, iade açığı, Kasa) artık yazılıyor.
- k44-01 'iade iptali' adımı: `fatura_iptal {fatura: <iade belgesi>}` (programda iade faturasını iptal etme). Dilde vardı.

### KB-1e (bakım 45)

## SÜRÜCÜ İÇİN
- Yeni adım / alan YOK. Alan anlamları DEĞİŞMEDİ.
- `k1:kart:<no>:odenen` ('Tahsil Edilen'): sınıfı bitmiş, yeniden açık kartta artık DEĞERLE yazılır (bakım 44'te bu hâlde yazılmıyordu). Anlamı aynı: karttan alınan paranın tamamı (S154 B).
- Belirsiz satırı 'KS44-1' artık üretilmez.

## 6. Kâhin ↔ program farkları — P1c tabanındaki yapım aşaması listesinden P1c'ye ayrılan kayıtlar (ana oturum; docs/devir/2.5.3-DEVAM/p1c-yapim.md, AYNEN)

# P1c — yapım aşaması listesinden P1c'ye ayrılan kayıtlar (ana oturum, 18.12.2026)

Kaynak: t253-p1c-taban'daki test/bagimsiz/cari/YAPIM-ASAMASI.json (49 kayıt). P1c'nin işi '2.5.3 P1c' başlığındaki kayıtları programda kâhinle aynı yapmak. 'KB-1f' başlığındaki d78 kayıtlarına ve G1'in 2 kaydına DOKUNULMAZ (program 408'de kalır; kâhin tarafı kullanıcı kararıyla).

## 2.5.3 KB-1f — d78 kâhin beklentisi (S-K32-TEYIT ↔ S-K3-2; S-P1B2-2 kullanıcıda) — programa DOKUNULMAZ — 6 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:cari:T:gecikmis | 40800 | 28000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:fatura:TF2:acik | 40800 | 28000 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:fatura:TF2:gosterilen | 40800 | 28000 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:fatura:TF2:liste:gosterilen | 40800 | 28000 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:hareket:tb:kalan | 111740 | 124540 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu | k2:takvim:fatura:TF2 | {"amount": 40800, "direction": "in"} | {"amount": 28000, "direction": "in"} | İNCELE YAYGIN · 2.5.0 kararıyla değişen |

## 2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3)) — 2 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d94-c5c-ks38-2-kilit-geri-sonra-ileri | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |
| k41-07-c5c-ks39-1-kilit-geri-sonra-tahsilat-ile-iade-arasina | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |

## 2.5.3 P1c — kapsayan Mevcut Borç kartı + iade iptali (KS41-2, KS42-1/2/4, KS43-1/2, KS44-1) — 41 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM1:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM1:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM2:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM2:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM3:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | k1:kart:KM3:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-03-c5c-ks42-sus-siniflari | k1:cari:M4:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM4:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM4:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM4:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM5:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-03-c5c-ks42-sus-siniflari | k1:kart:KM5:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:cari:N1:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:cari:N3:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:cari:N4:gecikmis | 40000 | 20000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN1:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN1:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:odenen | 50000 | 60000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:taksit2:odenen | 10000 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN2:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN3:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN3:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN3:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN4:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN4:taksit1:odenen | 0 | 10000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | k1:kart:KN4:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA1:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA1:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA2:taksit2:odenen | 10000 | 30000 | BULGU KULLANICI · SINIF DIŞI |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA2:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | k1:kart:KA2:toplam | 50000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:cari:P1:gecikmis | 15000 | 5000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:kalan | 20000 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner | k1:kart:KQ1:odenen | 80000 | 70000 | BULGU KULLANICI · SINIF DIŞI |
