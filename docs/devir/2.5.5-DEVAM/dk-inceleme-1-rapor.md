HÜKÜM: YÜKSEK / ORTA bulgu VAR — 1 YÜKSEK (N-1, veri; dar koşul), 3 ORTA (Ç-1, V-1, İ-1), 1 DÜŞÜK (D-1).
Fark 400441c28..8499a3f30. Betikler: dk-inceleme-1-betik/ (v, c, c2, k1, e, e4 → test/dk1/; dk1-e2, dk1-e3 → test/e2e/). Bütün koşular çıkış 0.

## Bulgular
### N-1 · YÜKSEK (veri) · K5'e aykırı — "İkisini Birlikte Kaydet"ten sonra başkasının notu sessizce silinebiliyor
Şartlar (4): başkası arada yazmış · yanıt pencereyi geç açıyor (0,9 sn gecikmede üretildi; gecikmesiz sunucuda pencere kutuya dönmeden açıldı, oluşmadı) · kullanıcı beklerken kutuya dönüp
yazmayı sürdürüyor · Birlikte'den sonra bir daha Notu Kaydet'e basıyor. Dört seyrek şart, ama veri kaybı olduğu için eleme dışı.
Adımlar: iki kişi "Temel"i görür → Veli "Temel +Veli yazısı" kaydeder → Ayşe "Temel +Ayşe" yazıp basar, " devamı" yazar → pencere → İkisini Birlikte Kaydet → kayıtlı
"Temel +Veli yazısı\nTemel +Ayşe", kutuda "Temel +Ayşe devamı" → Notu Kaydet → SORU YOK, kayıtlı "Temel +Ayşe devamı"; bildirim "Görüşme notu kaydedildi".
Neden: client/assets/hof-boot.js fillNoteBox kutu değişmişse hiçbir şey yazmaz; saveNote yine de birleşik metni ve öbür notu `known`a koyar, 409 gelince kullanıcıya sormadan yeniden gönderir.
Eski kod her durumda eziyordu (gerileme değil, düzeltme eksik). Öneri: kutu press.text ile BAŞLIYORSA öne `other\n` eklensin; hiç doldurulamıyorsa birleşik metin ve other `known`a girmesin.

### Ç-1 · ORTA · Ç eksik; yayındaki 2.5.4'e göre GERİLEME — aynı tutarlı, no'suz ikinci çek / senet karta tahsilat sayılmıyor
Şartlar (3): faturanın formunda karttan önce çek / senet var · sonra Mevcut Borç kartı açılmış · Düzenle ile aynı tür, aynı tutar, aynı (boş) no'lu ikincisi ekleniyor (senet sırasında olağan).
02.11 fatura 900 + 100'lük senet → 03.11 kart 800 → 27.11 ikinci 100'lük senet: bakiye 700; kart Tahsil Edilen 0 / Kalan 800. (2.5.4: 100 / 700; 400441c28: 0 / 800.) 110'luk senet doğru sayılıyor.
Neden: server/routes/invoices.mjs:1388 `keepers.cheque` bütün eski evrakı taşır; :3860 kimliksiz yeni satır, formda kimliğiyle duran eskiyle eşlenip onun anını alır.
Öneri: eşleme listesine yalnız kimliği gelen formda OLMAYAN eski evrak girsin.

### V-1 · ORTA · geçen yılın vergisi ödenip bittikten sonra da "Geçen yıldan devreden … türlere ayrılmadı" yazıyor
Şartlar (4; son ikisi her ay olur): dosya 2.5.4 ile devredilmiş · Devri Yenile yapılmamış · geçen yılın vergisi ödenmiş · yeni yılın KDV mahsubu kesilmiş.
V3 dosyası: 26.01'de 200 + 800 ödenir (toplam 0) → Ocak mahsubu 400 → toplam 400, unsplitMinor 400 → cümle "Geçen yıldan devreden 400 TL türlere ayrılmadı" (400 Ocak'ın KDV'si); 400'lük Muhtasar ödemesi
sorulmadan alınır (200), sonra Devri Yenile'de KDV 400 / Muhtasar −400 görünür. Toplam ve Mizan 360 doğru. (Sayı API'den; cümle hof-tax.js:47'den okundu, ekranda görülmedi.)
Neden: server/lib/tax-shares.mjs spreadUnsplit `left` yalnız stopaj açığını düşer, ödenen KDV'yi / Diğer'i düşmez; routes/tax.mjs:110 yalnız toplamla sınırlar.
Öneri: kalan devir = max(0, türsüz açılış − devirden sonra ödenen bütün 360), sonra toplamla sınırla.

### İ-1 · ORTA · iade alacağı yeni alışla kapanmışken sonraki avansta yanlış uyarı
Şartlar (3): alıştan iade · iade parası alınmayıp yeni alışa sayılmış (olağan) · sonra aynı cariye karşılıksız ödeme.
Alış 1.200, ödeme 1.200, iade 360, yeni alış 360, sonra 700 avans → "bu tutarın 360,00 TL kısmı iade alacağınız olabilir; öyleyse seçmeyin"; Tümünü Seç 700'ü seçmez. Gerçekte iade alacağı 0. Aynı kök:
iade açıkken sonradan verilen ayrı 500 avans da 360'lık uyarı alır (iki satırda aynı 360; ekranda görüldü). Yazma doğru, elle seçilebilir; uyarı ancak cariden 360 tahsil edilince kalkar.
Neden: server/lib/expense-payment.mjs returnDues yalnız gelen parayı düşer, ödemenin tarihine bakmaz. Öneri: uyarı yalnız son iade gününe kadar yapılmış ödemede çıksın.

