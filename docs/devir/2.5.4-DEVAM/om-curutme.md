# OM (Operatör Merkezi) tasarımı — çürütme

Yalnız okuma; program, test, tarayıcı, veritabanı KOŞULMADI, canlıya bakılmadı. Site kodu: /home/user/destekofis (a5ca5b4). Kısaltma: `admin` = web/assets/admin.js, `sql` = supabase/lisans.sql, `lic` = /root/destek-ortam/ana-yk/son4/server/lib/license.mjs. "Elle türetildi" = koddan izlendi, koşulup görülmedi.

## SONUÇ
"Yalnız ekran tarafında kalır" iddiası ŞARTLI doğru: bugünkü Özet yanıtıyla OLMAZ; ekran başka iki uçtan (`events` limit 1000, `installations`) beslenirse olur. Bu hâliyle yazılırsa en az dört yanlış çıkar: Geçmiş'te lisans işlemleri görünmez, silinmiş lisansın kaydı ekrandan kaybolur, yeni başlayan uyarı eski satırın altında gizlenir, bitecek lisanslı müşteri aranacaklar listesinden düşer.

## 1. Düzeltilmesi gerekenler (önem sırasıyla)

**D1. "Lisans işlemleri lisans kartındaki Geçmiş'te durur" — bugünkü kodla durmaz.** Geçmiş yalnız SON 40 kaydı ister (admin:738; sql:810-811). Taşınan lisansın 'durduruldu' kaydı lisans numarasıyla yazılır (sql:627) → 40 kayıttan sonra kartta yalnız 'durduruldu' kalır; 'oluşturuldu' / 'ayrıldı' satırları şimdi de görünmez. Yalnız gruplamak da yetmez: gruplanan zaten 40 satırdır.
  Düzeltme: Geçmiş de limit 1000 ister (sunucunun tavanı, sql:811), SONRA gruplar.

**D2. 'Lisans silindi' için sığınak yok.** Silinen lisansın kartı açılamaz (admin:959-962; satırda bağ da yok, admin:640) ve silme kaydında bilgisayar boştur (sql:949) → ofis kartında da çıkmaz. 'Hareketler' 2 ayla sınırlanınca silinen lisansın 'oluşturuldu' ve 'silindi' kayıtları EKRANDAN tamamen kalkar; tasarımın "silindi … Geçmiş'te durur" cümlesi yanlış.
  Düzeltme: cümle düzeltilir ve kullanıcıya söylenir ya da silinen lisansın kayıtları için ayrı bir görünüm istenir (karar).

**D3. Yeni bir olay eski satırın altında gizlenir.** Kural "aynı olay + ofis + bilgisayar TEK satır, İLK günün sırasında" diyor; ARA (boşluk) tanımı yok. Aynı bilgisayar ekimde bir kez, dün yeniden durdurulursa / reddedilirse satır ekimin sırasında kalır: Özet'in 12 satırında hiç görünmez (elle türetildi). Yeni uyarı operatörden saklanmış olur.
  Düzeltme: gruba üst sınır boşluk konur (ör. iki kayıt arası 7 günü aşarsa yeni satır). Süre baş mimar kararı; ofisin kapalı olduğu hafta sonu / bayram düşünülür.

**D4. Grup anahtarı eksik ve hangi olaylara uygulanacağı kapalı liste değil.**
  - Lisans numarası anahtarda yok: aynı bilgisayardan iki ayrı lisans taşınmışsa iki olay birleşir (servis de lisans başına ayrı yazıyor, sql:626).
  - 'Lisans reddedildi' üç AYRI cümledir: engelli / süresi dolmuş / başka bilgisayarda (admin:141; sql:540, 544, 548). Yalnız tür adıyla gruplamak yanlış cümle yazar → `detail.reason` anahtara girer.
  - "Aynı kural öbürlerinde de" genel yazılırsa 'Lisans bitişi değiştirildi: <tarih>' gibi işlemler (admin:142, 144) birleşir, tarih kaybolur → izinli tür listesi KAPALI yazılmalı.
  - Bilgisayarı boş kayıtlar (operatör girişi sql:733, altyapı uyarısı sql:1132) tek grupta toplanmamalı.
  - 'Ofis' anahtara girmemeli: kayıtta yok, okunurken bugünkü addan türetiliyor (sql:804).

