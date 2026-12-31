# Son deneme turu: Değersiz Alacak ve kilit (D1–D5; 31.12.2026)
Kod: yayındaki v2.5.7 (`/home/user/ofis---y-netimi`, yalnız okundu); eski sürümler kendi etiketlerinin gerçek koduyla. Betik ve çıktılar bu klasörde. Göç gerekmez; D1'in A'sı 8. işin alanına (göç 71, zaten planda) dayanır.

| Konu | Sonuç |
|---|---|
| D1 Değersiz yazılan tutar başka faturadan düşüyor | SORULUR (öneri A) |
| D2a T2-14 KDV payı, kayıt silinip geç günle yeniden alınınca | SORULUR (susan yarısını 8. iş kapatıyor) |
| D2b T2-15 iki yıla bölünen payda 1 kuruş | DÜŞER |
| D2c T3-3 onay açıkken başkası yazarsa | DÜŞER (kaydedilen pay doğru; yalnız onay cümlesi eski) |
| D3 T3-52 Mutabakat kapısı ve bozuk Değersiz satırı | KARARA UYGUN (S-255-36 sınıfı); bugünkü programla ÜRETİLDİ, yan bulgusu var |
| D4 4-p1.1 kilit şüpheliyi 0 → 4.000 | SORULUR; dört seyrek sıradan biri DEĞİL; 2.5.7 gerilemesi DEĞİL |
| D5 T3-67 tohum 704 | DÜŞER: v2.5.5, 2.5.6, 2.5.7 reddediyor |

### D1) Değersiz yazılan tutarın başka faturadan düşmesi
1. KOŞU: `d1b.mjs`, `d1c.mjs` (d1b-ofis---y-netimi.txt, d1c.txt). A 1.200, B 1.100, ayrı şüpheli kayıtlar, B değersiz. Fatura kartı, Açık Faturalar, Kapatılacak Fatura listesi: A 100, B 1.100. A'nın kartında "Değersiz Alacak 1.100, Otomatik". Bakiye 1.200, şüpheli 1.200, hatırlatma 0; ekstre doğru (Değersiz satırı 1.100, bakiye 1.200).
   A'nın 1.200'ü tahsil edilince (A seçilerek de, faturasız da) A 0, B 0, bakiye 0. A'ya 600 gelirse: A 0, B 600 (doğrusu A 600, B 0).
   PARA SÖYLETEN HÂL: B'nin vadesi 15.02.2027; A ile anlaşıldı, Şüpheliden Çıkar dendi → Gecikmiş ve WhatsApp tutarı **100**, Yaşlandırma'da 1.100 "vadesi gelmemiş". v2.5.4 ve v2.5.5'te de aynı (gerileme değil).
