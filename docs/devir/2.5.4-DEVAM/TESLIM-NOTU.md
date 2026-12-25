# DestekOfis 2.5.4 — Teslim notu

24.12.2026. Bu dosya arşiv içindir; GitHub yayınına YÜKLENMEZ.

## DENENEN (son aday)

- Bütün birim ve API testleri, son kodda iki kez: UTC ile 8.639 / 8.639, İstanbul saatiyle 8.638 / 8.639. İkincideki tek kırmızı programdan değil: aynı makinede koşan iki test aynı iç kapıyı seçti;
  dosya tek başına yeniden koşuldu, 9 / 9.
- GitHub'da Linux ve Windows, Node 22 ve 24: dördünün her birinde 8.639 / 8.639, atlanan yok; ekran ve hesap modeli adımları 172 / 172 (93.946 denetim). CI #1202 (gönderilen kod) ve #1203
  (birleştirme isteği) bütün işleriyle yeşil; ana dalın koşusu #1204 (birleşim 71977e9ca) da bütün işleriyle yeşil, dört ortamda yine 8.639 / 8.639. Windows kurulumu üç koşu, üçü de yeşil (#99, #100, ana dalda #101).
- Ekran senaryoları bu makinede, müşterilerin bugünkü tarayıcı kuşağıyla (Chromium 158): GitHub'ın 162 adımının hepsi — 161 yeşil, 10.188 / 10.189 denetim; tek kırmızı e-Belge görünümünün
  örnek önizlemesi (BİLİNEN SINIR 15). GitHub'ın listesinde olmayan 24 senaryo: 22'si temiz; ikisi testin kendisinden kırmızı — biri
  arama kutusunun rengini yanlış anda ölçüyor (neden zorla üretildi; düzeltilmiş ölçümle 58 / 58), öbürü bu sürümün bilerek eklediği bir okumayı bilmiyor (düzeltilmiş beklentiyle 23 / 23).