**D5. "Kaç gün sürdüğü" sayısı kayıt sayısından çıkmaz.** 'Günde bir' sınırı yalnız durduruldu ve tanınmayan lisans için var (sql:626, 633). 'Lisans reddedildi' (sql:540-548) ve 'deneme yeniden istendi' (sql:522) SINIRSIZ yazılır: bir günde 5 kayıt "5 gün" görünür. Durduruldu'da da ofis kapalıyken kayıt oluşmaz (program 12 saatte bir sorar, lic:259).
  Düzeltme: "N kez · ilk … · son …" yazılır; "gün" isteniyorsa ayrı takvim günü sayılır ve öyle adlandırılır.

**D6. 'İlk tarih' ve sıra, pencere yüzünden yanlış olur.** Hareketler hem 2 ayla hem 500 kayıtla sınırlı (admin:1372; süzgeçte tarih yok, sql:808-811). 3 aydır süren durdurmada görünen ilk kayıt gerçek ilk değildir; pencere kaydıkça 'ilk gün' de her gün ileri kayar. Ayrıca İLK güne göre süzülürse hâlâ süren uyarı 2 ay sonra tümden kaybolur; SON güne göre süzülmeli.
  Düzeltme: ilk kayıt pencere kenarına dayanıyorsa "2 aydan uzun süredir" yazılır. Bu ihtiyaç OM-3 silmesiyle büyür: kayıt silinince gerçek ilk tarih hiç bulunamaz (OM-1 "Kayıt SİLİNMEZ" ↔ OM-3 "gürültü (durduruldu…) SİLİNİR": iki cümle çelişiyor).

**D7. Özet kutusu 12 satırı bugünkü yanıttan dolduramaz.** `overview.recent` sunucuda SON 12 ham kayıttır (sql:783); ekranda gruplayınca 1–2 satır kalabilir.
  Düzeltme: Özet `events` ucunu limit 1000 ile okur; Hareketler ile AYNI işlevi kullanır. Sunucunun Özet'ten bilerek çıkardığı beş tür (operatör giriş / çıkış, tanınmayan lisans, yinelenen deneme, yeniden girilen anahtar; sql:782) ekranda da çıkarılmalı, yoksa kutu yeni gürültüyle dolar. `ip` alanı bu uçta gelir (sql:803), Özet'inkinde gelmez.

**D8. Hareketler'in süzgeç sayıları 'son 2 ay' olmayabilir.** Sayılar gelen 500 kayıttan hesaplanır (admin:1372, 1376); 2 ayda 500'ü aşarsa eksik gösterir ve uyarı vermez. Sunucu en çok 1000 verir; sayfalama / tarih parametresi YOK.
  Düzeltme: limit 1000; 1000 geldiyse ve en eskisi hâlâ 2 aydan yeniyse ekranda "son 1000 kayıt" yazılır. Tam doğruluk ancak veritabanı değişikliğiyle (ayrı onay). AYRICA: sayaç gruplu satırı mı ham kaydı mı sayıyor yazılmamış; ham sayılırsa 'Uyarılar 60' altında 3 satır çıkar (ders 11).

**D9. 'Aranması gerekenler' eki lisanslı müşteriyi gizler.** Kutu yalnız denemeleri değil, lisansı 30 gün içinde biten ve biten ofisleri de listeler (sql:770-773). Lisansta telefon / e-posta zorunlu değil (yalnız müşteri adı, sql:825). Kutu KURULUM kaydını okur, lisanstaki telefona bakmaz (sql:767; Kullananlar listesi bakıyor, sql:373-376): kişisel bilgisi silinmiş kurulumda (sql:1042) lisansta telefon dursa bile boş görünür. Kural yazıldığı gibi uygulanırsa bitecek lisans yalnız bir sayıya iner.
  Düzeltme: gizleme YALNIZ deneme türlerine (`trial_ending`, `trial_expired`) uygulanır; lisanslılar her zaman satır olarak durur.