2. DOĞRUSU: A 1.200, B 0; Gecikmiş 1.200. B'nin alacağından vazgeçildi, KDV payı da B'den alındı.
3. SIKLIK / KAYIP: Kalan'ın yanlışı, iki ayrı şüpheli kaydın sonrakini değersiz yazan herkeste. Gecikmiş'in yanlışı seyrek (ayrıca A şüpheliden çıkacak, vadeler farklı olacak); müşteriden 1.100 eksik istenir.
4. ÇARE: tahsilatı girmek Kalan'ı düzeltir (koşuldu). Gecikmiş 100 için yalnız dolaylı yol: B'nin vadesi Düzenle ile 15.11'e alınınca Gecikmiş 1.200 (koşuldu; fatura kartları yine A 100, B 1.100).
5. NEDEN: Değersiz satırı borç sırasına bağsız girer, vadesi en önce geleni kapatır (server/lib/obligation-input.mjs:401–405 yalnız tahsilat bağlarını okur; obligation-queue.mjs:1096–1104).
   - 8. İŞ KENDİLİĞİNDEN ÇÖZMEZ: 8. işin denemesi (degersiz/deneme.patch) uygulanıp aynı betik koşuldu, bütün satırlar aynı kaldı. Ama gereken bilgiyi (hangi faturadan düştüğü) o iş saklar.
   - YALNIZ GÖSTERİM: fatura kartına "bu tutar B'den değersiz yazıldı" notu. Kodda denenmedi. Gecikmiş 100, Yaşlandırma ve seçicideki 100 yanlış kalır; Kalan yalnız ekranda değiştirilirse Gecikmiş ile çelişir. Önerilmez.
   - SIRAYI DEĞİŞTİREREK: satır düştüğü faturaya bağlı sayılır. DENENDİ (`deneme-D1.patch`, 1 dosya; bugünkü KDV kutulu, tek faturalı satırla): A 1.200, B 0, Gecikmiş 1.200, 600'lük tahsilatta A 600 / B 0, Mutabakat ok. Değersiz ve şüpheli testleri: 269 geçti, 0 kırmızı, 4 atlanan; ama koşu süre sınırında kesildi (çıkış 124), kendi başına kanıt sayılmaz. Yarım kalan dosya, kapama ve Mutabakat yazısı testleriyle ayrıca 56 / 56.
   - Bozduğu: bu testlerde yok. Denemede kutulu ESKİ satırlar da değişti; üründe yalnız 8. işin alanı dolu (yeni) satır bağlanırsa eski dosyada sayı oynamaz. Denenmedi: iki faturaya bölünen satır, taksitli fatura, kilit ile birlikte, devir, bütün mutabakat / güvenilirlik testleri.
6. KARAR: bu konuda kullanıcı kararı bulunamadı (GECMIS-KARARLAR, 2.5.4–2.5.7 iş listeleri, docs/erp; anahtar sözcükle). Tasarım metni A yönünde: "J-05 Değersiz → kalemler değersiz olarak kapanır" (docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-1.md:305; baş mimar kararı). Aynı dosyadaki S2 yalnız "faturasına bağlamadan yaptığı ödeme" içindir.
7. SONUÇ: SORULUR.
- SORU: Mehmet Bey'in iki faturası icrada: 1.200 (vadesi 15 Kasım) ve 1.100 (vadesi 15 Şubat). 1.100'den umudu kesip değersiz yazdınız; 1.200 için anlaştınız, şüpheliden çıkardınız. Program 1.200'lük faturanın kalanını 100, değersiz yazdığınız faturayı hâlâ 1.100 açık gösteriyor; gecikmiş borç ve WhatsApp tutarı 1.200 yerine 100. Toplam borç (1.200) doğru.
  - A (ÖNERİ): Değersiz yazılan tutar kendi faturasından düşsün. Bedeli: borç sırası değişir, orta boy iş, 8. işten sonra; yalnız güncellemeden sonra yazılan satırlarda geçerli olur, eskiler bugünkü gibi kalır.
  - B: Sıra değişmesin, fatura kartına "değersiz yazılan tutar öbür faturanın" notu gelsin. Gecikmiş ve hatırlatma 100 kalır.
  - C: Uç durum, böyle kalsın; para gelince ikisi de kapanıyor.

