# Taksit kartı ek konuları — ET-16, ET-06, ET-14, ET-28, ET-17 (31.12.2026)

Bugün = v2.5.7. Çözümler `kopya`da denendi; farklar konu başına `deneme-et16 / et06 / et14 / et28.patch`. Dördü birlikte uygulanıyor. `isler/kart-sayi/deneme-y9.patch` de üstlerine reddedilen parça olmadan uygulanıyor (yalnız `--dry-run`; birlikte KOŞULMADI).
Hiçbiri veri tabanı düzenini değiştirmiyor (göç yok). Tam test, e2e yığını ve Mutabakat Testi koşulmadı.

### ET-16) Eski müşteriye "+ Taksit Planı": borç müşterinin kayıt gününe yazılıyor
- BUGÜN (`et16.mjs`, `et16-bugun.txt`; ekran: ana oturumun s16'sı): 10.01.2026'da kayıtlı müşteriye 05.11.2026'da 6.000 Yeni Borç → defter `2026-01-10 +6.000`, Gelir Tablosu Ocak Brüt Satışlar 6.000, Kasım boş. Her ofiste olur (eski müşteriye her yeni iş); tutar yanlış aya ve yıla gider.
  5 Ocak 2027'de kilit yokken 35.000'in tamamı 2026'da, 2027 satışı 0. Yıl kilitliyken + Taksit Planı ve Toplu Taksitlendir 409 ile reddediliyor (neden: 10.01.2026 kilitli) → Ocak'ta eski müşteriye taksit açmak her seferinde tarihi elle değiştirmeyi ister, toplu ekranda tarih kutusu hiç yok.
- YOLLAR (bugün tarih nereden): tek kart Yeni Borç, Toplu (herkese aynı tutar), Excel'de tarih kolonu yoksa mevcut cari → carinin kayıt günü (YANLIŞ, üçü de borç yazar). Mevcut Borç ve Toplu / mevcut borç, stoktan taksitli satış → kartta carinin günü ama borç yazılmaz, borç kendi gününde (doğru). Taksitli fatura → fatura günü (doğru).
- NEDEN: `client/assets/hof-plans.js:643, 683`, `hof-accounts.js:2476`; sunucu `routes/plans.mjs:840-841` (planInput), `2363` (createForAccount), `2093-2094` (Excel). Kartın tek tarih alanı iki işe yarıyor: kişinin kayıt günü ve Yeni Borç'ta borcun defter günü.
- ÇÖZÜM (denendi, `et16-cozum.txt`, `ekran-cozum.txt`, `ekran-et16-form.png`): Yeni Borç'ta tarih bugün; ilk vade geçmişteyse o gün (vade borçtan önce olamaz, yoksa bugün kabul edilen giriş reddedilirdi). Mevcut Borç'ta carinin tarihi AYNEN. Kullanıcının yazdığı tarih ezilmez. Yeni Borç kartında kutunun ve kart penceresinin adı "Borç Tarihi" olur.
  Sonuç: üç yol da 05.11.2026'ya yazdı; Ocak 2027'de toplu 05.01.2027'ye yazdı, ret kalktı. Ekranda Mevcut ↔ Yeni Borç değişince tarih 10.01 ↔ 05.11.
  Küçük artık: 'Taksit Kartları' raporu ve liste PDF'inde kolon adı 'Kayıt' olarak kalır.
- ÇELİŞKİ DENETİMİ (eski kararlar AYNEN):
  2.0.6 (CHANGELOG.md:518): "Kişinin kaydedildiği gün kartta ve listede görünür. Programda yeni kart açarken bugünün tarihi hazır gelir, değiştirilebilir."
  2.0.12 (CHANGELOG.md:408): "Kişi bir kez kaydolur (müşteri şikâyeti). Müşteri "tahsilat girince kayıt tarihi değişiyor" dedi. Nedeni: taksit kartının kendi Kayıt Tarihi alanı cari seçilse de bugün geliyordu; toplu taksitlendirmede de kartlara bugün yazılıyordu. Carinin tarihi bozulmuyordu ama aynı kişi cari kartında eski tarihle, taksit kartında, Taksitler listesinde ve Taksit Kartları raporunda bugünle görünüyordu."
  Şikâyet GÖRÜNÜMDÜ (aynı kişi iki "Kayıt Tarihi"); borcun hangi aya yazıldığı konuşulmamış, Mevcut Borç seçeneği de yoktu (2.0.13'te geldi). Yeni çözüm şikâyeti geri getirir mi? Yalnız ad "Kayıt Tarihi" kalırsa evet; "Borç Tarihi" adı bunu önler. Karar 2.0.12 daralıyor → kullanıcıya iki karar yan yana sorulur.
- AYNI KODU KULLANANLAR: Gelir Tablosu / mizan / Ana Defter (kart maddesi), cari ekstre, Dönem Kilidi, devir (≤ 31 Aralık kart eski yıla gider), `period.dueDate`, tekrar düzenleme (planInput `previous` varsa eski kural), Tablodan Aktar (`plan-transfer.mjs:503`, kapalı; dokunulmadı).
- NASIL BOZULUR?: ilk vade geçmişte · tarihi elle yazıp sonra cari değiştirmek · Mevcut ↔ Yeni Borç geçişi · kilitli / devredilmiş yılda ilk vade · ay ve yıl sonu · Excel'de tarih kolonu olan / olmayan satır · dokunmadan kaydet.
- TESTLER: yeni `test/kart-borc-tarihi-258.test.mjs` (yedi yol × Kasım, 5 Ocak kilitli ve kilitsiz; "bütün kartlara bugün yaz" yanlış kodu Mevcut Borç satırında, "yalnız formu düzelt" toplu ve Excel satırında yakalanır) + ekran `senaryo-212`. BEKLENTİSİ DEĞİŞEN: `duzeltmeler-212` (5 testin 3'ü yeni kodda beklenen nedenle kırmızı: tek kart, toplu, Excel), `e2e/senaryo-212.mjs`. Yeşil: plans, plan-transfer (aşağıdaki koşu listesi).
- DEVREDİLMİŞ DOSYA: yeni girilen kartta hemen etkili. Yanlış güne yazılmış eski kart kendiliğinden düzelmez; yıl kilitli değilse kart › Düzenle'den tarih değiştirilir.
- BOYUT: orta; para çekirdeği (borcun günü). DOSYALAR: hof-plans.js, routes/plans.mjs, iki eski test, kılavuzda bir cümle.
- SORU: "Ocak'ta kaydettiğiniz müşteriye 5 Kasım'da 6.000 TL'lik yeni taksit açtınız. Program borcu ve satışı 5 Kasım'a değil 10 Ocak'a yazıyor; gelir tablosunda Ocak'ta görünüyor. (2.0.12'de 'müşterinin kayıt tarihi her yerde aynı görünsün' demiştiniz.)"
  A (ÖNERİ): Yeni borç bugüne yazılır, kutunun adı 'Borç Tarihi' olur; eski borcu taksitlendiren kartta müşterinin kayıt tarihi aynen kalır. Toplu taksit ve Excel de böyle.
  B: Tarih bugünkü gibi gelir, eski bir aya yazılacaksa program kaydederken sorar. C: Böyle kalsın; tarihi her seferinde siz değiştirirsiniz.
- SONUÇ: SORULUR.

### ET-06) Dönem kilitliyken iade alınmış kartta, YIL DEVRİNDEN SONRA fazla tahsilat sorusuz geçiyor
- BUGÜN (`et06.mjs`, `et06-ofis---y-netimi.txt`): 1 Ağustos 900 taksitli satış (3 × 300), 30 Eylül'e kilit, 5 Kasım'da 300 iade, yıl devri. Yeni yılda kart Kalan 600; form 900 öneriyor, 900 tahsilat 200 ile geçiyor, bakiye −300. Devredilmemiş ikizinde 409 "kalan 600".
  Tamamı iade edilmiş kartta (Kalan 0) form 900 öneriyor, 300 tahsilat geçiyor. Dört koşul birlikte gerekir: yıl içinde kilit + kilitli aydaki satış + kilitten sonra iade + devir. Kilit yoksa ya da devir yoksa sorun yok. Yani hata "kilitliyken" değil, kilit + DEVİR ile çıkıyor. Aylık kilit kullanan ofiste olur.
- NEDEN: kart kilitliyken küçülmez, iade payı "tutulur". Devirden sonra iade belgesi de arşive gider; `routes/invoices.mjs:2776` (archivedCardHeld) ve Mevcut Borç kartında `coverKeptClass` yalnız canlı dosyadaki iadelere bakar → pay 0, sınır (`plans.mjs:1613` roomOf) kartın tamamı. Kalan ise devrin geçmişinden doğru okunur.
- ÇÖZÜM (denendi, `et06-kopya.txt`): aynı iki işlev arşive ayrılmış iadeyi devrin sakladığı geçmişten de okur (`lib/devir/history.mjs`: pastCardHeld, pastCoverKept; +25 satır). 8 kurgunun 8'inde devirli = devirsiz: 900 → 409 "kalan 600", form 600, 600 → bakiye 0; tam iade, önceden 300 / 700 ödenmiş, yeni yılda ikinci iade dahil.
  Not: Mevcut Borç kartında "Fazlasını Avans Yaz" ile yazılan fazlanın bölünme kaydı arşiv belgesine yazılamaz; bu kol denenmedi.
- AYNI KODU KULLANANLAR: roomOf (kart tahsilatı, çek / senet, Silinenler'den geri yükleme), withHeld / withRoom (kart penceresi, tahsilat formu, kayıttaki Taksit Planı), Cari Listesi collectLeft (`accounts.mjs:347`), WhatsApp alıcı listesi, mobil tahsilat.
- NASIL BOZULUR?: ikinci devir · Devri Yenile (iade iptal edilir) · kilidin geri alınması · parası geri verilen iade (pay düşmez) · kart tam ödenmişken iade · iki iade, biri arşivde biri canlı.
- TESTLER: yeni `test/kilitli-iade-devir-siniri-258.test.mjs` (et06 kurguları, devirli ↔ ikiz; "sınırı görünen Kalan'dan al" yanlış kodu, cariden ayrıca alınan paralı kurguda ikizden ayrılır — bu satır eklenmeli). Komşu, yeşil: p1-devirli-253 (3), p1c-b259-devirli-253 (2), g1-tahsilat-siniri-253 (11), d4-tahsilat-formu-254 (17), banka-230-k8-cek (3). Koşulmalı: devir-gecmis-255, p1-motor-k8-253, p1f-tutulan-kart-hiz-253, devir-p5-ikinci-devir-253, mutabakat.
- ÇELİŞKİ DENETİMİ: 2.5.5 listesi:335 (H34) ve 2.5.6 listesi:404 (A33) bu durumun yalnız görünümünü bilinen sınır yazmış ("tahsilat formu ilk taksitte iadeyi düşmeden önerir"; bakiye, Kalan, Gecikmiş doğru); bakiyenin −300'e düştüğü bilinmiyordu. S118 = B, KS41-2 = B / KS42-1 = A ve "devirli = devirsiz" (S-KD3-3 = a) ile aynı yönde. Çelişki yok.
- DEVREDİLMİŞ DOSYA: 2.5.5–2.5.7 ile devredilmişte de güncellemeyle KENDİLİĞİNDEN düzelir (gereken bilgi göç 69'dan beri dosyada; v2.5.5 kodunda alan var — okundu, 2.5.5 dosyasıyla koşulmadı). Önceden alınmış fazla para müşterinin avansı olarak kalır.
- BOYUT: küçük; para çekirdeği sınırı. DOSYALAR: routes/invoices.mjs, lib/devir/history.mjs. 7. işin (devir) ajanına verilebilir.
- SORU: "900 TL'lik taksitli satıştan 300 TL'lik mal iade alındı, müşterinin kalan borcu 600. Eylül kapatılmıştı, sonra yıl devredildi. Ocak'ta tahsilat penceresi 900 öneriyor; 900 yazılırsa program sormadan alıyor ve müşteri 300 alacaklı görünüyor. Yıl devredilmemiş olsaydı program 'kalan 600' deyip durdururdu."
  A (ÖNERİ): Devirden sonra da 600 önerir, fazlasında durdurup sorar. B: Yalnız pencere 600 önersin, fazlası yine alınsın. C: Uç nokta, böyle kalsın.
- SONUÇ: SORULUR.

### ET-14) Silinen borç geri yüklenince araya giren iade kartı bozuyor
- BUGÜN (`et14.mjs`, `et14-bugun.txt`): stoktan 200 satış + 120 Borç Yaz, 320'lik kart 2 taksit. Borç silinir, 100'lük mal iadesi girilir, borç Silinenler'den geri alınır. 15 Aralık: bakiye 220 (doğru), Gecikmiş **160; hiç silinmeseydi 100**. TARAMADAKİ YÖN TERS: tarama "160 yerine 100" diyor; koşu iki kez tersini verdi (ana3 S14 de öyle).
  Üç taksitli kurguda kartın Kalan'ı da yanlış: bakiye 220, Kalan 200. İade faturasında da var (120 yerine 60 olmalı). Araya tahsilat ya da Alacak Yaz girince fark yok.
  Rastgele (`et14-rast.mjs`, tohum 1, 2, 3; 60 ikiz): Gecikmiş farkı 17, Kalan farkı 7. Günlük işte seyrek: yanlış silme + aynı arada iade + geri yükleme.
- NEDEN: `routes/plans.mjs:2549` regrowForDebt kartı silmenin kestiği taksitlerle büyütür; arada girilen iade ise küçülmüş karttan, yani sonraki taksitten kesmiştir ve o kesim olduğu yerde kalır.
- ÇÖZÜM (denendi, `et14-cozum.txt`): geri yüklemede silmeden sonra yazılmış iadelerin kesimi geri konur, borç büyütülür, iadeler aynı sırayla yeniden kesilir (stok iadesinin Düzelt'indeki yol: `stock.mjs:428, 442`; fatura iadesinde kayıtlı tutar kadar). 9 kurgu 9'u ikiziyle aynı. Rastgele 60 ikiz: Gecikmiş farkı 17 → 0, Kalan farkı 7 → 2; bozulan görülmedi.
  Kalan iki fark taksitlere bölünmemiş kısmı olan kartta; bu 1. ve 2. işin alanı (cutTargets `unsplit`) → önce kart-sayi birleşir, sonra bu iş onun üstünde yeniden koşulur.
- AYNI KODU KULLANANLAR: Silinenler › Geri Yükle (cari hareketi), stok iadesi Düzelt / Sil, iade faturası iptali (coverCuts / coverCutItems kaydı), borç sırası (`stock.return.cuts` izi), devir.
- NASIL BOZULUR?: iki iade · stok + fatura iadesi karışık sıra (kod önce faturaları, sonra stokları keser) · iade sonradan iptal edilir · iki kart · kısmî bölünmüş kart · iade kilitli dönemde · geri yükleme devirden sonra (arşivdeki iade yeniden kesilmez).
- TESTLER: yeni `test/borc-geri-yukle-iade-258.test.mjs` (kurgular + 100 ikizlik tohumlu dizi; "geri gelen tutarı son taksite yaz" yanlış kodu iki taksitli satırda, "iadeyi iki kez kes" yanlış kodu Kalan satırında yakalanır). Komşu, yeşil: kart-borc-iade-257 (54), silme-kaydi-257 (58), izt3-stok-iade-canli-250. Mutabakat ve güvenilirlik testleri koşulmalı.
- ÇELİŞKİ DENETİMİ: 2.5.7 A28 (silinen borç kartla birlikte döner), S238 = A (küçülmenin tersi aynı taksite), 2B-S3 = A (vadesi en önce gelenden) ile uyumlu; ikiz ilkesi (CLAUDE.md "geri alınan işlem hiç yapılmamış gibi") bunu ister.
- DEVREDİLMİŞ DOSYA: devirle ilgisi yok; önceden bozulmuş kart kendiliğinden düzelmez, kartta Otomatik Dağıt ile elle düzeltilir.
- BOYUT: orta (~50 satır, beş dosya: app, accounts, stock, invoices, plans); para çekirdeği. kart-sayi ile AYNI ajana, ondan sonra.
- SORU: "Müşterinin 120 TL'lik borcunu yanlışlıkla sildiniz, arada 100 TL'lik mal iadesi aldınız, sonra borcu geri yüklediniz. Toplam borç doğru (220) ama aralık taksiti 100 yerine 160 görünüyor; vadesi gelince müşteriden 60 fazla istenir."
  A (ÖNERİ): Geri yükleyince taksitler borç hiç silinmemiş gibi dönsün. B: Program geri yüklerken 'arada iade var, taksitleri kontrol edin' desin. C: Uç nokta, böyle kalsın.
- SONUÇ: SORULUR.

### ET-28) Çekte Taksite Say "Hayır" yapılıyor, bağ kalkmıyor
- BUGÜN (`et28.mjs`, `et28-bugun.txt`; ekranda `ekran-cek-bugun.txt`): müşterinin iki kartı var (A ilk vade 1 Aralık, B 1 Mart). 100'lük çek yanlışlıkla B'ye sayılmış. Düzenle › Hayır › Kaydet: "Evrak güncellendi" yazıyor, çek hâlâ B'de; 15 Aralık Gecikmiş 100. Bağ kalksa çek önce gelen A'yı kapatır, Gecikmiş 0. Tek kartta sayı farkı görünmez.
  AYNI KÖKTEN iki hata daha: karta sayılmış çekin carisi değiştirilince 400 "Seçilen taksit kartı bu cariye ait değil"; Kapatılacak Fatura seçilince 400 "Taksite Say'ı ya da Kapatılacak Fatura'yı seçin" — ekranda Hayır görünürken.
- NEDEN: `client/assets/hof-cheques.js:363` boş seçimi istekten siliyor; `routes/cheques.mjs` PUT eski kaydı gövdeyle birleştirdiği için eksik alan "değişmedi" sayılıyor. Sunucu boş değeri zaten doğru işliyor.
- ÇÖZÜM (denendi, `ekran-cek-cozum.txt`): seçim görünürken Hayır yapıldıysa ya da cari değiştiyse boş gönderilir; kart listede yoksa (kapalı, okunamadı) bağ olduğu gibi kalır (6 satır, yalnız ekran). Ekranda: Hayır → bağ kalktı (çekin kartı yok, karttan ödenen 100 → 0); dokunmadan kaydet → bağ durdu. Sunucuya boş gönderilince üç kurguda da 200 ve beklenen sayılar.
- AYNI KODU KULLANANLAR: yalnız çek / senet formu. Alttaki yol (revertEffects → applyEffects) cari, kart ve faturayı yeniden yazar.
- NASIL BOZULUR?: dokunmadan kaydet · çekin kartı kapatılmış, başka açık kart var · kartlar yüklenmeden Kaydet · tahsil / ciro edilmiş çek (alanlar kapalı) · kilitli ay (artık 409 söyler, önce sessizdi).
- TESTLER: yeni `test/e2e/senaryo-cek-taksit-bagi-258.mjs` (AKAN saatle — duran saatte iki kart aynı anda açılmış sayılıyor, sayı ayırt etmiyor; "her boşta '' gönder" yanlış kodu kapalı kart satırında yakalanır) + `test/ux18-cek-fatura-244` (19 yeşil), `banka-230-k8-cek` (3 yeşil), `devir-cek-taksit-255`.
- ÇELİŞKİ DENETİMİ: UX18 (2.4.4) Kapatılacak Fatura için aynı kuralı koymuş ("seçim görünüyorsa değeri gider"); Taksite Say'a uygulanmamış. Çelişki yok.
- DEVREDİLMİŞ DOSYA: devirle ilgisi yok; devredilmiş yılın çeki zaten değişmez.
- BOYUT: küçük, para çekirdeği değil. 3 / 4. iş ya da kart-ekran ajanına verilebilir.
- SORU: "100 TL'lik çeki yanlışlıkla müşterinin mart taksitli kartına saydınız. Çeki düzenleyip 'Taksite Say: Hayır' dediniz, program 'güncellendi' dedi ama çek o kartta kaldı; aralık taksiti 100 gecikmiş görünüyor."
  A (ÖNERİ): Hayır deyince bağ kalksın, çek müşterinin sıradaki borcunu kapatsın (burada gecikmiş 0). B: 'Hayır' seçilemesin; 'çeki silip yeniden girin' yazsın. C: Böyle kalsın.
- SONUÇ: SORULUR.

### ET-17) Mahsup Et taksitin sonundan, düğmesiz kapama başından düşüyor (KAPAMA KURALI — çözüm denenmedi)
- BUGÜN (`et17.mjs`, `et17-bugun.txt`): 900 satış, borç 3 × 300 karta bölünmüş (1 Aralık, 1 Ocak, 1 Şubat); aynı kişiden 300'lük mal alınmış. Hepsinde bakiye 600, Kalan 600.
  | Yol | Taksitlerin kalanı | Gecikmiş 5 Aralık | 5 Ocak | 5 Şubat |
  |---|---|---|---|---|
  | Alış girildi, düğmeye basılmadı | 0 / 300 / 300 | 0 | 300 | 600 |
  | Mahsup Et | 300 / 300 / 0 | 300 | 600 | 600 |
  | Cariden 300 tahsilat | 0 / 300 / 300 | 0 | 300 | 600 |
  | Alacak Yaz 300 | 0 / 300 / 300 | 0 | 300 | 600 |
  Taksitli faturanın kendi kartında Mahsup Et zaten kapalı (409); konu yalnız "Mevcut Borç" kartıdır.
- NEDEN: Mahsup Et alttaki faturayı kapatır; kart o faturadan 600 taşır, 300'lük eksik "para dışı kapanış" sayılıp son taksitten kırpılır (`lib/obligation-queue.mjs:986, 1643-1648`). Düğmesiz alış ise borç sırasına girer, vadesi en önce geleni kapatır.
- DAYANAK KARARLAR:
  Baştan: 2B-S3 = A (2.5.0-IS-LISTESI.md:1051) "kart küçülmesi … vadesi en önce gelen açık taksitten başlar"; 2B-S4 / S9 = A "gecikmiş tutar carinin net borcunu aşmaz (alış faturası düşülür) … faturaların Açık / Ödendi durumu yalnız Mahsup Et ile" (surucu4-kararlar.md:30).
  Sondan: kodda "EK-2B 32" ve "S101 = A" diye yazılı; ama EK-2B:54'ün 32. maddesi yönü soruya bırakmış (öneri: en önce gelen), S101 = A (2.5.0 listesi:872) yalnız AVANSLA kapanmış borcu anlatıyor. "Mahsup sondan düşer" diyen bir KULLANICI KARARI BULUNAMADI. BM-255-KART-MAHSUP (2.5.5 listesi:328-329) yalnız gösterimi düzeltmiş, sırayı bilerek değiştirmemiş.
- ŞIKLAR NEYİ DEĞİŞTİRİR: A → `prepay` kırpması, WhatsApp hatırlatması, Vade Takip, zil, devirle gelen kart, kâhin modeli; Mahsup Et'li eski kartlarda Gecikmiş güncellemeyle değişir (bakiye ve Kalan değişmez). Devredilmiş dosyada etkisi OKUNMADI. B → yalnız kılavuz ve düğme altına bir cümle. C → düğmesiz alış da sondan düşer: tahsilat ve Alacak Yaz'dan ayrılır, S9 = A'ya dokunur.
- TESTLER (A seçilirse): elle beklenen tablo (yukarıdaki dört yol × üç gün; tutarlar ayırt edici: eşit olmayan taksit, 250'lik alış), kâhin bakımı, bütün mutabakat testleri (ders 60), rastgele dizi (ders 64).
- BOYUT: orta / büyük, para çekirdeği. Kart-sayi ajanından SONRA, ayrı tur.
- SORU: "Müşteriye 900 TL'lik mal sattınız, üç taksit yaptınız (aralık, ocak, şubat). Ondan 300 TL'lik mal aldınız ve Mahsup Et'e bastınız. Program 300'ü ŞUBAT taksitinden düşüyor: 5 Ocak'ta 600 gecikmiş. Düğmeye basmasaydınız ARALIK taksitinden düşerdi: 5 Ocak'ta 300 gecikmiş. İkisinde de toplam borç 600."
  A (ÖNERİ): Mahsup Et de ilk taksitten düşsün. B: Uç nokta, böyle kalsın; düğmenin altında 'son taksitten düşer' yazsın. C: İkisi de son taksitten düşsün.
  Öneri nedeni: aynı 300 için tahsilat, Alacak Yaz ve düğmesiz kapama hep ilk taksitten düşüyor; yalnız Mahsup Et ayrılıyor ve malını vermiş müşteriye erken "gecikti" dedirtiyor.
- SONUÇ: SORULUR (yanıt BEKLENİR; ders 43).

## Koşulan komşu testler (dört çözümün birlikte olduğu kopyada)
`test-1.txt`, `test-2.txt`, `test-3.txt`: 14 dosya, 13'ü yeşil. Beklenen tek kırmızı: duzeltmeler-212 (5 / 2 yeşil; 2.0.12 beklentisi, ET-16).