**D10. "Ofis sonradan bilgi yazarsa kendiliğinden geri gelir" — programdan olmaz.** Pencere yalnız deneme SÜRERKEN açılır (lic:568 `state !== "trial"` → sormaz); bilgiyi gönderen tek ekran budur (client/assets/hof-license.js:110). Düzenli doğrulama ofis bilgisi göndermez (lic:482), yeniden istenen deneme kayıtlı alanları değiştirmez (sql:509-512). Gizlenen ofis ancak operatör elle yazarsa, lisans verilirse ya da deneme uzatılırsa döner (admin:792-797 listeyi yeniden okur → bu yollar çalışır).
  Düzeltme: cümle böyle yazılır. S-OM-BILGI A'daki "yazılana kadar 3 günde bir" de yalnız deneme süresince geçerlidir; sorarken söylenmeli.

**D11. 2 ay hesabı tanımsız; hazır `addMonths` yanlış.** `setMonth` taşar ve tarayıcının saat dilimini kullanır (admin:74-78): 31 Aralık + 2 ay → 3 Mart; 30 Nisan − 2 ay → 2 Mart (elle türetildi). 'Bitiş + 2 ay' ile 'bugün − 2 ay' farklı gün verir. Bitişin saati de var (sql:503 başlangıç saati; uzatmada 23:59:59, admin:71).
  Düzeltme: tek kural yazılır: İstanbul takvim günü, bitiş + 2 ay, ay sonu taşarsa ayın SON günü; OM-2 ve OM-3 aynı yardımcıyı kullanır.

**D12. Özet'te iki kaynak karışır.** 'Programı kullanan' ve 'Denemesi biten' ekranda hesaplanınca `installations` gerekir; o liste önbellekli (admin:344-347), Özet ise her açılışta tazedir (admin:648) → kutular birbirini tutmayabilir. Alt satır 'son 7 günde bağlanan' sunucudan, gizlenenleri de sayar (sql:754): "5 kullanan · 7'si son 7 günde bağlandı" çıkabilir.
  Düzeltme: Özet listeyi zorla tazeler; 7 gün sayısı da aynı (gizlenenler hariç) listeden hesaplanır.

**D13. 'Sürüm 9.0.0' özel kuralı gereksiz ve bilgisi yanlış.** Kayıt 'iki, Ekim'de' değil: ÜÇ kayıt, biri 30.09 (GECMIS-KARARLAR.md:1780-1781). 30 günlük denemeyle genel kural onları en geç 30.12.2026, 11.01 ve 14.01.2027'de zaten kaldırır (elle türetildi; deneme bitişleri canlıda okunmadı). 15.10 kararı "3 kayıt DURUR; basit işler için kod tabanına dokunmayalım" idi (aynı yer, 1784-1786). GitHub'dan gelen kayıtların hepsi de 9.0.0 yazmıyor (2.0.12 ve 2.4.5: satır 2316 ve devamı).
  Düzeltme: özel kural yazılmaz.

**D14. OM-3 silme listesi eksik.** Ne 'işlem' ne 'gürültü' listesinde olanlar: lisans reddedildi, yeniden girildi, ulaştı, internetsiz kod, mobil sınır, bilgi düzenlendi; bütün deneme işlemleri (başladı, uzatıldı, engellendi); firma bilgisi bırakıldı; kişisel bilgiler silindi; altyapı uyarısı / kota; parola değişti (admin:128-160). Liste kapalı yazılmalı; 'kişisel bilgiler silindi' KORUNMALI (talebin yerine getirildiğinin tek hareket kaydı, sql:1048).
  Ayrıca bir kerelik silme 'tutulmasın'ı karşılamaz: servis yazmayı sürdürür, depoda düzenli silme işi yok.

