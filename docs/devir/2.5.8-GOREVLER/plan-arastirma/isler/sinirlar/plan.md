# 13) 2.5.7 notlarındaki "BİLİNEN SINIRLAR" — tek tek eleme

Kod: yayındaki 2.5.7 (`/home/user/ofis---y-netimi`, yalnız okundu). "Koşuldu" = bu klasördeki betik gerçek sunucuyu açıp API'den kayıt girdi; çıktı adları parantezde.
Karşılaştırma üç dosyayla: kilitsiz · 31.12 kilitli · devirli (devir günleri 05.01.2027 ve 05.01.2028). Bütün koşularda Mutabakat Testi "ok".
Rastgele diziler: iki devirli 420 cari (tohum 1–4), tek devirli 240 cari (tohum 11, 12). 3. işin konusu (A24) dışında YALNIZ 1 fark çıktı (4-p1 madde 11, gün sayısı).
Kısaltmalar: 4-p1 = docs/devir/2.5.7-DENETIM/notlar/4-p1.md (öbürleri aynı klasörde).

## ÖZET
- YAPILIR (6): 4-p1:114 + :131 (Açık Faturalar devirlide farklı) · 4-p1:121 + :129 (gün sayısı) · 2-p3:184 (kart bakiyeden büyük) · 3-p2:113 (iptal edilmiş alışın fiyatı geri geliyor) · 6-p5:147 (planlı işlemin tahmini) · 1-k1:92 (200'den çok belge).
- SORULUR (4): 4-p1:105 (kilit şüpheliyi değiştiriyor) · 3-p2:111 (eski alışın düzeltilmesi) · 3-p2:115 (silinip geri yüklenen giriş) · 2-p3:182 + :188 (2.5.6'nın fazla kestiği kart).
- 1–12. işe giren: 5 madde. Kalanı ÇIKSIN önerisi.
- Öncelik: 2-p3:184 ve 4-p1:131 günlük işte müşteriye yanlış rakam söyletebilir; öbürleri daha seyrek.

## TABLO

### 4-p1.md (yıl sonu devri)
| Madde | Günlük işten | Bugün görülen sayı | Sayı yanlışı | Ne kadar sık | Karar | İşaret |
|---|---|---|---|---|---|---|
| 1 (:105) | Aynı kişiye satış + ondan alış; satış şüpheliye alındı; Ocak'ta o fatura tahsil edildi, SONRA yıl kilitlendi | Şüpheli: kilitsiz 0 · devirli 0 · yalnız kilitli 4.000; 120 / 128: 4.000 / 0 ↔ 0 / 4.000 (p6.txt) | Evet; yanlış olan KİLİTLİ ama devredilmemiş dosya, devir değil | Çok seyrek (dört koşul birlikte) | S-T4-1-K = A; 2.5.4-IS-LISTESI.md:95 "sonraki sürümde sorulur" | SORULUR |
| 2 (:106-109) | Yılbaşında kapanmış fatura listede var, seçilemiyor | fuzz: her tohumda (23, 33, 36, 30 cari) | Hayır, seçilemiyor | Sık | — | 3. iş |
| 3 (:110) | İkinci devirden sonra taksitli faturanın iadesi | 7 örnek: toplam / tahsil / iade / kalan ikizle aynı (p2, p2b) | Hayır | ÜRETİLEMEDİ; en erken Ocak 2028 | — | ÇIKSIN: toplam ve Kalan zaten doğru |
| 4 (:111) | A14, geçen yılın Değersiz Alacak'ında KDV | — | — | — | — | KAPANDI: 2.5.7'nin 6-p5 paketinde (commit 28a7e768d) |
| 5 (:112) | Arşivden "Çalışma Yılına Dön" seçili şirketi açar | okundu: client/assets/hof-devir.js:515 `href="/"` | Hayır | En çok 2 şirket | — | ÇIKSIN: yalnız gezinti |
| 6 (:113) ve b (:130) | Şüpheliye Al reddinin cümlesi iki dosyada farklı | ikisi de 400, kayıt yok, sayılar aynı (p1.txt) | Hayır | Seyrek | — | ÇIKSIN: yalnız cümle |
| 7 (:114) ve c (:131) | Devirden sonra yeni yılın kendi faturasından iade | Açık Faturalar 350 + 600 ↔ devirli 400 + 550; kart Kalan 350 ↔ 400 | Evet (bakiye doğru, dağılım yanlış) | Olağan: ilk devrin Ocak ayında da olur | S-KD3-3 = a | YAPILIR |
| 8 (:115) | Devri Yenile'de belge küçültülünce "Çakışıyor" ile durur | okundu: server/lib/devir/renew.mjs:645 | Hayır, veri değişmez | Seyrek | 27.11.2026 kuralı (neden yazılır) | ÇIKSIN: bilerek durur |
| 9 (:117-119) | İkinci devirden sonra kaybolan küçük belge | — | — | — | — | 4. iş |
| 10 (:120) | İki ayrı yılda Değersiz yazılmış caride iade | İki adımda tamamlanıyor: ileti önce 2027'yi, sonra 2026'yı söylüyor (p5.txt) | Hayır | En erken 2028 | — | ÇIKSIN: çıkmaz yok |
| 11 (:121) ve a (:129) | İkinci devirden sonra Yaşlandırma'nın gün sayısı | 381 ↔ 407 gün; tutarlar ve sütun aynı (fz-iki-3.txt, T3-7) | Evet, yalnız gün | 420 caride 1; en erken Ocak 2028 | S-KD3-3 = a | YAPILIR (son sırada) |

### 3-p2.md (stok kartının Alış Fiyatı) — stok.txt
| Madde | Günlük işten | Bugün görülen sayı | Sayı yanlışı | Ne kadar sık | Karar | İşaret |
|---|---|---|---|---|---|---|
| 1 (:106) | Alış 130; karta elle yine 130 yazılıp kaydedildi; alış iptal | kart 100 (elle 135 yazılırsa 135 kalır) | Tartışılır | Uç | — | ÇIKSIN: aynı fiyat yeni bilgi değil |
| 2 (:107) | Ocak'taki yanlış alış karta elle 180 yazılarak düzeltildi, sonra 31.12 kilidi | açılış 20 × 180 = 3.600 (kilitsiz 2.000) | Kararın sonucu | Seyrek | S-256-2 = A (2.5.6-IS-LISTESI.md:301, :344) | ÇIKSIN |
| 3, 4, 5, 7 (:108-110, :112) | 2.5.6 ve öncesinden kalmış yanlış ya da bilinmeyen fiyat | okundu, koşulmadı | Eski veri | Bir kez | — | ÇIKSIN: önceki fiyat dosyada yok; kilit ve devir bugün doğru hesaplıyor |
| 6 (:111) | Aynı toptancıdan iki ay üst üste 100'e mal; eski fatura Düzenle ile 130 yapıldı | kart 130 (son alış 100). İkinci alış 101 olsaydı kart 101 | Evet | Olağan | S-256-3a = A'nın sözü ("kart hâlâ bu girişin fiyatını taşıyorsa") | SORULUR |
| 8 (:113) | Ocak alışı 180, ardından girilen Aralık alışı 140, devir; ikisi de iptal (140, Devri Yenile'de) | kart 180; doğrusu 100. Açılış doğru: 20 × 100 | Evet | Seyrek (Devri Yenile gerekir) | — | YAPILIR |
| 9 (:114) | Üç alışta fiyatlar rastlantıyla eşit | kart 150, doğrusu 130 | Evet | Uç | — | 3-p2:111 ile birlikte kapanıyor (denendi: 130) |
| 10 (:115) | Aralık'ta silinen 150'lik giriş Ocak'ta geri yüklendi | (a) açılış 21 × 100 = 2.100; hiç silinmese 21 × 150 = 3.150 · (b) kart 100, beklenen 150 | Kurala bağlı | Seyrek | Karar bulunamadı | SORULUR |

### 2-p3.md (taksit kartı)
| Madde | Günlük işten | Bugün görülen sayı | Sayı yanlışı | Ne kadar sık | Karar | İşaret |
|---|---|---|---|---|---|---|
| :182 ve :188 | 2.5.6 kartı fazla kesmiş; 2.5.7'ye geçilince öyle kaldı | bakiye 250, Gecikmiş 200; aynı işler 2.5.7'de baştan yazılınca Gecikmiş 0 (eski-kart.txt, yeni-kart.txt) | Evet (bakiye doğru) | 2.5.6 kullanmış her ofiste birkaç kart olabilir | Sürüm notunda "kartı kontrol edin" yazılı | SORULUR |
| :183 | Stoktan iade ilk açık taksitten büyük; V402-76 | koşulmadı | Karar | — | S162 = B, S166 = B | ÇIKSIN |
| :184 | Kart açıldığı gün indirim (Alacak Yaz) yapıldı, sonra kartın içindeki küçük borç silindi | kart Kalan 1.000, bakiye 800, Gecikmiş 400 (kart2.txt) | Evet | Olağan: üç sıradan işlem, aynı gün | S-256-7 = A, S97 = A | YAPILIR |
| :185 | Stoktan iade silinince pay son taksite | — | — | — | — | 2. iş |
| :186 | İki kart + alış + iki borç silinip geri yüklenince 500 yerine 490 | koşulmadı (notta 108 dizide 1) | Evet | Uç | — | ÇIKSIN: on adımlık rastgele dizi |
| :187 | Borç silinip araya iade girip geri yüklenince taksit dağılımı | iki sade örnekte ikizle aynı (kart.txt) | Üretilemedi | Uç | — | ÇIKSIN |
| :189 | S-257-4 sınıfı ve S210 | — | Karar | — | S210 = A; S-257-4 (2.5.7-IS-LISTESI.md:124) | ÇIKSIN |

### 6-p5.md, 5-p4.md, 1-k1.md
| Madde | Günlük işten | Bugün görülen sayı | Sayı yanlışı | Ne kadar sık | Karar | İşaret |
|---|---|---|---|---|---|---|
| 6-p5:143 | İşlem Geçmişi raporunda banka hesabının adı | okundu | Hayır | — | — | ÇIKSIN: izin değişmiyor |
| 6-p5:144, :146 | Silinip yeniden yüklenen sayfanın eski görevi; sekmesi yazılı olmayan eski kayıt | okundu | Hayır | Uç / eski veri | — | ÇIKSIN |
| 6-p5:145 | Devir raporunda "Devir Çalışma Kimliği" kutusu | okundu: server/lib/devir/report.mjs:383 | Hayır | — | — | ÇIKSIN: yalnız görünüm |
| 6-p5:147 | Planlı banka masrafı ve faiz geliri | zil 100 → bankadan 105; zil 1.000 → bankaya 850; transfer 1.000 → 1.005,25 (plan-islem.txt) | Evet (tahmin) | Olağan: planlı işlem kullanan her ofis | B7 (2.5.7) yalnız krediyi kapattı | YAPILIR |
| 6-p5:148 | Kartın ödeme planı değişince elle verilen vade | — | — | — | — | 10. iş |
| 6-p5:149 | "Montajda" ve "Ölçü Alındı" aynı renk | okundu | Hayır | — | — | ÇIKSIN: görünüm |
| 6-p5:150 | Düzelt'te valörü boşaltmak etkisiz | okundu: server/lib/bank/vouchers.mjs:264-279 | Hayır | Uç | — | ÇIKSIN |
| 5-p4:46 | S-256-5a / 5b, geç işaretlenen gider | koşulmadı | Karar | — | 1.4 kapalı konu (2.5.7-IS-LISTESI.md:302) | ÇIKSIN: yeniden açılmaz |
| 1-k1:86 | Destek Dosyası birkaç saniye | koşulmadı | Hayır | — | HIZ İLKESİ; 14. iş çıkarıldı | ÇIKSIN |
| 1-k1:87-89, :91 | Geri yükleme izinin yeri, eski toplu silme, IP, dolu disk | okundu | Hayır | — | — | ÇIKSIN |
| 1-k1:90 | Not, telefon, personel "nerede" aramasında yok | okundu | Hayır | — | — | ÇIKSIN; 15. işin (Silineni Kurtarma) planı kapsamını kendisi belirler |
| 1-k1:92 | 260 taslak seçilip silindi | seçilen 205, silinen 200, kalan 5; yanıtta ve ekranda hiçbir söz yok | Evet (adet) | Seyrek ama sessiz | — | YAPILIR |

Bulgular: 3-p2:118 → 7. iş · 6-p5:153 → 11. iş.

### Sürüm belgelerindeki karşılıklar
- docs/2.5.7-DEGISIKLIKLER.md §3 (:31-39): stoktan iadeli kart → 1. iş · art arda borç silme → S-257-6b, kapalı · Gider → kapalı · Değersiz KDV'li iade → 6. iş · 31 Aralık'ta karşılıklı kapanmış belge → 3. iş · eski sürümün kestiği kart → 2-p3:182.
- docs/2.5.5-DEGISIKLIKLER.md (:171 ve sonrası): kilit / iptal fiyatı, ikinci yıl devrinin durması, aynı kişiyle açık satış + alış 2.5.7'de kapandı (kalanı 3. iş); Gider kapalı; öbür satırlar bu maddelere karşılık gelmiyor.

---

# PLAN BÖLÜMLERİ — YAPILIR

### 13/4-p1.7 + 5c) Yeni yılın faturasından iade, geçen yılın faturasına sayılıyor (devirli dosya)
**BUGÜN.** Ekim'de müşteriden 100 fazla para iade edildi (ödeme), Kasım'da 900 satış (vade 01.12), Aralık'ta 600 tahsilat. Yıl devredildi. Ocak'ta 600 satış, ertesi hafta o faturadan 50 iade.
Devredilmemiş dosya: eski fatura 350 + yeni fatura 600. Devirli dosya: 400 + 550. Alacak Yaşlandırma sütunları 600 / 350 ↔ 550 / 400. Kasım satışı taksitliyse kart Kalan 350 ↔ 400. Bakiye iki dosyada 950.
İkinci örnek (4-p1:114): alış 300 ↔ 350, bakiye −950 aynı. Betik p3.mjs; çıktı p3-eski.txt. Kilit konmadan da devredilmemiş dosya 350 + 600 verir (p3-kilitsiz.txt): yanlış olan devirli dosyadır.
Kullanıcı ne görür: müşteriye eski faturasından 50 fazla borç söyler, Kapatılacak Fatura'da yanlış tutar çıkar. Koşul: önceki yılda bağsız ödeme / iade edilmiş para + yeni yılda iade.
**NEDEN VE YERİ.** `server/lib/devir/history.mjs` `historyNeeds` (:253-357): iadesi olan cari, yalnız asıl faturası GEÇEN YILDAN ise geçmişiyle okunuyor (:295-297); stoktan iade hiç sayılmıyor (:287-290). Geçmiş okunmayınca tek borç sırası devrin özet satırıyla kurulur; önceki yılın ödemesi iadenin karşılığı sayılamaz (`server/lib/obligation-queue.mjs:584-650` `implicitRefunds`).
**ÇÖZÜM.** `historyNeeds`: yeni yılda herhangi bir satış / alış iadesi (belge ya da stoktan iade) olan cari geçmişten okunur. Yeni kural yok; yalnız "hangi caride geçmiş okunur" genişler. Denendi: deneme.patch (history.mjs bölümü). Altı örneğin hepsinde fark 0 (p3-yeni.txt).
**AYNI KODU KULLANAN YOLLAR.** Açık Faturalar, Kapatılacak Fatura seçicisi, Mahsup Et, Alacak Yaşlandırma, cari kartı Gecikmiş, taksit kartı Kalan, ikinci devir, Devri Yenile, mobil özet.
**NASIL BOZULUR?** İade iptal / silinip geri yüklenir · iade Borç Yaz'a karşı · stoktan iade · geçmişi yazılmamış eski devir · iki devir üst üste · iadeli cari çok, liste yavaşlar.
**TESTLER.** Yeni `test/devir-yeni-yil-iadesi-258.test.mjs`: yukarıdaki iki örnek + taksitli + stoktan iade + iade iptali; devirli = devirsiz. Hangi yanlış kod geçerdi? Bakiyeye bakan test geçerdi (950 = 950) → her faturanın kalanı ayrı okunur; yalnız faturalı iadeyi ekleyen kod geçerdi → stoktan iade ayrı hücre.
Komşular, düzeltmeli kopyada koşuldu, hepsi yeşil: devir-gecmis-hiz-257 4/4 · devir-satis-alis-ayri-257 13/13 · devir-ikinci-yil-257 12/12 · devir-gecmis-255 64/64 · devir-goz-255 15/15 · devir-kucuk-257 16/16 · devir-d4a11-yaslandirma 4/4. Ayrıca mutabakat ve güvenilirlik testleri (ders 60).
**ÇELİŞKİ DENETİMİ.** S-KD3-3 = a, "Açık Faturalar devirli = devirsiz" (2.5.3-IS-LISTESI.md:116) → aynı yönde. S-256-1 = A (2.5.6-IS-LISTESI.md:342, satış ve alış ayrı) → değişmez, testi yeşil.
**DOSYALAR.** server/lib/devir/history.mjs, yeni test.
**BOYUT VE RİSK.** Küçük; para çekirdeği. Hız: 100 binlik ölçüm yapılmadı, uygulayan ders 53 (a) ile ölçer. 3. ve 4. işle (aynı dosya) aynı ajana.
**SONUÇ: YAPILIR.**

### 13/4-p1.11 + 5a) İkinci devirden sonra Yaşlandırma'nın gün sayısı
**BUGÜN.** Alış 360 (28.10.2026), tahsilat 100, ödeme 410; devir; 08.01.2027 alıştan iade 140, 20.03 ödeme 540; ikinci devir; 14.01.2028 borç 450. Alacak Yaşlandırma'da en eski gün 381, devirlide 407. Tutarlar ve sütunlar aynı. 420 rastgele caride 1. En erken Ocak 2028.
**NEDEN VE YERİ.** `server/lib/devir/history.mjs:547` `historyMovements` faturadan gelen satırı (:551) hareket saymıyor; devredilmemiş dosyada açık alıştan iade kendi belge gününde sayılıyor (`server/lib/receivable-aging.mjs`, `openPurchaseReturns`).
**ÇÖZÜM.** Geçmişi olan caride, geçmişteki alıştan iadenin AÇIK kısmı da belge günüyle harekete girsin; açık kısım tek borç sırasından okunur, belgenin tam tutarı alınmaz. DENENMEDİ; 4-p1.7'nin düzeltmesi bunu kapatmıyor (fz-kopya-iki-3.txt'de fark duruyor).
**AYNI KODU KULLANAN YOLLAR.** Yalnız Alacak Yaşlandırma (ekran, PDF, Excel).
**NASIL BOZULUR?** İade kapanmış ama hareket sayılır (gün eskir) · aynı iade hem devir satırından hem geçmişten iki kez girer.
**TESTLER.** Yeni `test/yaslandirma-ikinci-devir-258.test.mjs`: üstteki dizi + iadenin yarısı kapalı hâli. Hangi yanlış kod geçerdi? İadeyi tam tutarla sayan → yarısı kapalı hâl ayırır. Komşu: devir-d4a11-yaslandirma, devir-gecmis-255.
**ÇELİŞKİ DENETİMİ.** S-BRLD-1 = A "belge günü esas" (kodda, receivable-aging.mjs) → aynı yönde. 2.5.4-IS-LISTESI.md:97 "ikinci devirden sonra yaş günü"nü küçük diye not etmiş; karar değil.
**DOSYALAR.** server/lib/receivable-aging.mjs, server/lib/devir/history.mjs.
**BOYUT VE RİSK.** Küçük; para tutarı değişmez. 4-p1.7'den SONRA, aynı ajan. İlk deneme tutmazsa ikinci tur açılmaz, 2028'den önceki sürüme kalır.
**SONUÇ: YAPILIR (son sırada).**

### 13/2-p3.184) Kart açıldığı gün indirim yapıldıysa, borç silinince kart bakiyeden büyük kalıyor
**BUGÜN.** Müşterinin 200 + 1.000 borcu 6 × 200 taksite bağlandı. Aynı gün 200 indirim (Alacak Yaz) yazıldı. Sonra yanlış girilen 200'lük borç silindi. Kart Kalan 1.000, bakiye 800, Gecikmiş 400. Ardından 150 tahsil edilirse Kalan 850, bakiye 650.
Notun örneği: 120 + 180 + 490 borç, kart 790, indirim 200, 120 silindi → Kalan 590, bakiye 470. İndirim yerine aynı gün alış da olsa olur; ertesi gün yazılan indirimde ya da kart indirimden sonra açılınca olmaz. Betikler kart.mjs, kart2.mjs.
Kullanıcı ne kaybeder: müşteriden 200 fazla ister.
**NEDEN VE YERİ.** `server/routes/plans.mjs:2501` `debtCovers`: borcu "içine almış" kart bulunamayınca null döner (:2505). Aynı gün yazılan indirim o borcu netleştirdiği için kart onu içine almamış görünür; bu yüzden `shrinkForDebt` (:2521) hiç çağrılmaz (çağıranlar: server/routes/accounts.mjs:1770 ve :1819).
**ÇÖZÜM.** `debtCovers` boş haritayı da döndürsün (`return out;`) ve üstündeki yorum satırı düzelsin. Kesme ölçüsü değişmez: kart yalnız Kalan'ı bakiyeyi aştığı kadar ve en çok silinen tutar kadar küçülür. Denendi (deneme.patch, plans.mjs bölümü; kart2-yeni.txt): Kalan 800 = bakiye 800, Gecikmiş 200; 650 = 650; 470 = 470. Önceden doğru olan 5 örneğin sayıları AYNI. Daha geniş bir deneme (plans-genis.mjs) doğru örneklerin Gecikmiş'ini değiştirdiği için bırakıldı.
**AYNI KODU KULLANAN YOLLAR.** Borç Yaz Düzenle (azaltma), Borç Yaz Sil, Silinenler'den geri yükleme (kart geri büyür), Yapıştırıp / Excel'den alınan borcun geri alınması.
**NASIL BOZULUR?** Borç silinip geri yüklenir (kart eski hâline dönmeli) · iki kart · kart kapalı · kart carisiz · şüpheli müşteri · borç değiştirilip sonra silinir.
**TESTLER.** Yeni `test/kart-ayni-gun-indirim-258.test.mjs`: iki örnek, sonra geri yükleme (kart 1.200'e döner), aynı gün alış, ertesi gün indirim (değişmemeli). Hangi yanlış kod geçerdi? Kartı hep silinen tutar kadar kesen kod → ertesi gün indirimli örnek ayırır.
Komşular düzeltmeli kopyada yeşil: kart-borc-iade-257 54/54 · kart-kucultme-257 66/66 · kart-borc-gorunum-257 26/26 · kart-kismen-bolunmus-257 16/16 · kart-bolunmemis-257 48/48 · silme-kaydi-257 58/58 · ikiz-geri-alma-257 4/4 · gunluk-255 31/31. Uygulayan ayrıca rastgele dizi koşar (ders 64): bozulan 0.
**ÇELİŞKİ DENETİMİ.** S-256-7 = A, "Borç Yaz silinince kart da küçülür" (2.5.6-IS-LISTESI.md:350) ve S7 okunuşu "yalnız kalan borçtan büyük kaldığı kadar" (2.5.7-IS-LISTESI.md:234) → tam bu kural. S97 = A (aynı gün netleşme) → değişmez. S-256-10 = A → değişmez. S-257-6a / 6b yeniden açılmadı: burada art arda silme ve borçtan büyük indirim yok.
**DOSYALAR.** server/routes/plans.mjs, yeni test.
**BOYUT VE RİSK.** Küçük (bir satır); para çekirdeği. 2., 10. ve 21. işle aynı dosya → aynı ajana.
**SONUÇ: YAPILIR.**

### 13/3-p2.8) Devri Yenile'den sonra kart, iptal edilmiş alışın fiyatına dönüyor
**BUGÜN.** Halı 100'e alınmış. 4 Ocak'ta 180'e alış, ardından unutulan 20 Aralık alışı 140'tan girildi, yıl devredildi. 180'lik alış iptal edildi; sonra Devri Yenile'de 140'lık da iptal edildi. Kart 180 yazıyor; doğrusu 100. Açılış doğru (20 × 100). Betik stok.mjs "8".
Yeni satış 180 maliyetle yazılır, kâr az görünür.
**NEDEN VE YERİ.** `server/lib/devir/renew.mjs:331` `renewedCardPrice`: yeni yılda duran alış yoksa oturumun KARTI okunuyor; oturumdaki dosyada 180'lik alış henüz iptal edilmemiş. İzlendi: ana dosyanın kartı o anda zaten 100, son satır 180 ile üstüne yazıyor.
**ÇÖZÜM.** Son satır, oturumda fiyat değiştiyse kayıtlı oturum fiyatını (`DEVIR_PRICES_KEY` › session), değişmediyse ana dosyanın kartını döndürsün. Denendi: deneme-yenile-fiyat.patch → kart 100; öbür stok örnekleri aynı; alis-fiyati-257 8 geçti, 0 düştü, 3 atlandı (eski sürüm etiketi isteyenler, kopyada etiket yok) · alis-fiyati-ikiz-257 2/2.
**AYNI KODU KULLANAN YOLLAR.** Yalnız Devri Yenile'nin Bitir adımı.
**NASIL BOZULUR?** Oturumda fiyat gerçekten değişti · ikinci Devri Yenile · yeni yılda duran alış var (değişmemeli: "8b" 180 kalıyor) · ürünün adı da değişti.
**TESTLER.** test/alis-fiyati-257.test.mjs'ye iki hücre: "8" ve oturumda girilen yeni alış. Hangi yanlış kod geçerdi? Oturumun fiyatını hiç taşımayan → ikinci hücre ayırır. Komşu, DENENMEDİ: devir-d4c2-yenile, devir-yenile-surum-255, d2-yenile-durak-254, devir-d4c3-001-yenile.
**ÇELİŞKİ DENETİMİ.** S-YEN-1 = A (kodda, renew.mjs:329: elle fiyat durdurur) → değişmez. S-256-2 = A → değişmez.
**DOSYALAR.** server/lib/devir/renew.mjs, test/alis-fiyati-257.test.mjs.
**BOYUT VE RİSK.** Küçük; cari / kasa sayısına dokunmaz. 7. iş ve 3-p2.6 ile aynı ajana.
**SONUÇ: YAPILIR.**

### 13/6-p5.5) Planlı banka işleminin tahmini, bankadan çıkacak tutar değil
**BUGÜN.** Planlı 100 TL masraf (BSMV Hariç): zil ve Vade Takip 100, Gerçekleştir bankadan 105 çeker. Planlı 1.000 TL faiz geliri, stopaj %15: tahmin 1.000, bankaya 850 girer. Planlı 1.000 TL transfer, ücret 5 + BSMV: tahminde ücret yok, bankadan 1.005,25 çıkar. BSMV Dahil masraf doğru. Betik plan.mjs; çıktı plan-islem.txt. Tekrarlı planda her ay olur; defter ve bakiye doğru, yalnız tahmin yanlış.
**NEDEN VE YERİ.** `server/lib/bank/vouchers.mjs:788-835` `PLAN_EXTRA` / `planExtraOf` / `planFlows`: yalnız kredi faizi ve ödenen faizin vergisi ekleniyor; yorum satırı öbür üçünün girmediğini söylüyor.
**ÇÖZÜM.** `planExtraOf` masrafta fişin kendi hesabını (`feeOf` + `feeSplit`), faiz gelirinde stopajı kullansın. Yazı: "(BSMV 5,00 TL Dahil)", "(Stopaj 150,00 TL Düşülmüş)". Denendi: deneme-planli.patch → 105 ve 850. Transfer ücreti (DENENMEDİ): `planFlows` ücretli transfer için ikinci bir "çıkış" kalemi (5,25, "Planlı Transfer Ücreti") döndürür; transferin kendisi iç hareket kalır. Kalemin kimliği plan kimliğinden farklı olmalı (zil satırı id'si `bank|<plan>`).
**AYNI KODU KULLANAN YOLLAR.** Zil, Vade Takip, Tahsilat Takvimi, Nakit Akış (server/routes/overview.mjs:644), Banka Nakit Akış Raporu (server/routes/report-center.mjs:441), parmak izi (`plansFingerprint`), mobil özet.
**NASIL BOZULUR?** Stopaj oran yerine tutarla girilmiş · masraf vergisi boş, Banka Ayarları'ndan geliyor · ayar sonradan değişti · masraf türü kaldırılmış (bugün 0'a düşer, öyle kalır) · zilden transfer kalemine tıklayınca aynı pencere iki kez.
KDV Hariç masraf planlanamıyor (400, "Faturalı masraf planlanmaz") → konu dışı.
**TESTLER.** test/plan-faizi-257.test.mjs'ye dört hücre: 100 → 105, 1.000 → 850, 1.000 + 5,25, BSMV Dahil 100 kalır; her birinde Gerçekleştir'in bankadan çektiğiyle eşit. Hangi yanlış kod geçerdi? Oranı %5 sabit yazan → ikinci masraf %10 oranla. Komşular düzeltmeli kopyada yeşil: plan-faizi-257 1/1, banka-210-planli 3/3.
**ÇELİŞKİ DENETİMİ.** B7 (2.5.6-IS-LISTESI.md:418) yalnız krediyi istemişti; aykırı kullanıcı kararı bulunamadı. 2.3.0 notu "transfer genel Nakit Akış'a girmez" → transfer girmez, yalnız ücreti girer.
**DOSYALAR.** server/lib/bank/vouchers.mjs, test/plan-faizi-257.test.mjs.
**BOYUT VE RİSK.** Küçük; para çekirdeği değil (yazmaz). Bağımsız.
**SONUÇ: YAPILIR.**

### 13/1-k1.92) 200'den çok belge seçilince fazlası sessizce işlenmiyor
**BUGÜN.** 205 taslak seçilip toplu silindi: silinen 200, kalan 5, başarısız 0 (toplu.mjs). Pencere "205 Belge Silinsin mi?" der, sonuçta "200 belge silindi" yazar, seçim boşalır (bulkOutcome; ekranda koşulmadı, kod okundu). Liste 200'er açılır; "Daha Fazla Göster" + tümünü seç ile olur. Toplu Kaydet ve Toplu İptal de aynı işlevden geçer (koşulmadı).
**NEDEN VE YERİ.** `server/routes/invoices.mjs:4767` `bulkIds … .slice(0, 200)`; istemci client/assets/hof-invoices.js:3248, :3322, :3373, sonuç :3410.
**ÇÖZÜM.** İstemci seçimi 200'lük parçalarla sırayla yollar, sonuçları birleştirip bir kez söyler. Silme ve iptalde ilk yanıtın `batch`i sonrakilere verilir (geçmişte tek satır; yol hazır, silme-kaydi-257:162-163). SIRA ÖNEMLİ: sunucu yalnız parçanın içini sıralıyor → parçalamadan önce istemci aynı sırayla dizer (kaydetmede eski tarih önce, iptalde yeni tarih önce); yoksa fatura numaraları tarih sırasını bozar. Sunucu 200'den fazlasını kesmek yerine 400 ile söylesin (sessiz kesme kalmasın).
**AYNI KODU KULLANAN YOLLAR.** Toplu Kaydet, Toplu Sil, Toplu İptal; "Yine de" soruları (bulkWithNegative) her parçada yeniden sorulmamalı.
**NASIL BOZULUR?** İkinci parçada bağlantı kopar (yapılan söylenir, kalan seçili kalır) · yazılan adet (typedCount) parçanın değil seçimin sayısı → parçanın sayısı gönderilir · aynı anda ikinci kişi siler.
**TESTLER.** Yeni `test/toplu-200-258.test.mjs` (sunucu: 201 kimlik → 400) + e2e: 205 taslak, tümünü seç, kaydet; numaralar tarih sırasında, kalan 0. Hangi yanlış kod geçerdi? Sırasız parçalayan → tarihler karışık verilir. Komşu: toplu-silme-penceresi-257, silme-kaydi-257, fatura-215.
**ÇELİŞKİ DENETİMİ.** "En çok 200 belge" yalnız kod yorumunda (v2.0.15); kullanıcı kararı bulunamadı.
**DOSYALAR.** client/assets/hof-invoices.js, server/routes/invoices.mjs.
**BOYUT VE RİSK.** Küçük / orta; para kuralı değişmez. Bağımsız; 16–19. işlerden fatura ekranına dokunanla çakışabilir.
**SONUÇ: YAPILIR.**

---

# PLAN BÖLÜMLERİ — SORULUR

### 13/4-p1.1) Yıl kilitlenince, tahsil edilmiş alacak yeniden "şüpheli" görünüyor
**BUGÜN.** Ahmet Bey'e 5.000'lik satış, ondan 8.000'lik alış, 12.000'lik ikinci satış. 5.000'lik fatura Şüpheli Alacaklar'a alındı. 2 Ocak'ta o fatura için 5.000 tahsil edildi: şüpheli 0. 5 Ocak'ta yıl kilitlendi: şüpheli 4.000 (120 / 128: 4.000 / 0 → 0 / 4.000). Kimse yeni kayıt girmedi. Bakiye 4.000 aynı, Mutabakat yeşil.
Kilitsiz dosya ve devredilmiş dosya doğru: şüpheli 0. Alış yoksa üç dosya da aynı. Alış 3.000 ise şüpheli 0 → 3.000. Betik p6.mjs; çıktı p6.txt. (Notta "devirli yanlış" gibi duruyordu; koşu tersini gösterdi.)
**NEDEN VE YERİ.** Kilit kuralı S-T4-1-K = A: kilitten sonraki bağ, faturanın 31 Aralık'taki açığı kadar sayılır (server/lib/obligation-queue.mjs, bondLockOf / bagLockOf :150). Alış o açığı kapattığı için bağ sayılmaz; şüpheli dağıtımı da aynı kesiti okur (server/lib/bank/doubtful.mjs:181 `linkedShares`), tahsilat şüpheliden düşmez.
**ÇÖZÜM (A).** `linkedShares` faturanın şüpheli payını kilidin kesmediği kesitten okur; tek borç sırası değişmez. DENENMEDİ. Denenen öbür yol (devirli dosyayı kilitliye benzetmek) sonuç vermedi ve yanlış yöndü; bırakıldı.
**AYNI KODU KULLANAN YOLLAR.** Şüpheli Alacaklar, mizan, Gecikmiş, Yaşlandırma, Değersiz Yaz sınırı, Mutabakat Testi, devrin ön denetimi.
**NASIL BOZULUR?** Kilit geri alınır · iki şüpheli kaydı · Değersiz Yaz şüpheliye dayanıyor · kilit ile tahsilat aynı gün.
**TESTLER.** Yeni `test/supheli-kilit-258.test.mjs`: p6'nın üç durumu × kilitsiz / kilitli / devirli, üçü eşit. Hangi yanlış kod geçerdi? Şüpheliyi hep 0 yapan → fatura yarım tahsil edilen dördüncü durum. Komşu: şüpheli ve mutabakat testlerinin hepsi.
**ÇELİŞKİ DENETİMİ.** S-T4-1-K = A (kilit bağı keser) → A şıkkı yalnız şüpheli payında istisna olur; kullanıcı onayı şart. S-255-29 = A (2.5.5-IS-LISTESI.md:220: faturayı aşan para önce normal borçtan) → bugün 4.000'in normal borçtan düşmesinin kaynağı. 2.5.4-IS-LISTESI.md:95: "sonraki sürümde sorulur" denmiş, sorulduğuna dair kayıt bulunamadı.
**DOSYALAR.** server/lib/bank/doubtful.mjs, belki server/lib/doubtful-gl.mjs.
**BOYUT VE RİSK.** Orta; para çekirdeği. 6. işle (şüpheli / değersiz) aynı ajana.
**SORU.** Ahmet Bey'in 5.000'lik şüpheli faturasını Ocak'ta tahsil ettiniz, şüpheli alacağı 0 oldu. Sonra 2026'yı kilitlediniz; şüpheli alacağı 4.000 göründü. (Yalnız hem sattığınız hem mal aldığınız müşteride.)
- A (ÖNERİ): Kilit bunu değiştirmesin, şüpheli 0 kalsın. Nedeni: para alındı; kilitlemek kimsenin borcunu değiştirmemeli. Devredilmiş dosya zaten böyle.
- B: Kilitli dosyadaki 4.000 doğru sayılsın (fatura 31 Aralık'ta alışla kapanmıştı); kilitsiz ve devredilmiş dosya da 4.000 yazsın.
- C: Uç nokta, böyle kalsın.
**SONUÇ: SORULUR.**

### 13/3-p2.6) Aynı fiyattan iki alışın eskisi düzeltilince kart fiyatı değişiyor
**BUGÜN.** 5 Aralık'ta ve 8 Aralık'ta halı 100'den alındı. 5 Aralık faturası Düzenle ile 130 yapıldı. Kart 130; oysa son alış 100. İkinci alış 101 olsaydı kart 101 kalırdı. Faturasız iki girişte de kart 100 kalır. Üç alışta ortadaki düzeltilince de 130. Betik stok.mjs "6", "6x", "6b", "6d". Yeni satışın maliyeti 130 yazılır, kâr 30 az görünür. Devir açılışı doğru (ortalama 115).
**NEDEN VE YERİ.** `server/routes/invoices.mjs:2519` `editedCardPrice` yalnız fiyat eşitliğine bakıyor; kartı kimin yazdığına bakmıyor. Aynı kural `server/lib/stock-price.mjs` `writtenEdits` içinde yinelenmiş (:104-115).
**ÇÖZÜM (A).** Kartın son fiyat olayı bu fatura değilse Düzenle karta yazmaz (iki yerde aynı ölçü). Denendi: deneme-fiyat.patch → kart 100; 3-p2:114'ün örneği de düzeldi (150 → 130); öbür örnekler aynı.
**AYNI KODU KULLANAN YOLLAR.** Fatura Düzenle, belge iptali / silme / geri yükleme (kart yenilenir), 31 Aralık kilidi, devir açılışı, Devri Yenile.
**NASIL BOZULUR?** Araya elle fiyat ya da Excel girdi · 2.5.7 öncesinin izsiz belgesi (yazan bilinmiyorsa bugünkü davranış) · faturaya yeni ürün eklendi.
**TESTLER.** test/alis-fiyati-257.test.mjs'nin üç satırı bugünkü davranışı bekliyor ve düzeltmeyle KIRMIZI oluyor: :89 (130 → 100), :91 (130 → 110), :92 (150 → 130). Beklentiler ancak karar A ise değişir. Yeni hücre: iki alış + yenisi düzeltilir → kart 130 olmalı. Hangi yanlış kod geçerdi? Düzenle'de hiç yazmayan → bu hücre ayırır.
**ÇELİŞKİ DENETİMİ.** S-256-3a = A (2.5.6-IS-LISTESI.md:91, :346): "yalnız fiyat değiştiyse ve kart hâlâ bu girişin fiyatını taşıyorsa". İki alış aynı fiyattaysa söz iki türlü okunur; bugünkü kod dar okuyor. Karar daraltılacağı için sorulur.
**DOSYALAR.** server/routes/invoices.mjs, server/lib/stock-price.mjs, test/alis-fiyati-257.test.mjs.
**BOYUT VE RİSK.** Küçük; cari / kasaya dokunmaz, kâr raporunu etkiler. 7. iş ve 3-p2.8 ile aynı ajana.
**SORU.** Aralık'ta aynı halıyı iki kez 100'den aldınız. Sonra ilk faturayı düzeltip 130 yaptınız. Ürün kartında Alış Fiyatı ne yazsın?
- A (ÖNERİ): 100, çünkü en son 100'den aldınız. Fiyatlar farklı olduğunda program zaten böyle yapıyor.
- B: 130, son düzelttiğiniz fiyat (bugünkü).
- C: Uç nokta, böyle kalsın.
**SONUÇ: SORULUR.**

### 13/3-p2.10) Aralık'ta silinip Ocak'ta geri yüklenen giriş hangi fiyatla sayılsın
**BUGÜN.** 20 halı 100'den, 1 halı 150'den girildi. 150'lik giriş Aralık'ta yanlışlıkla silindi, Ocak'ta Silinenler'den geri alındı, yıl devredildi. Açılış 21 × 100 = 2.100. Hiç silinmeseydi 21 × 150 = 3.150. Kilitli ve kilitsiz aynı. İkinci biçim: araya 180'lik alış girip devirden sonra iptal edilirse kart 100 (beklenen 150). Betik stok.mjs "10a", "10b".
**NEDEN VE YERİ.** 31 Aralık gecesi kartta 100 yazıyordu; kilit ve devir o günün kartını alıyor (server/lib/stock-price.mjs `latePricesOf`, `cutPricesOf` :356, `lockPricesOf` :379). Geri yükleme "Ocak'ta yazılmış" sayılıyor.
**ÇÖZÜM (A).** `timelineOf` içinde geri yüklenen girişin anı, geri yükleme günü değil ilk yazıldığı an olur; geri yüklenen belge hiç silinmemiş gibi sayılır. DENENMEDİ.
**AYNI KODU KULLANAN YOLLAR.** Kilit fiyatı, devir açılışı, Devri Yenile, `restoreCardPrice` (:266), 15. iş (Silineni Kurtarma).
**NASIL BOZULUR?** Kilitten SONRA geri yüklenen giriş kilitli yılın stok değerini değiştirir: kilit günü saklanan fiyat korunacaksa yalnız devir açılışı değişir.
**TESTLER.** test/alis-fiyati-ikiz-257.test.mjs'ye "sil, yıl geçsin, geri yükle" adımı (ikiz: hiç silinmemiş). Hangi yanlış kod geçerdi? Yalnız kartı düzelten → açılış tutarı da okunur.
**ÇELİŞKİ DENETİMİ.** İKİZ ilkesi (25.12.2026): "geri alınan işlem hiç yapılmamış gibi olur" → 3.150'yi destekler. S-256-2 = A (2.5.6-IS-LISTESI.md:344): "Ocak'ta girilen alış 31 Aralık fiyatını değiştirmez" → 2.100'ü destekler. İki karar bu durumda ayrışıyor; bu yüzden sorulur.
**DOSYALAR.** server/lib/stock-price.mjs, test.
**BOYUT VE RİSK.** Küçük / orta. 15. işten sonra ya da onunla aynı ajana.
**SORU.** Aralık'ta 150'den aldığınız halının girişini yanlışlıkla sildiniz, Ocak'ta geri aldınız, sonra yılı devrettiniz. 21 halı yeni yıla kaçtan geçsin?
- A: 150'den, hiç silinmemiş gibi (3.150).
- B: 100'den, 31 Aralık gecesi kartta yazan fiyat (2.100; bugünkü).
- C (ÖNERİ): Uç nokta, böyle kalsın. Nedeni: Aralık'ta silinen girişin tam da yıl geçtikten sonra geri alınması gerekir; fiyat karttan elle düzeltilebilir.
**SONUÇ: SORULUR.**

### 13/2-p3.182 + 188) 2.5.6'nın fazla kestiği taksit kartı kendiliğinden düzelmiyor
**BUGÜN.** 600'lük borç 6 × 100 taksitte, 350 ödenmiş (kart seçilmeden); müşterinin kart dışındaki 300'lük faturası iptal edilmiş. 2.5.6 kartı 250'ye indirmiş. 2.5.7 bu dosyada: bakiye 250 (doğru), kart Kalan 250 (doğru), Gecikmiş 200. Aynı işler 2.5.7'de baştan yazılınca Gecikmiş 0. 100'lük iadeli örnekte Gecikmiş 100, doğrusu 0.
Çare denendi (eski-kart-care.txt): açık taksitlerin vadesi doğru aylara alınınca Gecikmiş iki örnekte de 0. Otomatik Dağıt düzeltmiyor (83,32 / 50 kalıyor). Kullanıcı hangi karta bakacağını bilmiyor.
**NEDEN VE YERİ.** Kesilmiş taksitler veride öyle duruyor; 2.5.7 yalnız yeni kesmeleri doğru yapıyor. 2.5.6 her kesmeyi iz olarak yazmış (`plan.trimmed`: eski ve yeni tutar, neden) → bakılacak kartlar bulunabilir.
**ÇÖZÜM (A).** Mutabakat Testi sayfasında "Kontrol Edilecek Taksit Kartları" listesi: 2.5.7'ye geçmeden önce kesilmiş, hâlâ açık, taksit günü geçmiş kartlar; satırda cari, kart, eski → yeni tutar, tarih ve Kartı Aç. Hiçbir sayıyı program değiştirmez.
**AYNI KODU KULLANAN YOLLAR.** Yalnız yeni bir okuma; İşlem Geçmişi izleri.
**NASIL BOZULUR?** Kullanıcı kartı zaten düzeltti (kart kesmeden sonra düzenlendiyse listeden düşer) · iz silinmiş / geri yüklenmiş dosya · 2.5.7'nin kendi doğru kesmeleri listeye girmemeli (2.5.7'nin ilk açılış anından öncesi).
**TESTLER.** Yeni `test/eski-kart-listesi-258.test.mjs`: dosya v2.5.6'nın gerçek koduyla üretilir; liste 2 kartı gösterir, 2.5.7'de kesilen kart görünmez. Hangi yanlış kod geçerdi? Bütün kesilmiş kartları gösteren → 2.5.7 kartı ayırır.
**ÇELİŞKİ DENETİMİ.** Aykırı karar bulunamadı. docs/2.5.7-DEGISIKLIKLER.md §3 "kartı kontrol edin" diyor → liste bu cümleyi yapılabilir kılıyor.
**DOSYALAR.** Mutabakat Testi'nin sunucu ucu ve ekranı (yeri uygulayan ajanca okunacak; bu işte okunmadı), yeni test.
**BOYUT VE RİSK.** Orta; para yazmaz. Bağımsız.
**SORU.** 2.5.6'da bazı taksit kartları fazla küçültülmüştü. Bakiye doğru ama kartta vadesi gelmemiş 200 lira "gecikmiş" görünüyor. Eski kartları ne yapalım?
- A (ÖNERİ): Program bakılacak kartları listelesin; taksit gününü siz düzeltin. Nedeni: hiçbir rakam habersiz değişmez, ama hangi karta bakacağınızı bilirsiniz.
- B: Program eski kartları kendisi düzeltsin. Risk: sizin bilerek değiştirdiğiniz taksit de değişebilir.
- C: Böyle kalsın; sürüm notundaki "kartı kontrol edin" yeter.
**SONUÇ: SORULUR.**

---

# DENENMEYENLER
- Tam test, e2e ve 100 binlik ölçüm koşulmadı (yönerge). Denemeler yalnız adları yazılı testlerle sınandı; kâhin ve mutasyon yok.
- 4-p1.11, 4-p1.1 (A), 3-p2.10 (A), transfer ücreti ve 1-k1.92'nin çözümü kodda denenmedi. 2-p3.184 rastgele dizilerle sınanmadı.
- 2-p3:186, 3-p2:108-110 ve :112, 5-p4:46, 1-k1:86-91 koşulmadı (tabloda yazılı).
- Fuzz'da tek devirli 240 cari ile iki devirli 420 cari yayındaki kodla koşuldu; 4-p1.7'nin düzeltmesiyle yalnız tohum 3 yinelendi.
