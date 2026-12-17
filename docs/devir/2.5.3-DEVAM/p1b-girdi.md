# P1b — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/p1b-uret.py)

## 1. Kullanıcı kararları — para / kapama kuralları (ders 43; YANITLANDI; docs/devir/2.5.3-IS-LISTESI.md AYNEN — senin dayanağın)

- KS41-1…5 (SORULACAK 06:51 UTC → SORULDU 07:54 UTC turun son iletisinde; ders 43 — para / kapama kuralı: YANITA KADAR ne kâhinde ne kodda kesinleşir, 5 dk yetkisi YOK; KB-1'in tek listesi, tam metin docs/devir/2.5.3-DEVAM/kb1-rapor.md 'KULLANICIYA SORULMALI' AYNEN; kâhin bu alanlarda SUSAR; 'yaygın programlarda nasıl' belgesi okunmadı): KS41-1 kilit varken yazılmış taksitli fatura iadesinin faturanın kilit günündeki açığını aşan kısmı (örnek: F 900, D 200, 300 tahsil, kilit 31.12, 10.01 tam iade → 100 artar): A iade belgesinde açık / B (ÖNERİ) carinin avansı / C uç — bakiye her okumada −100. KS41-2 faturanın tamamını içine alan Mevcut Borç kartı + kilit varken iade 300 + karttan Taksit Tahsilatı 700: A (kâhin bugün) kart 900 / Kalan 600, 700 kabul (bakiye −100) / B (ÖNERİ) kart 900 / Kalan 600, sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi (bakiye 600, 15.03 gecikmiş 300) / C (program, 2.5.1) kart 600'e küçülür, 700 ret / D uç. KS41-3 kilit yokken iadenin küçültmesi kartın açığını aşarsa (F 900, 300 tahsil, D 1.000, tam iade): A (ÖNERİ) ödenmiş taksit kartta kalır (Toplam 300 / Ödenen 300 / Kalan 0) / B (program) kart 0 / C uç — para sayıları her okumada aynı (bakiye 700). KS41-4 (uç) faturanın kendi kartına kalanı aşan tahsilatta 'Fazlasını Avans Yaz': A (ÖNERİ) S118 B kuralı aynen (kalan kadarı kartı kapatır, artanı avans) / B kart eksiye düşer / C uç. KS41-5 (uç) Kartı Kapat / Düzenle görmüş karta Taksit Tahsilatı: A (ÖNERİ) kapalı karta girilemez, düzenlenmiş kartta sınır düzenlenmiş tutar / B ilk tutar / C uç. BAŞ MİMAR YORUMU (KS41-2): KB-1 girdisindeki 1.5 değerlendirmem (C — kart küçülür) kullanıcının S-KLDK-2 = A örneğiyle ('kart ödenen 0 / kalan 600') çelişiyordu; KB-1 bunu yakaladı, kâhini değiştirmedi. B hem S-KLDK-2 = A'nın örneğiyle hem S-UD4932-2 = A'nın K8 cümlesiyle (kilitli hâlde sınır = kartın kendi kalanı) uyumlu → öneri B. ETKİ: P1 bu beş dalı kodlamaz (2.5.2 davranışı kalır); yanıt gelince tek kâhin bakımı + P1b (TOPLU KÂHİN BAKIMI). → YANITLANDI 07:57 UTC (kullanıcı AYNEN: "hepsinde önerin" — her soruda ÖNERİ; D BM-253-SORU-1).

- BM-253-SORU-1 (KULLANICI KARARI 12.12.2026 07:57 UTC; AYNEN: "hepsinde önerin" — 07:54 UTC turun son iletisinde sorulan 18 kural sorusu ÖNERİYLE yanıtlandı; ders 43 soruları, yanıt beklendi): S-MMI-1 = A (iptal tarihinde ters kayıt; ZAMAN 2.5.4), S-MMI-2 = A ('Neden' seçimi, İndirim → 611 + yardım metni), S-MMI-3 = A (Tek Düzen adı), S-MMI-4 = A (Finansman → 780, tanınmayan → 770.90), S-MMI-5 = A (Değersiz Alacak KDV payı kutusu varsayılan işaretsiz), S-MMI-7 = A (uyarı + onay); S-MMI-H1 = A (eski 653 kayıtları DEĞİŞMEZ; sürüm notunda tek cümle + öneri eki: 'Banka → Diğer Gider ile girilmiş eski giderler Komisyon Giderleri (653) hesabında görünebilir; İşlemi Düzelt ile düzeltilmiş eski kayıtların hesabını da mali müşavirinizle kontrol edin'); KS41-1 = B (kilit varken yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını aşan kısmı carinin AVANSI), KS41-2 = B (kart 900 / Kalan 600; sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi; bakiye 600, 15.03 gecikmiş 300), KS41-3 = A (kilit yokken küçültme kartın açığını aşarsa ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0), KS41-4 = A (S118 B kuralı aynen: kalan kadarı kartı kapatır, artanı avans), KS41-5 = A (kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar); KB2-1 = A (devirsiz dosyada mahsuptan sonra azalan Aralık İndirilecek KDV'si Ocak mahsubuna EKLENMEZ; düzeltme yalnız o ayın mahsubunu Geri Al + yeniden mahsupla — S4 A; devirli ve devirsiz aynı kural), KB2-2 = A (K−2 ve öncesinin mahsuplu ayında düşülmemiş azalış K−1 gibi devri durdurur; adım yolu yazılır), KB2-3 = B (K−1'in mahsuplu ayında mahsuptan sonra Hesaplanan değişimi ya da İndirilecek artışı yalnız bilgi), KB2-4 = A (kalemsiz iadede matrah önce yuvarlanır, KDV = toplam − matrah: 999,99 → 833,33 + 166,66), KB2-5 = A (K'nin Aralık mahsubu yoksa K−1 artığını yalnız Aralık mahsubu düşer — Aralık hareketi yoksa da yapılabilir; devir iletisi 'Aralık mahsubunu yapın' der), KB2-6 = B (GÜNCEL kilit yalnız Kapatılacak Fatura / kart tahsilatı bağında; iade küçültmesi (S-K4B3-2 = B) ve Mahsup Et (S-T2-1 = B (ii)) yazılış kilidinde; S19 karşılıksız yazım anında — BM35-1'in bu iki kararla çelişen kısmı GERİ ÇEKİLDİ, ders 40). SONUÇLAR (BAŞ MİMAR KARARLARI — sıra / kapsam, yeni kural değil; kullanıcıya turun son iletisinde gösterilir, değiştirebilir): (1) KS41 yanıtları TOPLU KÂHİN BAKIMI kuralıyla TEK cari kâhini bakımında (KB-1b; kodu görmez); çalışan P1'e ek kapsam GÖNDERİLMEZ (ders 46) — P1 2.5.2 davranışını korur, KS41 kodu P1b'de (P1 ana yanıtı + KB-1b birleşimi sonrası). (2) KB2 yanıtları TEK muhasebe kâhini bakımında (KB-2b; kodu görmez): kâhinde SUSAN / kodlanmamış dallar (KB2-2 A, KB2-4 A, KB2-6 B) yazılır; KB2-1 A, KB2-3 B, KB2-5 A kâhinin bugünkü kuralıdır (değişmez, bakım teyit eder). Programın tarafı P2'de: KB2-1 A (program bugün Ocak mahsubuna EKLİYOR — bilinen ayrışma kapanır), KB2-2 A, KB2-5 A (ileti); KB2-4 ve KB2-6'nın programdaki karşılığı KB-2b'nin sürücü karşılaştırmasında görülen farka göre pakete ayrılır (tahminle değil — ders 6). (3) S-MMI-1…5, 7 → 2.5.4 (F-6 = A; S-MMI-1 zamanı da 2.5.4): kod ve kural kitabına işlenmesi 2.5.4'ün muhasebe kâhini bakımıyla (B). (4) S-MMI-H1 = A → 2.5.3 sürüm notu (DEGISIKLIKLER + yayın metni) — A 'Yayın notu' satırı. (5) SIRA: çalışan dk-h1, P1 (2 / 4); d3e tamamlanınca (sürücü ayrımı + commit) P2 ve KB-2b (4 / 4); ilk boşalan yerde KB-1b; P4a (F-4 = A) P2'den sonra (renew çakışması), P3b P2'den sonra, G1 P1'den sonra.

- BM-253-SORU-5 (KULLANICI KARARI 12.12.2026 10:43 UTC; AYNEN: "1A 2A 3A 4A" — ~10:42 UTC turun son iletisinde sorulan KS42-1…4'ün yanıtı; ders 43 sorusu, yanıt beklendi): KS42-1 = A (kapsayan Mevcut Borç kartında kart seçilmeden alınan paranın payı varken Taksit Tahsilatı sınırı GÖRÜNEN Kalan; aşan RET); KS42-2 = A ('Fazlasını Avans Yaz'lı aşanda fazla = tutar − görünen Kalan, avans; iade belgesinde açık 0); KS42-3 = A (Kartı Kapat → Yeniden Aç görmüş kart açık sayılır, normal sınırla KABUL); KS42-4 = A (kilitliyken yazılmış iade, kilit kalkınca kart iade KAYDINA göre küçülür — Y41-1 (d) AYNEN; kâhin ve kod değişmez). UYGULAMA: KS42-1…3 kâhinde SUS'tan değere çevrilir — tek kâhin bakımı (KB-1c, cari kâhini bakımı 43; TOPLU KÂHİN BAKIMI kuralı) KB-1b birleşiminin üstüne; kod P1b'de (P1 + KB-1b + KB-1c). KS42-4 için iş yok.

- BM-253-SORU-7 (KULLANICI KARARI 12.12.2026 15:54 UTC; AYNEN: "hepsinde önerin" — turun son iletisinde sorulan iki ders 43 sorusunun yanıtı): KS43-1 = A — kilitli iadeli Mevcut Borç kartında 'Fazlasını Avans Yaz' ile görünen Kalan'ı aşan tahsilatta 'Tahsil Edilen' alınan paranın tamamı (örnek 700). KS43-2 = A — avanslı aşan tahsilattan sonra kilit kalkar ya da iade iptal edilirse kayıt yazıldığı andaki bölünmeyle kalır. SONUÇ: kâhinde KB-1d (küçük bakım, tek tur) — yanıtlar KARARLAR'a + susan alt hâller değere; program tarafı P1b'de kâhinle karşılaştırılır (yeni kayıt çıkarsa P1b'ye).

- BM-253-SORU-9 (KULLANICI KARARI 13.12.2026 03:40 UTC; AYNEN: "Öenirini uygula" — turun son iletisinde sorulan KS44-1'in yanıtı; ders 43 sorusu, yanıt beklendi): KS44-1 = A — sınıfı bitmiş, yeniden açık kalan kartta 'Tahsil Edilen' karttan alınan paranın tamamı (k44-01: 700; 1.1 ve S154 B ile aynı gösterim). SONUÇ (BAŞ MİMAR — sıra, yeni kural değil): KB-1d bu alt hâli SUS bırakmıştı ([KS44-1, KP1]) → küçük cari kâhini bakımı KB-1e (yalnız bu SUS → değer; yeni ajan, kodu görmez, high, tek ajan — BM-253-KULLANIM) P1b'den ÖNCE; sonra P1b (kâhin ↔ program).

- BM-253-SORU-4 (KULLANICI KARARI 12.12.2026 09:57 UTC; AYNEN: "B" — ~09:57 UTC turun son iletisinde sorulan S-P1-GOC-1'in yanıtı; ders 43 sorusu, yanıt beklendi): S-P1-GOC-1 = B — P1'in göç 68'deki 'okunamaz' sınıfı (planın dört sınıfından geniş: iade Düzenle görmüş, kart sonradan değişmiş, peşin / çek / ciro dışı ödeme, geri ödemeli iade, okunamayan tahsilat geçmişi, asıl fatura arşivde) OLDUĞU GİBİ kalır: bu iadeler güncelleme anındaki dağıtımda bırakılır + Mutabakat Günlüğü cümlesi; BİLİNEN SINIR (B). SONUÇ: P1 kodu bu konuda değişmez; P1b kapsamına ek iş YOK; kâhine yansıması yok (göç kâhinin dilinde değil). Aynı iletide gösterilen baş mimar kararlarına (BM-253-P1-R (1), (3)–(5), BM-253-D3E, BM-253-H1B-0) itiraz yok.

## 2. kf kuralı — S-K32-TEYIT = A ve P2b'nin devri (docs/devir/2.5.3-IS-LISTESI.md AYNEN)

- S-K32-TEYIT (SORULACAK → SORULDU; ders 43 — kapama teyidi): güncel kilit tarihi bağın gününü kapsar mı? s160: A (ÖNERİ, kâhine işlendi) kilit 30.06 → fatura açığı 408,00, gecikmiş 408,00; B eski sayı (kilit 31.03) 280,00; C Uç durum böyle kalsın. → YANITLANDI 15:58 UTC, kullanıcı AYNEN: "hepsinde önerin" → A (D BM-253-SORU-8).

- BM-253-P2B-R (04:43 UTC; ANA OTURUM — P2b raporu okundu; BAŞ MİMAR KARARLARI kullanıcıya turun son iletisinde gösterilir, değiştirebilir): P2b BİTTİ (ANA YANIT 47449cd33 + f88120ed3, 04:41 UTC; rapor docs/devir/2.5.3-DEVAM/p2b-rapor.md). Kod farkı t253-p2b-taban..5323a7d62: vat-carry.mjs, devir/preflight.mjs, routes/tax.mjs, devir/plan-reader.mjs (4 dosya, +103 / −41); göç yok, ayar / yedek alanı yok. Ajan beyanı: madde 1 (K−2: ret ayı [2024-12], ileti azalışın ayı ve tutarı, Aralık K fişinde ayrı 'İndirilecek KDV (Aralık 2024)' satırı, Aralık dışı mahsup K−2'yi düşmez, 'Değişti' işareti yalnız son Aralık'ta) ve madde 2 (2.5.2 ile devredilmiş dosyada Ocak 'Değişti' HAYIR, Geri Al + yeniden mahsup 100, 191 0 / 360 −340) YAPILDI; madde 3 KOD DEĞİŞMEDİ — programın KDV dahil bölme yolu zaten matrah önce (833,33 + 166,66 / 90,92 + 9,09 / 0,99 + 0,01 testle) → s207 farkı sürücünün miktar eşlemesinden (sürücü bakımına); madde 4 KODLANMADI — düzeltme P1'in dosyasında (obligation-queue.mjs bondLockOf) → P1b'YE (S-K32-TEYIT = A: kilit geri alınmışsa ve bağın günü güncel kilidin içindeyse güncel kilit; testi test/kf-guncel-kilit-253.p1b-bekliyor.mjs, bugün 408 kırmızı / 280 yeşil). Yeni kod iki TZ 14/15 (tek kırmızı kf 408), eski kodda 11 kırmızı nedenleriyle, alan testleri 405/405, tarayıcılar 78/78, mutant a / b / b2 / c / d / e öldü. KULLANICIYA SORULMALI YOK. BAŞ MİMAR KARARLARI: (1) plan-reader.mjs alan dışı tek satırlık açılış artığı değişikliği KABUL (B 241 tek hesap gereği; P1'in dosyası değil; dar kontrole açıkça verilir); (2) kf testi P1b'de .test.mjs adına alınır (bugün npm deseni dışında, CI'da koşmaz — bilerek). SONRAKİ SÜRÜME (B'ye): 2.5.2 açılışını taşıyan Ocak ön izleme cümlesi 'Önceki ayların…'; zincirli açılışta artığın dağıtım etiketine dair doğrulanmamış kuşku (yeniden üretilirse tura). DENENMEYEN: ekran / e2e, Devri Yenile tekrarı, eşzamanlı kullanıcı, yarıda kesilen yeniden mahsup, 2.5.1 → 2.5.3 zincirli göç (ana oturum kapısında).

## 3. B 259'un devirli kartı ve P1'in uygulanan okumaları (docs/devir/2.5.3-IS-LISTESI.md AYNEN; P1 raporu d1a8a0c15 §11 AYNEN)

- BM-253-P1-R (09:53 UTC; ANA OTURUM OKUMASI + BAŞ MİMAR KARARLARI — kullanıcıya turun son iletisinde gösterilir, değiştirebilir): P1 bitti ~09:45 UTC (yedek dalı ucu d1a8a0c15 — git ls-remote; 16 commit; yazar Claude; rapor docs/devir/2.5.3-DEVAM/p1-rapor.md 19 bölüm). Program farkı (t253-d3d..d1a8a0c15, belge dışı): server/routes/invoices.mjs, server/lib/migrations.mjs (yalnız sürüm 68), server/lib/held-replay.mjs (yeni — göçün çekirdeği), server/routes/plans.mjs, test/mutabakat/motor.mjs (alan içi); ALAN DIŞI server/lib/obligation-queue.mjs + obligation-input.mjs (kural kuyruğun kendisinde), server/routes/accounts.mjs (B 259), server/app.mjs (yarıda kalan göçün açılışta tamamlanması) — gerekçeler okundu, BAŞ MİMAR KARARI: kabul (çekirdek kuralın yeri), dar kontrolde ayrıca bakılır. Ortak alana yazım (faturanın ödeme alanında kesim kaydı anahtarları; açılışta Mutabakat Günlüğü onarım satırı + denetim kaydı; göç öncesi yedek) → şema kapısı ve geri yükleme komşu. Ajanın koşuları (KANIT DEĞİL — ders 16): yeni 25 test iki TZ 25 / 25; eski kodda (t253-d3d) H / V 0 / 8, G1–G6 kırmızı (G7 beklenen yeşil), DV 0 / 3, KH2 / KH3 / KH5 kırmızı, KH1 eski kodda yeşil (P1'in ara gerilemesini tutar), KH4 davranış sabitleme; mutant a–h öldü, n3 eşdeğer (alışa bağlı kart API'de kurulamıyor); 9 dosyada BEKLENTİ BİLEREK DEĞİŞTİ (son göç 68 + t3hiz hakem sütunu). BAŞ MİMAR KARARLARI (rapor §11): (1) göçte 'B' = güncelleme anındaki 2.5.3 dağıtımı — F-5 = A'nın düşüş yolu, uygun; (2) 'okunamaz' sınıfının planın dört sınıfından geniş tutulması (iade Düzenle görmüş, kart sonradan değişmiş, peşin / çek / ciro dışı ödeme, geri ödemeli iade, okunamayan tahsilat geçmişi, asıl fatura arşivde) KAPAMA kuralına dokunur → C S-P1-GOC-1 (ders 43; öneri B — uç durum, BİLİNEN SINIR); yanıta kadar kesinleşmez; (3) bildirimin Mutabakat Günlüğü'nde pasif olması uygun (açık Türkçe cümle var; açılışta etkin uyarı yeni özellik → 2.5.4 listesi, ÖZ ELEŞTİRİ (4)); (4) B 259'un devirli kartlarda 2.5.2 hesabıyla kalması → P1b'ye (aynı B 259 kararının devirli kartı — yeni kural değil; P1b önce testle yeniden üretir, üretilemezse DOĞRULANMADI); (5) göçün kilit geçmişine dayanmaması uygun. AKIŞ (ÖZ ELEŞTİRİ (5)): şimdi değişen alanın testleri iki TZ + eski kod kırmızısı kendi kopyamda + mutantlar + kâhin ↔ program (cari iki TZ — P1'in 7 yapım kaydı kapanmalı; defter) + HIZ KABUL (ders 53 (a): iade yazımı, kilit ileri / kaldır / yeniden koy, cari kartı, kart listesi, Cari Listesi, göç 68'in 100 bin süresi) → çalışma dalına birleşim + CI → dar kontrol (yer açılınca); komşu taraması (91 dosya + göç zinciri), mutabakat / güvenilirlik (ders 60), şema kapısı / geri yükleme, tam npm test (ders 41) ve ekran yürüyüşü (hayalet7 + 2.5.2 dosyasının güncellemesinde 'Açılış Onarımı' cümlesinin okunması) birleşim adayında BİR KEZ — CI'nin tam testi her gönderimde ayrıca okunur. SONRAKİ SÜRÜME (rapor §12) → B; DOĞRULANMADI / DENENMEYEN (§13–14) teslim notuna; KS41 dalları P1b'de (KB-1b birleşiminden sonra). Kılavuz önerisi (§16) yayın notu / kılavuz kararı adayda (ders 42).

## 11. BAŞ MİMAR KARARI GEREKİYOR (uygulanan okumalar — onay ya da değişiklik)
1. Göçte "B" = güncelleme anında 2.5.3'ün kendi dağıtımı (o anki en eski açık; işaretli ve hâlâ yürürlükteki iade için kuyruk anlık görüntüsünden, yoksa ownCutItems'tan); okunamayan HER iade için o faturanın bütün bekleyen iadeleri B'ye düşer.
2. Okunamaz sayılanlar (koddan): denetim kaydı yok / eksik (G6 — geri yüklenmiş yedek), iade Düzenle görmüş (invoice.edited), kart sonradan değişmiş (Otomatik Dağıt / taksit ekle-sil-düzenle / Toplam değişimi), yeniden kurulan taksitler ilk kart toplamını tutmuyor, peşin / çek / ciro dışı ödeme, geri ödemeli iade, tahsilat geçmişi okunamıyor, havuz eksiye düşüyor, asıl fatura arşivde (devirli — "asil-fatura-yok"). Bunlarda TAM yeniden oynatma yerine B seçildi (dar ve güvenli; 2.5.2 ~1 gün yayında).
3. Bildirim yeri: Mutabakat Günlüğü → "Açılış Onarımı" (var olan düzen; pasif — kullanıcı raporu açınca görür). Açılışta etkin uyarı istenirse SONRAKİ SÜRÜME (öz eleştiri (4)).
4. Devirli kartlar keptPlanIds'te yok → Cari Listesi planOwnRemaining devirli kartta 2.5.2 hesabı (B 259 yalnız devirsiz). Bilinen sınır.
5. (c) olağan kilit kaldırma yolunun denetim kaydı: göç kilit geçmişine DAYANMIYOR (yalnız iade yazılış / iptal / tahsilat olayları), bu yüzden okunabilirliği etkilemiyor.

## 4. WhatsApp {Son Ödeme} devir açılış satırı (docs/devir/2.5.3-IS-LISTESI.md AYNEN)

- BM-253-P345E-WA (17.12.2026; ÖNERİYİ UYGULA — para kuralı değil): devirli dosyada HİÇ tahsilatı olmayan caride WhatsApp {Son Ödeme} devir açılış satırını '01.01.2027 · 0,00 TL' diye gösteriyor (devirsiz: yok; ÖNCEDEN VAR, t253-p345c/d'de de var; matris 9 hücre). Müşteriye giden metni etkilediği için bu sürümde düzeltilir: öneri A — son tahsilat okuyucusu devir açılış satırını (tutar 0) saymaz; bir sonraki düzeltme turuna (dk-p345e bulgularıyla ya da P1b ile TEK turda; öz eleştiri (1)) girer, matristen SON_TAHSILAT_BILINEN kalkar.

## 5. P1 raporundan (yedek dalı commit d1a8a0c15; AYNEN) — değişen dosyalar ve 'KS41 YANITI BEKLİYOR' tablosu (kodda nereye)

## 2. Değişen dosyalar (t253-d3d..HEAD)

| Dosya | Ne | Alan içi mi |
|---|---|---|
| server/routes/invoices.mjs | captureHeld (yazım anında kayıt, aynı store.tx), heldOf / heldStale, relockOwnCards girdisi, ownCardHeld + **archivedCardHeld** (devirli K8), **captureArchivedHeld** (arşivli asıl faturaya yazılan iade), keptPlanIds, settleLegacyHeld (göç 68'in açılış tamamlaması + Türkçe cümle) | evet |
| server/lib/migrations.mjs | YALNIZ sürüm 68 (+ held-replay içe aktarımı); LATEST_VERSION 68 | evet (yalnız 68) |
| server/lib/held-replay.mjs (YENİ) | göç 68'in olay sırasından yeniden kurma çekirdeği (toplu SQL) | göçün parçası |
| server/lib/obligation-queue.mjs | kayıtlı iadenin ön geçişi (kayıttaki taksitlere, kart tahsilatından önce), heldMissing (kaydın taksiti kartta yoksa o kısım en eski açıktan) | **ALAN DIŞI** — çekirdek kuralın yeri burası (kuyruk); başka yolu yok |
| server/lib/obligation-input.mjs | heldCuts sütunu (girdi) | **ALAN DIŞI** — aynı gerekçe |
| server/routes/plans.mjs | shrinkListed (kilit kalkınca kayıttan küçülme), heldLedger'in kayıt okuması, B 263 (growForInvoice sıra no), heldOwnRemaining (B 259) | alan ("kartın kendi hesabı kesim kaydını okuyacaksa") |
| server/routes/accounts.mjs | B 259: planOwnRemaining kartın kendi kalanı | **ALAN DIŞI** (B 259'un yeri) |
| server/app.mjs | açılış onarımlarında settleLegacyHeld (relockOwnCards'tan önce) | **ALAN DIŞI** (açılışta tamamlama için tek yer) |
| test/mutabakat/motor.mjs | B 269 k8Left | evet |
| server/lib/devir/archive-invoices.mjs | DEĞİŞMEDİ — B 261 arşiv bağı invoices.mjs'te (arşiv başvurusundan kart / iade okuması) çözüldü | — |
| test: p1-iade-kesim-kaydi, p1-v251-karsilastirma, p1-goc68, p1-motor-k8, p1-devirli, p1-komsu-hucre (YENİ); p0-kilit-artimli-253 (uyarlandı); 9 dosyada BEKLENTİ BİLEREK DEĞİŞTİ (son göç 68: devir-d4a1-goc, devir-d4a2-goc, devir-d4a6-v251-zincir, devir-d4c3-v251, devir-ktapos2-goc, donmus-defter-250, donmus-defter-yasam-250, kural-farki-kapi-disi-250; t3hiz-esdegerlik-250 hakemine heldCuts sütunu) | | |

ORTAK ALANA YAZIM (ders 10 — ana oturum şema kapısı + geri yükleme koşar): (1) faturanın `payment_json` alanına `heldCutItems` / geçici `heldLegacy` anahtarları (yedekle birlikte taşınır; şema değişmedi, yeni sütun / tablo YOK); (2) açılışta `integrity_log` ('repair') ve `audit_events` ('invoice.held.legacy') satırı (yalnız okunamayan 2.5.2 iadesi varsa); (3) göç 68 öncesi otomatik yedek (göç düzeninin kendisi — `pre-migration-v68`).

## 9. KS41 YANITI BEKLİYOR (KODLANMADI — 2.5.2 davranışı korunur)

| Dal | Bugünkü davranış (program) | Seçenekler ne değiştirir | Kodda nereye (P1b) |
|---|---|---|---|
| KS41-1 kilit varken taksitli fatura iadesinin kilit günü açığını aşan kısmı (F 900, D 200, 300 tahsil, 10.01 tam iade → 100 artar) | sınırla kesilen pay bağsız dağılır (lockFreed) — artan önce D'yi kapatır; kalan 100'ün iade belgesinde açık / avans gösterimi P1'de ÖLÇÜLMEDİ (bkz. DOĞRULANMADI). Bakiye her okumada −100 | A: iade belgesinde açık 100; B (ÖNERİ): carinin avansı (belge açık 0); C: uç | lib/obligation-queue.mjs ownReturnLinks / lockFreed → bağsız dağıtım; iade belgesi açık gösterimi routes/invoices.mjs paymentStates (sale_return) |
| KS41-2 Mevcut Borç kartı + kilitli iade 300 + karttan 700 | girdiye göre program = C (2.5.1): kart 600'e küçülür, 700 ret; bakiye 600, 15.03 gecikmiş 300. P1 bu yolu değiştirmedi (ownCardOf kapsayan kartta null) | A: kart 900 / Kalan 600, 700 kabul, bakiye −100; B (ÖNERİ): kart 900 / Kalan 600, 700 'Kalanı Aşan Tutar'; C: bugünkü | routes/plans.mjs trimCovers + assertRoom (K8 için heldLedger'in kapsayan karta açılması); invoices.mjs coverState |
| KS41-3 kilit yokken iade küçültmesi kartın açığını aşar (F 900, 300 tahsil, D 1.000, tam iade) | girdiye göre program = B: kart 0 / 0 / 0; 300 bağsız → D. Bakiye 700 | A (ÖNERİ): kart 300 / 300 / 0; B: bugünkü | routes/invoices.mjs syncOwnCard / splitCuts; routes/plans.mjs shrinkPlan |
| KS41-4 kendi karta kalanı aşan tahsilatta "Fazlasını Avans Yaz" | assertRoom overpay yolu (2.5.2); kilitli kartta sınır kartın kendi kalanı (BM-UD4586E-K8) — sayılar P1'de ölçülmedi | A (ÖNERİ): kalan kadarı kart, artan avans; B: kart eksiye | routes/plans.mjs assertRoom (overpay) + entries POST |
| KS41-5 Kartı Kapat / Düzenle görmüş karta Taksit Tahsilatı | 2.5.2 yolu (ölçülmedi) | A (ÖNERİ): kapalıya girilemez, düzenlenmişte düzenlenmiş tutar; B: ilk tutar | routes/plans.mjs assertRoom (status / FREEZE_CLOSE) |

Çekirdeğin kalan kısmı bu dalları ETKİLEMEDİ: kayıt yalnız faturanın KENDİ kartında (kapsayan kart — KS41-2 — kural dışı kaldı), kilitsiz iade yolu (KS41-3) aynen, assertRoom'un overpay / kapalı dalı (KS41-4 / 5) değişmedi.

## 6. Cari kâhini bakımlarının 'SÜRÜCÜ İÇİN' bölümleri (kâhinin karar okuması — MODEL KODU DEĞİL; raporlar taban ağacında, AYNEN)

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

## 7. Kâhin ↔ program farkları — P1b tabanındaki yapım aşaması listesinden P1b'ye ayrılan kayıtlar (ana oturum; docs/devir/2.5.3-DEVAM/p1b-yapim.md, AYNEN)

# P1b — yapım aşaması listesinden P1b'ye ayrılan kayıtlar (ana oturum, 17.12.2026)

Kaynak: t253-p1b-taban'daki test/bagimsiz/cari/YAPIM-ASAMASI.json (100 kayıt). P1b'nin işi aşağıdaki 91 kaydı programda kâhinle aynı yapmak; iş bitince bu kayıtlar listeden çıkar (kâhin koşusu 'kapanan' der). P1'in 7 kaydı girdi §3'e (P1 raporu §11) göre değerlendirilir: KS41–44 yanıtlarıyla kapanıyorsa kapanır, kapanmıyorsa nedeni raporda. G1'in 2 kaydına DOKUNULMAZ (G1 paketi).

## 2.5.3 P1b — KS41–44 iade–taksit kartı (kullanıcı yanıtları 12.12; kâhin bakımları 42–45) — 91 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:fatura:SIR:acik | 30000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:fatura:SIR:gosterilen | 30000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:fatura:SIR:liste:gosterilen | 30000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | k1:kart:fatura:TFP:toplam | 60000 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-02-c5c-c7b-kilitsiz-iade-15-01 | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-02-c5c-c7b-kilitsiz-iade-15-01 | k1:kart:fatura:FAB3:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-03-c5c-c7b-kilitsiz-iade-15-02 | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-03-c5c-c7b-kilitsiz-iade-15-02 | k1:kart:fatura:FAB3:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-04-c5c-c7b-kilitsiz-iade-15-03 | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-04-c5c-c7b-kilitsiz-iade-15-03 | k1:kart:fatura:FAB3:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-05-c5c-kilitten-sonra-iade-15-01 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-05-c5c-kilitten-sonra-iade-15-01 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-05-c5c-kilitten-sonra-iade-15-01 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-06-c5c-kilitten-sonra-iade-15-02 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-06-c5c-kilitten-sonra-iade-15-02 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-06-c5c-kilitten-sonra-iade-15-02 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-07-c5c-kilitten-sonra-iade-15-03 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-07-c5c-kilitten-sonra-iade-15-03 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-07-c5c-kilitten-sonra-iade-15-03 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-08-c5c-kilitten-sonra-iade-15-04 | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-08-c5c-kilitten-sonra-iade-15-04 | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-08-c5c-kilitten-sonra-iade-15-04 | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:taksit3:odenen | "okunamadı" | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | k1:kart:KM:toplam | 60000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k1:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k1:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k1:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k2:kart:fatura:FLB3:toplam | 0 | 30000 | BULGU BAŞ MİMAR · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k2:kart:fatura:FLB4:toplam | 0 | 30000 | BULGU BAŞ MİMAR · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k3:fatura:ILB3:acik | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k3:fatura:ILB3:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
| k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar | k3:fatura:ILB3:liste:gosterilen | 10000 | 0 | İNCELE AJAN · 2.5.0 kararıyla değişen |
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
| k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir | k1:kart:fatura:FAB2:toplam | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir | k1:kart:fatura:FAB4:toplam | 0 | 15000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | adim:t-K1:durum | "ok" | "ret" | BULGU KULLANICI · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | adim:t-K1b:durum | "ok" | "ret" | BULGU KULLANICI · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:cari:K1:bakiye | -40000 | 90000 | BULGU PLAN · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:cari:K1:gecikmis | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:fatura:FK1:acik | 0 | 90000 | BULGU KULLANICI · SINIF DIŞI |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:kart:fatura:FK1:kalan | 0 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:kasa | 290000 | 160000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:kasaRapor:giris | 290000 | 160000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:mizan:100 | 290000 | 160000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k42-06-c5c-ks41-5-kapali-ve-duzenlenmis-kendi-kart | k1:mizan:120 | -20000 | 110000 | BULGU PLAN · 2.5.0 kararıyla değişen |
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
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | adim:t-R1a:durum | "ok" | "ret" | BULGU KULLANICI · SINIF DIŞI |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:cari:R1:bakiye | 30000 | 60000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:fatura:FR1:acik | 30000 | 60000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:kart:fatura:FR1:kalan | 30000 | 60000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:kasa | 120000 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:kasaRapor:giris | 120000 | 90000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:mizan:100 | 120000 | 90000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k43-03-c5c-ks42-3-yeniden-acilmis-kendi-kart | k1:mizan:120 | 30000 | 60000 | BULGU PLAN · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:cari:P1:gecikmis | 15000 | 5000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:kalan | 20000 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc | k1:kart:KP1:taksit3:odenen | 10000 | 0 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner | k1:kart:KQ1:odenen | 80000 | 70000 | BULGU KULLANICI · SINIF DIŞI |

## 2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3)) — 2 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| d94-c5c-ks38-2-kilit-geri-sonra-ileri | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |
| k41-07-c5c-ks39-1-kilit-geri-sonra-tahsilat-ile-iade-arasina | k1:hareket:i2:kalan | "alan yok" | 10000 | BULGU BAŞ MİMAR · SINIF DIŞI |

## 2.5.3 P1 — iadenin kestiği taksit kaydı (KS41) — 7 kayıt

| senaryo | anahtar | program | kâhin | sınıf |
|---|---|---|---|---|
| k40-22-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-02 | k1:cari:PK3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03 | k1:cari:PK2:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 | k1:cari:A3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 | k2:cari:A3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-01-c5c-s-dkud4586e-1-iki-iade-kilit-kaldir-yeniden-02-02 | k3:cari:A3:gecikmis | 100000 | 130000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-02-c5c-s-fark251-1-kart-tahsilati-silinir-02-02 | k1:cari:SA:gecikmis | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
| k41-03-c5c-s-fark251-1-kilit-kaldir-tahsilat-sil-yeniden-02-02 | k3:cari:KR:gecikmis | 0 | 30000 | BULGU KULLANICI · 2.5.0 kararıyla değişen |