**D15. "Tek okuyan: Geçmiş kutusu" yanlış.** Hareket tablosunu okuyanlar: Özet kutusu (sql:775-783), Hareketler + Geçmiş (sql:799-812), sıklık sınırları (489, 529, 613, 626, 633), giriş kilidi (727), altyapı uyarısı (1130), Supabase kartındaki 'N hareket' (1153), kişisel bilgi silme (1047, günceller). Silme sonrası yalnız 'N hareket' küçülür.

## 2. Atlanan komşular (arama: `data-act`, `closest(`, `eventRow`, `api("events"`, `lisans.events`, `setMonth`, `state.search`)
- **Pencerede düğme çalışmaz:** `data-act` dinleyicisi yalnız `#content`'te (admin:593-608); Geçmiş penceresi (admin.html `#modal`) onun DIŞINDA. 'Günleri Göster' aynı kalıpla yazılırsa Geçmiş'te ölü düğme olur (bugün ofis adı düğmesi de orada ölü).
- **Klavye:** listeler `innerHTML` ile yeniden basılıyor (admin:716, 1381); aç / kapa böyle yapılırsa odak kaybolur. En küçük çözüm `<details><summary>`: betiksiz, klavyeyle açılır, pencerede de çalışır, güvenlik başlığına (vercel.json, script-src 'self') uyar.
- **Telefon:** `.link-btn` dolgusuz (admin.css:74), dokunma alanı bir yazı satırı kadar; yeni iki denetime dolgu verilmeli. Satır dizilişi dar ekranda hazır (admin.css:310).
- **Arama + sekme:** arama seçili sekmenin İÇİNDE yapılır (admin:715). Gizlenenler `items`'tan baştan çıkarılırsa kurulum koduyla bulunmaz; 'Denemede' sekmesindeyken hiç bulunmaz. Gizleme yalnız arama BOŞKEN uygulanmalı.
- **Boş liste cümlesi:** hepsi gizliyse arama yokken "Aramaya uyan kayıt yok" yazar (admin:718).
- **Kart açma:** `openInstallation` listenin tamamında arar (admin:747). `state.installations` süzülmüş saklanırsa gizlenen ofisin kartı Hareketler'den ve Özet'ten "Kayıt bulunamadı" der → süzme yalnız gösterimde.
- **'Kişisel bilgileri sil':** dört alan boşalır (sql:1042) → denemesi 2 aydan eski ofis o an listeden kaybolur; beklenen davranış olarak yazılmalı.
- **Not alanı:** operatörün yazdığı not (sql:993) kurala girmiyor: "aradım, ocakta dönecek" notlu ofis de gizlenir. Kişisel bilgi silme de not yazdığı için (sql:1043) 'not doluysa göster' o metni ayırmalı. Karar gerekir.
- **'Engelli' kutusu ↔ sekmesi** bugün de tutmuyor: kutu yalnız engelliyi sayar (sql:760), sekme lisansı biteni ve lisanssızı da (admin:191). "Özet kutusu = sekme sayısı" hücresi iki kutuyla sınırlı yazılmalı.
- **Altyapı uyarısı** da tekrar eder (ölçü başına günde bir, sql:1130) ve Özet kutusuna girer; bilgisayarı boş, yüzdesi her gün farklı. Tasarımın listesinde yok.
- **Test düzeni yok:** site deposunda admin.js'i okuyan tek test yok; iş akışı (.github) ve package.json yok; admin.js dışa bir şey vermeyen kapalı blok (admin:4). Kural işlevleri ayrı dosyaya alınmadan ya da tarayıcı saati + taklit uç kurulmadan 2 ay hücreleri denenemez.