### D-1 · DÜŞÜK · BİLİNEN SINIR önerisi — tarih düzeltilip HEMEN Kaydet'e basılınca işaret geri gelmeden pay'sız onay açılıyor
Şartlar (4): kutu işaretli · yanlış tarih payı 0'a düşürmüş · düzeltmeden sonra beklemeden Kaydet · onayda KDV payı yazmadığını fark etmemek. 6.500 değersiz, KDV payı 0 yazıldı (750 olacaktı). Çıkış: satır silinip yeniden yazılır.

## İddialar
- K1 DOĞRU: V1, V2 tuttu; devirli = devirsiz ayrıca Sadece Bakiyeyi Aktar, Ocak'ta ters çevrilen Aralık ödemesi, yeniden kesilen Aralık mahsubu, Kasa'dan Diğer Vergi. Mizan, yevmiye, KDV Özeti, Bilanço, Gelir Tablosu,
  Büyük Defter ve 2028 açılışı eski ↔ yeni bayt bayt aynı. V3 tuttu (800 / 200 ayrımı Devri Yenile'den sonra); kusuru V-1.
- K2 S-255-12 bozulmadı (Ç3: ilk Ödendi, ikinci Açık 1.000); eski kodun doğru verdiği kart / bakiye değişmedi. Değişen: yeni çek ekstrede faturanın yanında değil, sonradan eklendiği yerde (ara bakiye; son bakiye aynı). Ç1, Ç2 tuttu.
- K3 DOĞRU: 13 adımda (cari değişimi, çapraz değişim, tahsilat, iptal, iade, silme) + Mahsup Et'te liste = kart; 13 adımda ayrıca yeniden açılan program ve Açık Faturalar. Eski kodda L1 üretildi (1.000 / 500).
- K4 DOĞRU: P1 (577,25; Ziraat 9.422,75; kredi 11.500) ve T1 tuttu; D'nin işareti anlatıldığı gibi (kusur D-1).
- K5 YANLIŞ (N-1). N1 ve Vazgeç, kesik bağlantı, iki sekme, art arda iki basış, pencere açıkken üçüncü yazım, 12.000 karakterlik birleşim: kayıp yok, sonsuz istek yok.
- K6 DOĞRU: 7 gecikme (0–1.400 ms) × 2 yazım hızında miktar / fiyat kaybı yok; listeden "Bakır Boru 15 mm" doğru; kod yazılı satır, silinen satır, taslak, kesik ağ doğru. S1 = 66 / 10,5.
- K7 KISMEN: sayılar ve elle yazma aynı, İ1 tuttu; uyarı yanlış yerde de çıkıyor (İ-1).
- K8 DOĞRU: betiklerdeki dosyalarda Mutabakat Testi yeşil; Ç dosyalarında Mizan neti 0.
- T1 yeni testlerin geçirdiği yanlış kod: yukarıdaki dört bulgunun hepsi. Ç'de farklı tutarlı / numaralı çek, V'de ödendikten sonra yeni mahsup kesilmemesi, İ'de iadenin yalnız parayla kapanması, N'de kutunun pencereden önce değişmemesi.

## Karar çelişkisi
Anahtar sözcükle tarandı (GECMIS-KARARLAR, plan, C7B, 2.* iş listeleri; metinler baştan sona okunmadı): çelişen karar bulunmadı.
## İşleyiş
Ç: günlük işi bozmaz. S: ad sonradan yazılırsa KDV ürünün kartından gelir (listeden seçimle aynı); yanıt 0,9 sn gecikirken elle seçilen KDV %1, %10'a döndü — DÜŞÜK, kaydetmeden önce görünür.
## KULLANICIYA SORULMALI
Yok. (İ-1'in düzeltmesi yalnız uyarının yeri; N, S, İ'nin bekleyen sorusunu değiştirmez.)
## SONRAKİ SÜRÜME / BİLİNEN SINIR önerisi
- Karttan ÖNCEKİ çekin tutarı Düzenle ile 120 → 300: bakiye 600, kart Kalan 780. 400441c28'de de aynı; 2.5.4'te 600'dü, yani yayındakine göre gerileme. Çıkış: tutarı yükseltmek yerine 180'lik ikinci çek ekleyin.
## DOĞRULANMADI
- İki satırın adı art arda yazılıp ilk yanıt ikinciden geç gelirse Kaydet yalnız sonuncuyu bekler (form.pickPending tek değer): koddan okundu, üretilmedi.
## DENENMEDİ
V-1 cümlesinin ekranı; telefon ekranı; dövizli planlı işlem; Düzenle ekranında S; verilen çekin karşılıksızı; büyük veride hız; Windows. Ocak'ta iptal edilen Aralık faturasını program mahsup varken reddediyor (devirli hücresi oluşmadı).