- Uzun Doğrulama #6680, 27 iş: rastgele işlemli mutabakat ve güvenilirlik koşularının hepsi yeşil. Bir işin GitHub makinesiyle bağlantısı koptu; yalnız o iş bir kez yeniden koştu, yeşil. Tek kırmızı
  'Kâhin cari/evrak': 175.318 denetimin 17'si, 2.5.0'dan beri bilinen ve kabul edilen, Gider Ödemesi kuralını bekleyen kayıtlar (2.5.3'ün koşusuyla satır satır aynı); 2.5.5'te kapanır.
- Programı görmeden yazılmış hesap modelleri: cari, defter, tutar, muhasebe, maliyet, e-Belge ve mobil yazma, toplam 83.636 denetim, fark 0 (son kodda).
- Bağımsız muhasebe modeli ile programın uçtan uca karşılaştırması (278 senaryo × 2 saat dilimi; GitHub'ın listesinde yok): 28.346 / 29.354; tutmayan 264 satır 2.5.3'ün koşusuyla (240) tek tek
  karşılaştırıldı, program hatası çıkmadı — bilinen sınıflar ve modelin henüz işlemediği kullanıcı kararları (2.5.5'in model bakımında).
- 2.5.3'ün gerçek koduyla üretilip devredilmiş dosyalar 2.5.4'le açıldı; Devri Yenile, ikinci yıl devri, Devri Geri Al ve Dönem Kilidi'yle birlikte. (Gerçekte önceki sürümlerle hiç devir
  yapılmadı — kullanıcı, 23.12.2026; ilk gerçek devir bu sürümle olacak.)
- Yıl sonu devri, 440 rastgele müşteride aynı adımların hiç devredilmemiş ikiziyle ve 2.5.3'ün kendi devriyle yan yana: 2.5.3'ün doğru gösterdiği hiçbir sayı bozulmadı; Gecikmiş 176,
  bakiye 122, taksit dağılımı 163 okumada düzeldi.
- Dokunmadan kaydet: bütün düzenleme pencereleri dolu kayıtla açılıp hiçbir şey değiştirilmeden kaydedildi, veri tabanında hiçbir bilgi değişmedi (son kodda: fatura 523, para 1.216, genel 358 denetim);
  bilinen üç hâl — iade düzeltmesi, aynı gün sırası, yenilenen firma bilgisi — aşağıda 13. maddede.
- İki taksit kartlı müşteri: devredilmiş dosya ile hiç devredilmemiş ikizi gün gün karşılaştırıldı (19 rastgele seri, 4.380 müşteri-gün; bakiye, defter ve Mutabakat Testi farksız).
- Bağımsız kontroller: her paketin farkını ayrı gözle okuyan ve yayındaki 2.5.3 ile yan yana koşan yirmiye yakın kontrol; yeniden üretilen YÜKSEK ve ORTA bulgular bu sürümde kapatıldı
  ya da aşağıda BİLİNEN SINIR olarak yazıldı.
- Ekrandan günlük iş akışı (13 adım): Excel yükle → cari → taksitli fatura → tahsilat → şüpheli alacak → WhatsApp metni → görev → raporlar → Dönem Kilidi → KDV mahsubu → yıl sonu devri →
  yeni yılda tahsilat → Devri Yenile; her sayı elle hesapla karşılaştırıldı, ekran görüntülerine bakıldı: son kodda 46 / 46. Ayrıca Kasa'sı 31 Aralık'ta −700 olan şirkette devir, baştan sona ekrandan: 11 / 11.
- Hız: 100.000 hareketli dosyada 2.5.3 ile yan yana, son kodda: fark edilir yavaşlama yok. İlk ölçüm altı işlemde 2.5.4'ü yavaş gösterdi (ör. devir ön izlemesi
  18,5 → 23,9 sn); iki sürüm aynı dosyada sırayla dörder kez denendi ve ölçüm ters sırayla yinelendi: ön izleme 17,7 ↔ 17,8 sn, devredilmiş dosyanın açılışı 4,8 ↔ 4,8 sn, ölçüte (en az 1 sn ve %20)
  takılan adım 0. Ters sırada devrin uygulanması 54 → 59 sn, Devri Yenile Bitir 79 → 85 sn; Dönem Kilidi (ilk ölçüm) 44 → 47 sn.
  Son düzeltme turundan önceki kodda (5db41fe40) fark edilir yavaşlama yoktu; saniye: devir 53 → 51, Devri Yenile 76 → 76,
  Dönem Kilidi'ni koymak 41 → 40, kaldırmak 27 → 27.
- Güvenlik: yönetim sayfasının girişi ve veritabanı işlevleri, program sunucusunun yetki denetimleri; depoda gizli anahtar ya da parola kalıntısı taraması (bulunmadı).
- Mali müşavir gözüyle ve arayüz gözüyle son inceleme: bu sürümün getirdiği YÜKSEK ya da ORTA bulgu yok.
- Günlük işin TAMAMI (değişmeyen ekranlar dahil on başlık) dört yeni bağımsız gözle yürüdü: 62 rapor açıldı, ekran = PDF = Excel. YÜKSEK yok; bulunan 11 hatanın 10'u 2.5.3'te de var, biri bu
  sürümün getirdiği çok seyrek bir hâl (BİLİNEN SINIR 16); hepsi 2.5.5'te düzeltilecek.
- 2.5.3 verisi güncellenince: 11 cari, 16 fatura, 5 çek ve 4 kartta değişen sayı 0.

## DENENMEYEN

- Çok kullanıcı ve büyük ölçek: 30 eşzamanlı kullanıcı, 1.000.000 satır (planlı ayrı test).
- Gerçek WhatsApp: seçilen resimlerin gerçek sohbete yapıştırılması yalnız kullanıcının kendi denemesinde; canlı Ödeme Hatırlatma gönderimi, geç gelen teslim bildirimi.
- Canlı e-Fatura / e-Arşiv iptali; dövizli ve peşin bölümlü faturada Devri Yenile.
- 2.5.2 ile devredilmiş dosyada Devri Yenile (program reddeder, neden yazar); üçüncü ve sonraki devirler.
- İki şirketli kurulumda, iki taksit kartlı müşteride düzeltmeli Devri Yenile; Excel'den yüklenmiş taksit kartı; carisi olmayan kart.
- Dakikalarca süren gerçek kilit beklemesi (yalnız kurularak denendi).
- Yönetim sayfası ve Operatör Merkezi: Firefox, Safari, ekran okuyucu, gerçek telefon.
- Koyu görünüm, bağlantısı kesilmiş lisansla kart bilgileri; yalnız klavyeyle Sütunları Sırala dışındaki yeni pencereler.
- Günlük iş incelemesinde ekrandan yürünmeyenler (otomatik testleri var): toplu taksit, tevkifatlı satış, fiyat farkı, Nihai Tüketici, dövizli fatura, POS İadesi, Planlı İşlem, Vergi Ödemesi'nin
  düzeltilmesi, tablo kalemiyle dokunmadan kaydet, Devamı Olarak Ekle / Yeni Sayfada Aç; e-Belge ve Google Sheets'in canlı servisleri; Cari Ekstre'nin PDF / Excel içeriği satır satır (toplamı okundu).
- Yine yürünmeyenler: programı güncelleme ekranından kurma, kullanıcı silme ve parola sıfırlama, şirket sıfırlama / silme, 'Sadece Bakiyeyi Aktar' devri, ikinci şirkette devir, telefon ekranında ana sayfalar
  dışındaki pencereler. Banka ekstresi içe aktarmanın programda henüz yolu yok.

## BİLİNEN SINIRLAR

Ayrıntı: `docs/2.5.4-DEGISIKLIKLER.md` → Teslim notu.
1. Bu sürümde yok: Gider Ödemesi, mali müşavir incelemesinin kural değişiklikleri, Gelir Tablosu ve Bilanço ekranları.
2. Taksit kartının üstündeki Kalan, cariye yazılmış Alacak Yaz'ı düşmez; taksit satırları, tahsilat sınırı ve bakiye doğrudur.
3. Devirden sonra taksit kartı DEĞİŞTİRİLEN müşteride seyrek durumlar (kart seçilmeden alınmış ödeme bir taksiti kapatmışken kart ileri güne dağıtılırsa ödeme başka karta ya da faturaya
   geçmeyebilir): Gecikmiş ya da taksitlerin dağılımı farklı görünebilir; bakiye, şüpheli alacak ve defter doğrudur.
4. Aralık'ta "Hangi Taksite" ile sonraki bir taksite yazılmış tahsilat, devirden sonra en eski taksiti kapatmış görünür.
5. Dönem Kilidi varken iki taksit kartına da iade yazılıp kilit sonradan kaldırılırsa arada alınan tahsilat eski karttan düşülür; toplam borç aynıdır.
6. Şüpheli müşterinin geçen yıl faturasına, faturanın açığından fazla tahsilat bağlanmışsa devir durabilir; tahsilat ikiye bölünerek yazılır.
7. Para taksit kartı açılmadan önce alınmış ve kartın bir bölümü taksitlere bölünmemişse kart o bölüm kadar gecikmiş görünebilir (2.5.3'te de); kart taksitlere tam bölününce sorun kalmaz.
   Şüpheli alacağı olan müşteride Kayıt Tarihi, kapsadığı borçtan eskiye yazılmış Mevcut Borç kartında Gecikmiş devirden sonra fazla görünebilir. İkisinde de bakiye doğrudur.
8. İki yıl üst üste devirden sonra: faturanın numarası yerine "Borç Yaz" görünür, ikinci yılın iade sınırı birinci yılın iadesini görmez; 31.12.2027'de bankaya geçmemiş, geçen yılın faturasına
   bağlı POS tahsilatı devri durdurur (sonraki sürümde, Aralık 2027'den önce düzeltilir).
9. Yıl sonunda aynı carinin alışı ile satışı devirde netleşir (kararlaştırılmış tasarım).
10. Yurt dışı numara yalnız + ile yazılınca tanınır.
11. Devirli dosyada elle WhatsApp metnindeki kalem sayısı devirsizdekinden farklı olabilir (tutar ve vade aynı).
12. Dönem Kilidi büyük dosyada (100.000 hareket) 20–40 saniye sürer; ekran bekler ve sonucu yazar.
13. Fatura düzenlenirken: aynı gün kesilmiş aynı vadeli iki faturadan biri yeniden kaydedilince fatura seçilmeden alınmış ödeme öbür faturada görünebilir (toplam aynı). İadeyi Düzelt, sonradan
    tahsilat alınmış kartın açık taksitlerini yeniden bölebilir. İkisi de 2.5.3'te var, sonraki sürümde düzelir (kararlar S-255-12, S-255-11). Belgenin satıcı bilgisi bugünkü firma bilgisiyle yenilenir;
    böyle kalır (kullanıcı kararı S-255-13 = A).
14. Borcu girilmeden ödeme yapılmış "Diğer" türündeki cariye (ör. ev sahibi) Ödeme Hatırlatma gidebilir; sonraki sürümde düzelir (kullanıcı kararı S-255-6 = A).
15. Fatura › Entegratör Ayarları › Görünüm › Önizle güncel Chrome'da açılmaz ("XSLTProcessor is not defined"; aynı motoru kullanan Edge'de denenmedi): tarayıcı bu görüntüleme yöntemini 17 Kasım 2026'da kaldırdı
    (developer.chrome.com/docs/web-platform/deprecating-xslt). 2.5.3'te de böyledir. Yalnız örnek belgenin önizlemesidir; e-Fatura / e-Arşiv gönderimi, Resmî Görüntü, PDF ve kayıtlar etkilenmez.
16. İki taksit kartı ve iki şüpheli kaydı olan müşteride, ikinci kart yıl bitmeden Borçta Kalsın ile kapatılmış ve devirden sonra ilk kartın taksiti ileri alınmışsa Gecikmiş eksik görünebilir
    (örnek: 150 yerine 50). Bakiye doğrudur. O müşterinin şüpheli faturasına yeni yılda para bağlanırsa Alıcılar / Şüpheli Alacaklar ayrımı da şaşabilir (örnek: 50 TL; 2.5.3'ün devrinde bu ayrım daha
    çok şaşıyordu). Çok seyrek; bu sürüm getirdi, sonraki sürümde kendiliğinden düzelir.
17. Günlük iş incelemesinin 2.5.5'e bırakılan bulguları (hepsi 2.5.3'te de var): faturadaki + Tahsilat Ekle'de iki POS tanımlıysa POS seçilemez (cari kartından alın); aynı faturayı iki kişi aynı anda
    düzenlerse sonra kaydeden öncekinin değişikliğini siler; taksitli faturanın tutarı düzeltilince elle verilen vade ve notlar silinir; yanlış fiyatlı alış silinince ürünün Alış Fiyatı geri dönmez; yeni
    faturada tarih sonradan değişirse Vade Tarihi eski güne göre kalır; çekin düzeltilen vadesi cari satırında eski görünür; + Tahsilat › Çek / Senet'e yazılan tarih ve açıklama çek penceresine geçmez;
    Banka › Genel Bakış'ta POS komisyonu iki yerde sayılır (hesap bakiyesi doğru); kartın açılış gününden önceki ödemede formun cümlesi yanlıştır; Görevler'de kaydın adı yerine iç kod yazabilir.
18. Disk doluyken Devri Yenile başlamaz ama nedenini "beklenmeyen bir hata" diye yazar (gerçek dolu diskte denendi). Yıl Sonu Devri'nde zorunlu yedek yazılamazsa da aynı genel cümle çıkar. Veri değişmez:
    diskte yer açıp yeniden başlatın. Sonraki sürüm nedeni açık yazar.
19. Güncelleme kurulurken başka bir program tam o anda programın iç bağlantı noktasını kaparsa sağlam sürüm geri alınabilir (çok seyrek; önceki sürümlerde de). Program eski sürümle çalışmayı sürdürür;
    Yönetim'deki güncelleme kartında "Yine de Kur" ile kurulur.

## GÜNCELLEYİNCE DEĞİŞEBİLECEK SAYILAR (kayda dokunulmaz, yalnız hesap)

- Dönem Kilidi varken iade yazılmış Mevcut Borç kartının Gecikmiş tutarı kendiliğinden düzelir; carinin daha eski başka borcu varsa kartın Kalan'ı da değişir. Bakiye aynıdır.
- Raporlardaki Gecikmiş Borç sütunu artık vadesi geçmiş fatura ve borç kaydını da sayar; cari kartındaki sayıyla aynıdır.
- Ödeme Hatırlatma listesine yalnız faturası gecikmiş müşteriler de girer; tutar cari kartındaki Gecikmiş Borç'tur.

## BAŞ MİMAR KARARLARI (kullanıcıya gösterilir)

- + ile başlayan ama ülke kodu yazılmamış numara (ör. +500 111 22 33) Türk cebi sayılır; yurt dışı numara yalnız + ile tanınır.
- Excel'deki KAYIT ADI sütunu kart başlığını verir, Yeni Cari'nin adına dolmaz.
- Taksit kartının tahsilat formunda, kalan zaten doğru yazıyorsa ayrıca neden yazılmaz.
- "N kişiye bu dönem daha önce gönderildi" sayısına yalnız gönderilebilecek kişiler girer.
- Birleşik Rapor, Finans Raporları yetkisi ister; muhasebe yalnız yetkili olduğu şirketi görür.
- Devredilmiş dosyada borç sırası, şüpheli payın yeri ve Ocak tahsilatının bağı devredilmemiş dosyadaki gibi okunur (devirli = devirsiz).
- İptal edilmiş belge ve silinmiş çek / senet Devri Yenile'yi durdurmaz.
- Raporlardaki Geciken sütunu cari kartındaki Gecikmiş Borç ile aynı sayıdır.
- Veri tabanı sürüm numarası değişmez: 2.5.3 ile yapılmış devir güncellemeden sonra da yenilenebilir.
- 2.5.3 ile devredilmiş dosyada tahmin gerektiren kart payı tahmin edilmez; Devri Yenile düzeltir.
- Aynı gün vadeli borçların sırası belgenin kendi gününe göredir (onaylı kural: vade, belge tarihi, kayıt sırası).
- Faturada cari değiştirilince belgedeki alıcı adı, adresi ve vergi no'su da yeni cariden alınır; aynı caride belgede yazılı bilgi korunur.
- Fatura değiştirilmeden kaydedilince önceden kabul edilmiş çek vadesi ve çek no'su yeniden sorulmaz; yeni ya da değişen satır sorulur.
- Pasife alınmış banka hesabı ve POS, eski kaydın düzenleme penceresinde "Pasif" notuyla durur; yeni kayıtta sunulmaz.
- Fatura düzenlenince önceden seçilmiş vade korunur; vade ancak kullanıcı değiştirirse değişir.