### D2a) T2-14: şüpheli kayıt silinip / çıkarılıp geç günle yeniden alınınca KDV payı
1. KOŞU: `d2.mjs`, `d2b.mjs`, `d2n.mjs`. A 6.000 (KDV 1.000), B 5.500 (KDV 500), ayrı kayıtlar; A'nın kaydı silinip 12.12'de yeniden alındı.

   | Durum | 6.000 için pay | 8. işin denemesiyle |
   |---|---|---|
   | tek kayıt | 1.000 | 1.000 |
   | iki kayıt, Değersiz yok | **583,33** | 583,33 |
   | B değersiz yazılmış | pay yok, nedeni yazıyor | 1.000 |
   | yeni yılda çıkarılıp yeniden alınan, B değersiz (devirli = ikiz) | pay yok, nedeni yazıyor (2.5.5'teki 583,33 bitmiş) | 1.000 |
   | yeni yılda çıkarılıp yeniden alınan, Değersiz yok (devirli = ikiz) | **583,33** | 583,33 |
2. DOĞRUSU: kullanıcı A'yı yeniden aldı: 1.000. Programın kuralı kayıtları gün sırasıyla en eski borçtan doldurur: B'nin kaydı A'nın 5.500'ünü, A'nın kaydı A'nın 500'ünü + B'nin 5.500'ünü tutar → 83,33 + 500. İkisi de yazılırsa toplam 583,33 + 916,67 = 1.500, DOĞRU. Yalnız biri yazılırsa 416,67 az.
3. SIKLIK: seyrek (iki ayrı kayıt + farklı KDV oranı + ilkinin yeniden alınması + KDV kutusu). Kayıp: 416,67 indirim ertelenir, öbürü hiç yazılmazsa kaybolur.
4. ÇARE (koşuldu): iki kayıt da silinip A, sonra B sırasıyla yeniden alınır → 1.000 ve 500. Yalnız A'yı eski günüyle yeniden almak yetmez (583,33).
5. NEDEN: `holdDoubtful` (server/lib/obligation-queue.mjs:1859–1864, kayıtlar gün sırasıyla); pay server/lib/bank/doubtful-vat.mjs `writeOffVatShare`. Bugün pencerede hangi faturadan geldiği yazmıyor (d2n.txt: not boş). En küçük çözüm: 8. iş + payın yanına fatura dökümü; döküm denenmedi.
6. KARAR: 2.5.5-IS-LISTESI.md:264 "hangi borcun hangi şüpheli kayıtta durduğu borç sırasının onaylı kuralıdır (M13; S-254-IKI-SUPHELI = A)". DİKKAT: S-254-IKI-SUPHELI'nin sorusu (2.5.4-IS-LISTESI.md:180) devirden sonraki Gecikmiş tutarıdır, KDV payı değil; M13'ün dağıtım sırası baş mimar kararıdır. Kullanıcıya bu örneğin sorulduğuna dair kayıt bulunamadı.
7. SONUÇ: SORULUR. S-258-28 ile aynı kök; tek soruda birleştirilebilir.
- SORU: İcradaki iki faturanın (6.000, KDV'si 1.000; 5.500, KDV'si 500) ilkinin şüpheli kaydını silip sonra yeniden aldınız. 6.000'i değersiz yazarken program KDV payı olarak 583 öneriyor, öbür kayıt için 917. Toplam 1.500 doğru, dağılım beklediğiniz gibi değil.
  - A (ÖNERİ): Sayı aynı kalsın, pencere payın hangi faturadan ne kadar geldiğini yazsın; gerekirse iki kaydı silip sırayla yeniden alırsınız. Bedeli: pencerede bir satır fazla yazı.
  - B: Program hangi faturanın şüpheliye alındığını sorsun ve saklasın. Büyük iş; her Şüpheli Alacağa Al'da bir soru daha.
  - C: Uç durum, böyle kalsın.

### D2b) T2-15: iki yıla bölünen Değersiz'de 1 kuruş
1. KOŞU: `d2c.mjs` (tohum 58201): 24 müşteri (12'si iki faturalı, KDV %1 / %10 / %20), 2026'da bir, 2027'de iki satır; devirli + ikiz; devir 2.5.7, 2.5.6 ve 2.5.5'in gerçek koduyla. Her birinde 48 / 48 toplam pay = faturanın KDV'si; tek faturalılarda ara toplam 24 / 24 doğru; devirli = ikiz. `d2.mjs` c bölümü (5 tutar) da tam.
2. DOĞRUSU: payların toplamı faturanın KDV'si; öyle çıkıyor.
3. Etkisi yok.
4. Çare gerekmez.
5. Çözüm gerekmez; geçen yılın satırları arşivden okunuyor (doubtful-vat.mjs `pastOf`).
6. KARAR: 2.5.5-DEGISIKLIKLER.md:231–232 "KDV payının toplamı en çok 1 kuruş oynar" (bilinen sınır notu). Bu koşuda üretilemedi.
7. SONUÇ: DÜŞER.

### D2c) T3-3: onay penceresi açıkken başkası kayıt girerse
1. KOŞU: `d2.mjs` d bölümü; ekranın istek sırası (payı oku → başkası yazar → kaydet). Onayda 1.000 yazarken: başkası aynı kayda 2.000 yazdı → kaydedilen 848,49; başkası A'ya 1.000 tahsilat girdi → 924,24; başkası erken vadeli 3.000 borç girdi → 500. Hepsi kayıt anındaki doğru payla aynı; Mutabakat ok. Tarayıcıda denenmedi (istemci kodu okundu).
2. DOĞRUSU: kayıt anındaki pay; kaydedilen o. Eski kalan YALNIZ onay cümlesi.
3. Çok seyrek, saniyelik; kayıp yok.
4. ÇARE: gerekmez; kayıttan sonraki bildirim yazılan gerçek payı söylüyor (client/assets/hof-accounts.js:1995 okundu; sunucu yanıtı 848,49 koşuldu).
5. NEDEN: hof-accounts.js:1977–1981 onaydan önce okur; sunucu kayıtta yeniden hesaplar (server/lib/bank/doubtful.mjs `writeOff`).
6. KARAR: 2.5.5-IS-LISTESI.md:316 (B7) "SONRAKİ SÜRÜME"; kullanıcı kararı bulunamadı.
7. SONUÇ: DÜŞER.

### D3) T3-52: Mutabakat kapısı ve bozuk Değersiz satırı
1. KOŞU: evet, BUGÜNKÜ programla oluşuyor. `d3g.mjs` (v2.5.6 ve v2.5.7), `d3e.mjs` (v2.5.4 de), `d3f.mjs` (v2.5.5). Davalık müşteri, faturasından iade; 23.12 kilitliyken o faturaya 24.12 tarihli, kalanından fazla tahsilat (367,66); 07.01'de 232,34 değersiz; kilit 18.01'e alınıp 31.12'ye GERİ çekiliyor → "o gün kayıtta kalan (182,34) aşıyor", Mutabakat kırmızı. Kilit geri çekilmezse temiz (d3e.txt).
   2.5.5 notundaki sıralardan ikisi (`d3.mjs`) 2.5.5–2.5.7'de temiz; birincisi 2.5.4'te yazılmışsa 2.5.7'de kırmızı açılıyor. Rastgele 8 dizi (`d3-rast.txt`, tohum 811–818): 1'i kırmızı (812); elle sıra ondan küçültüldü.
   BÜYÜME: program yeniden açıldıktan sonra geriye tarihli 100 kabul edildi, taşma 50 → 150 (d3g.txt). 2.5.4 dosyasında 100 → 200; sağlam ikiz aynı kaydı 409 ile reddediyor (d3b.txt).
2. DOĞRUSU: kapı büyüyen satırı da reddetmeli. Bakiye doğru (900).
3. SIKLIK: çok seyrek, en az altı şart.
4. ÇARE (koşuldu): Değersiz satırı silinir; kilit 23.12'ye alınıp yeniden 31.12 yapılır → Mutabakat ok.
5. NEDEN: server/lib/integrity.mjs:1167–1168: taban yalnız satırın kimliğini tutar, taşan tutarı tutmaz. Küçük çözüm: anahtarla birlikte taşan tutar da saklansın, büyüyorsa ret. Denenmedi.
6. KARAR: S-255-36, kullanıcı AYNEN: "Bu üç durum bilinen sınır olarak kabul edilsin, zorlamak anlamsız" (2.5.5-IS-LISTESI.md:293); sınıfı :294: "davalık müşteri + iadeli fatura + o faturaya kalanından fazla tahsilat + ardından kilit". Bu örnek o sınıfın içinde; kilidin geri çekilmesi dört sıra arasında adıyla YOK (sınıfa sokmak benim okumam). Büyüme için: 2.5.6-IS-LISTESI.md:233 "bu yolda da yakalamaz".
7. SONUÇ: KARARA UYGUN (sınıf S-255-36). Yan bulgu aşağıda (YB1).

### D4) 4-p1.1: tahsilattan sonra konan yıl kilidi, şüpheli 0 → 4.000
1. KOŞU: `d45.mjs`, `d4c.mjs`. Satış 5.000 (şüpheli), alış 8.000, satış 12.000; 02.01'de ilk faturaya 5.000 tahsilat; sonra 31.12 kilidi.

   | Sürüm | Kilitten önce | Kilitten sonra |
   |---|---|---|
   | v2.5.4 | şüpheli 0 | 120 −1.000 / 128 5.000, Mutabakat KIRMIZI |
   | v2.5.5, v2.5.6, v2.5.7 | şüpheli 0 | 120 0 / 128 4.000, Mutabakat ok |

   2.5.7 ile gelen gerileme DEĞİL. Alış yoksa, kilit yoksa ya da tahsilat faturasız girilirse şüpheli 0. Kilit önceyse tahsilat hiç alınmıyor ("Tutarı 4.000,00 TL'ye indirin").
2. DOĞRUSU: 0 (para alındı; kilitsiz ikiz 0). Bakiye 4.000 hep doğru; 20 Şubat'ta Gecikmiş ve hatırlatma 0, kilitsizde 4.000.
3. SIKLIK: seyrek; hem sattığınız hem aldığınız davalık müşteri + Ocak'ta fatura seçerek tahsilat + kilidin sonra konması. 4.000'lik hatırlatma gitmez.
4. ÇARE (koşuldu): tahsilatın "Kapatılacak Fatura"sı boşaltılır → şüpheli 0, Gecikmiş 4.000, Mutabakat ok. Şüpheliden Çıkar ve kilidi kaldırma da aynı sonucu verir. Şüpheli kaydı silmek reddediliyor (kilitli dönem).
5. NEDEN: isler/sinirlar/plan.md 13/4-p1.1 (yeniden çözüm denenmedi, istenmedi).
6. DÖRT SEYREK SIRADAN BİRİ Mİ? HAYIR:
   - Sınıf (2.5.5-IS-LISTESI.md:294, AYNEN): "Karar yalnız bu sınıf içindir (davalık müşteri + iadeli fatura + o faturaya kalanından fazla tahsilat + ardından kilit). Gözler bu sınıfın DIŞINDA bir müşteriyi bozan bulgu yazarsa o ayrı bulgudur, ayrıca değerlendirilir."
   - 1.2 (2.5.6-IS-LISTESI.md:98, AYNEN): "Kalan dört seyrek sıra, ardından geriye tarihli kayıt ya da ikinci kilit ister." Dördünün adları B1, Y1, Y2, O1 (2.5.5-IS-LISTESI.md:297).
   - Bu örnekte iade yok, fazla tahsilat yok (5.000 / 5.000), geriye tarihli kayıt yok, ikinci kilit yok. Açığı kapatan şey ALIŞ. Ortak yan yalnız davalık müşteri ve sonradan konan kilit.
   - Bu hâl ayrıca yazılmış (2.5.4-IS-LISTESI.md:95): "(iade ya da aynı carinin alışı düşülmüş)" ve "sonraki sürümde sorulur (ders 43)". Sorulduğuna dair kayıt bulunamadı.
   - UYARI: "TEKRAR DENENMEZ: eski kaydı her okuyuşta yeniden yorumlayan hiçbir yol" (2.5.6-IS-LISTESI.md:110). sinirlar/plan.md'nin A çözümü (`linkedShares`'i kilitsiz okumak) bu yola giriyor; düzeltilecekse :111'deki "kesinti KİLİT ANINDA bir kez satıra yazılsın" denenmeli.
7. SONUÇ: SORULUR (S-258-29; öneri değişti).
- SORU: Ahmet Bey'e hem satıyor hem ondan alıyorsunuz. 5.000'lik faturası şüphelideydi, 2 Ocak'ta o faturayı seçip 5.000 tahsil ettiniz; şüpheli 0 oldu. 5 Ocak'ta 2026'yı kilitlediniz: şüpheli 4.000 göründü, Şubat'ta hatırlatma çıkmadı. Toplam borç (4.000) doğru.
  - A (ÖNERİ): Böyle kalsın, bilinen sınır yazılsın. Çare: tahsilatı açıp fatura seçimini boşaltın; hemen düzeliyor. Nedeni: aynı ailede 2.5.5'te yedi yol denendi, çoğu başka sayıyı oynattı.
  - B: Düzeltilsin (tutar kilit anında bir kez yazılsın). Büyük iş, denenmedi, davalık müşterilerin başka sayısını bozma riski var.
  - C: Sayı değişmesin; kilit konurken program "Ahmet Bey'in şüpheli alacağı 0'dan 4.000'e çıkıyor" diye uyarsın (denenmedi).

### D5) T3-67: "tohum 704"
1. KOŞU: (a) aynı üreteç, aynı tohum v2.5.7'de (`fuzz1.mjs`, d5-tohum704-130.txt, iz/704-130.txt satır #61): aynı istek artık 409; v2.5.4'te de 409. (b) Elle (`d45.mjs`): satış 550, iade 280, kalan 270 şüpheli, kilit 10.10; 270 ve 50 tahsilat (bakiye −50); sonra 12.10 tarihli 450 → v2.5.4, 2.5.5, 2.5.6, 2.5.7'de, kilitli de kilitsiz de 409; bakiye −50, Mutabakat ok.
   Kullanıcı şunu görür: "Bu kayıt carinin borcunu açık şüpheli tutarın altına düşürür (borç -500,00 TL, açık şüpheli 270,00 TL); kaydı şüpheliye alma tarihinden sonraya girin ya da önce şüpheli kaydını düzeltin."
2. DOĞRUSU: ret (kilitsiz ikiz gibi).
3. Etkisi yok.
4. ÇARE (koşuldu): bugünün tarihiyle girilince kabul, −500 avans olur; kilitli ve kilitsiz aynı.
5. NEDEN: rapor 2.5.5'in yayımlanmamış ara koduna aitti; yayındaki 2.5.5 reddediyor. Kapatan commit aranmadı.
6. KARAR: S-255-33 = A (2.5.5-IS-LISTESI.md:256) aynı yönde.
7. SONUÇ: DÜŞER.

## Yeni bulgular
- YB1 (D3'ten): kilit geri çekilip satır bozulunca o müşteriye yeni kayıt reddediliyor (1.000'lik yeni borç 409: "İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı … yöneticinize bildirin"). Program yeniden açılınca kabul (2.5.6, 2.5.7). Ret v2.5.5, 2.5.6 ve 2.5.7'de aynı. Başka müşteri v2.5.6'da etkilenmedi; 2.5.7'de ölçülemedi (test ortamının eşdeğerlik denetimi 500 verdi). İletide müşteri ve yapılacak iş yok. Olası neden okundu, kanıtlanmadı: kilit değişince kapının tabanı yenilenmiyor (integrity.mjs:1277 `after`). Çok seyrek.
- YB2: sinirlar/plan.md 13/4-p1.1'in A çözümü "TEKRAR DENENMEZ" kuralına takılıyor (D4).

## DENENMEYEN
Tarayıcı ekranı · tam npm test · mutabakat / güvenilirlik takımları (yalnız `mutabakat-uyari-yazisi-255`) · D1 düzeltmesinin devirli, taksitli, iki faturalı, kilitli hâli · D3'ün küçük çözümü · D4'ün B ve C'si.