## 3. Kabul hücreleri
| Hücre | Değerlendirme |
|---|---|
| 10 günlük kayıt → 'sayı 10' | Kayıt ile günü ayırmıyor. Aynı günde 3 ret + iki gün boşluk içeren veriyle yazılmalı |
| İki ayrı bilgisayar → iki satır | Ayırt edici. Eklenmeli: aynı bilgisayar iki lisans; aynı bilgisayar iki ret nedeni; iki 'bitiş değiştirildi' birleşmez |
| 2 ay ± 1 gün | 60 gün sayan yanlış kodu ancak 61–62 günlük aralıkta düşürür (ör. bitiş 1 Temmuz); şubat geçen aralıkta 59 günlük sınır. Tarihler sabit yazılmalı |
| 'ayın 31'i' | Beklenen gün yazılmamış; D11 kararından sonra: bitiş 31 Aralık → hangi gün kalkar |
| Sekme = satır | 'Göster' açıkken ve arama yazılıyken beklenen yazılmamış; Hareketler'de ham mı gruplu mu belirsiz |
| Eski 'Lisans oluşturuldu' Geçmiş'te | Az veriyle bugünkü kodu geçirir. Üstüne 41+ 'durduruldu' konmalı (D1 burada düşer) |
| 2 ay − 1 gün önceki hareket var | Az veriyle geçer; üstüne 500+ hareket konmalı (D8) |
EKSİK: aralıklı yeniden başlama (D3); 2 aydan uzun süren uyarı (D6); 12 ham kayıt aynıyken Özet 12 farklı satır (D7); silinen lisans (D2); lisansı bitecek, telefonsuz müşteri aranacaklarda durur (D9); gizli ofis kurulum koduyla her sekmede bulunur; gizli ofise bilgi yazınca / lisans verince / deneme uzatınca geri gelir; Geçmiş penceresinde ve klavyeyle aç / kapa; tarayıcı saat dilimi İstanbul değilken aynı sonuç.

## 4. Çürütülemeyenler
- Durduruldu'nun nedeni: lisans + bilgisayar başına 1 gün sınırı (sql:624-628), Özet son 12 (sql:783).
- Hiçbir KURAL 1 günden eski harekete bakmıyor (sql:490, 530, 614, 626, 633, 727, 1130); taşıma bilgisi ayrı tabloda (sql:72-79, 625, 704). Harekete bağlı yabancı anahtar yok (sql:81-90) → silme lisansları bozmaz.
- Deneme hakkı kurulum kodunda (sql:28, 40, 487-515); satır silinirse yeni deneme verilir. (Aynı satıra bağlı e-Belge sayıları da silinirdi, sql:111.)
- Lisansı olan ofis 'Denemesi bitti' olmaz (sql:340-346); dört alan lisanstan da dolar (sql:373-376).
- Kullananlar'ın sekme sayıları ve satırları ekranda, TAM listeden hesaplanır (sql:786-791 sınırsız; admin:685, 715) → OM-2 ekranda yapılabilir.
- KVKK / gizlilik: sayı içeren çelişki yok. kvkk.html:94 süre vermiyor ("amacın gerektirdiği süre"); kvkk.html:74 'bir kez deneme' amacını yazıyor. gizlilik.html:93'teki 30 gün mobil cihaz kaydı içindir. Gizlenen satırda son IP kalır (sql:39): süresiz tutmak "süre sonunda silinir" cümlesiyle ancak bu amaçla savunulur.
- En küçük yol: veritabanına dokunmadan `events` limit 1000 (Özet, Hareketler, Geçmiş) + tek gruplama işlevi + tek 2 ay işlevi + yalnız gösterimde süzme. Daha darı (yalnız Özet'te durduruldu'yu elemek) 12 satırı dolduramaz.

## 5. GÖSTERİLEMEDİ / OKUNMADI
- Canlıdaki kayıt sayısı (500 / 1000 sınırına uzaklık) ve deneme bitişleri; canlı veritabanı işlevlerinin depodaki dosyayla aynı olduğu.
- 9.0.0 satırlarının bugün iki mi üç mü göründüğü (canlı / ekran görüntüsü açılmadı).
- 1000 kayıtlık yanıtın süresi ve veri aktarım kotasına etkisi (ölçülmedi).
- Dokunma alanı ve klavye bulguları koddan okundu, tarayıcıda denenmedi.

## ÖNERİ (kapsam dışı)
- Geçmiş penceresindeki ölü ofis adı düğmesi düz yazıya çevrilebilir.
- Aranması gerekenler 100 satır sınırını sırasız uyguluyor (sql:774); 100'ü aşınca hangileri geleceği belirsiz.
