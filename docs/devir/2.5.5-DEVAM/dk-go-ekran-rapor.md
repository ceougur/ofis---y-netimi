HÜKÜM: YÜKSEK YOK; ORTA bulgu VAR (4 — hepsi formdaki / sorudaki cümle; para, veri tabanı ve defter her denemede doğru, Mutabakat Testi temiz).

# DAR KONTROL — Gider Ödemesi, ekran yarısı (fark t255-zemin..3b2a12b9a)
Betikler `docs/devir/2.5.5-DEVAM/dk-go-ekran/` (yollar kendi ağacıma göre mutlak); günlükler ve ekran görüntüleri `/root/destek-ortam/dk-go-ekran/`. Satır numaraları `client/assets/hof-accounts.js` (başka dosya adıyla yazılır).

## Bulgular
**B1 ORTA (E3 'kutuyu kaldırmanın sonucu önceden söylenir').** Tedarikçi, fatura 3.000, ödeme 1.000, sonra işaretli ödeme 8.000 (2.000 borca, 6.000 Kira). Düzelt → Gider Ödemesi kutusunu kaldır: bilgi satırı BOŞ,
form hiçbir şey söylemez; Kaydet → karşılık silinir, cari 0'dan 6.000 Borçlu'ya döner. Aynısı işaretli ödemeye Kapatılacak Fatura seçilince (kutu kaybolur, not boş, 900'lük karşılık silinir). a-gun A2, d-neden D4.
Yer: 1301. Eski kodda özellik yok. Öneri: işaretli kayıtta kutu kapalıyken ya da fatura seçiliyken "Kaydedince 6.000,00 TL gider karşılığı silinir; cari o kadar size borçlu görünür." (faturada ikinci yarı yazılmaz).

**B2 ORTA (E1).** Tedarikçiye 01.11 tarihli 3.000 borç; Ödeme 3.000, tarih 16.10, kutu işaretsiz. Formda iki ters cümle birlikte: "Bu ödeme açık bir borcu kapatmıyor … cari size borçlu (verilen avans) yazılır." ve "Bu ödeme
carinin vadesi en önce gelen açık borcundan … başlayarak kapatır". Kaydedince bakiye 0, takvimde avans yok → YENİ satır yanlış. Eski: yalnız ikinci (doğru) cümle. Kullanıcı yeni satıra uyup kutuyu işaretlerse borç açık kalır
(b-hiz B1: 20.10 faturası 3.000, 16.10 işaretli 12.000 → 12.000 gider, bakiye −3.000; ölçüm kuralı bilinen, yönlendiren cümle değil). b-hiz B6. Yer: 1296, 1587. Öneri: carinin bakiyesi alacaklıysa (fifo notu çıkıyorsa) işaretsiz satır yazılmaz.

**B3 ORTA (E4 'silme sorusu ne silineceğini doğru söyler').** Açık borç 3.000, işaretli ödeme 3.000 → karşılık satırı YOK (bildirim de "gider karşılığı yazılmadı" der). × → "… Gider karşılığı da birlikte silinir." a-gun A4.
Yer: 1925 `entry.expense ?` (server/routes/accounts.mjs:297 tutarı 0 olan nesneyi de verir). Öneri: `entry.expense?.amount > 0`.

**B4 ORTA, seyrek (E3, yanlış sayı).** Aynı ödemenin tutarı 2.000'e indirilir: satır "Ödemenin 3.000,00 TL'si açık borcu kapattı; kalan 0,00 TL gider karşılığıdır." 2.000'lik ödemenin 3.000'i olamaz; kayıt doğru (bakiye −1.000). a-gun A4.
Yer: 1302. Öneri: `Math.min(marked.open, amount)`; kalan 0 ise "tamamı açık borcu kapatır, gider karşılığı yazılmaz".

**DÜŞÜK**
- B5 (E5): Toplu yazımda yanıt düşüp ("Sunucuya ulaşılamadı") kullanıcı ikinci kalemi de seçerse her deneme "Bu istek daha önce farklı içerikle kaydedildi." der; ne yapacağı yazmaz, pencere kapatılıp açılmadıkça çıkılamaz. Çift kayıt YOK.
  c2 C3; yer 1475 (kimlik yalnız `expense-stale`'de yenilenir). Öneri: bu redde de liste ve kimlik yenilensin.
- B6 (E5): "kalanı değişti … Listeyi yenileyip yeniden deneyin" derken pencere listeyi zaten yenilemiştir; seçimler ve seçilen Gider Türleri sıfırlanır, hangi ödemenin değiştiği yazmaz. a-gun A6.
- B7 (E2, E3): Dokunmadan Kaydet'te bildirim "Hareket düzeltildi; 10.000,00 TL gider karşılığı yazıldı." — hiçbir şey yazılmadı. a-gun A2, d-neden D3; yer 1374.
- B8 (E3): Müşteri'ye dönmüş caride işaretli ödemenin Düzelt'i "Müşteriye ödeme iade ya da avans olarak yazılır." der; oysa kayıt gider karşılıklıdır ve tutar 1.200 yapılınca karşılık da 1.200 olur (yalnız bildirimde görünür). a-gun A5; yer 1327.
- B9 (E5): 2.5.4 ile devredilmiş dosyada avansın nedeni "Devirden önceki yıl; bu ödemenin karşılığı buradan yazılmaz." — ne yapılacağı yok, kalem zilde ve Vade Takip'te kalır (çekli kalemde yol yazılıdır). e-devir; server/lib/expense-payment.mjs:138.

## İddialar
- E1 KISMEN: görünürlük, klavyeyle yöntem gezme, fatura seç / kaldır, hızlı tarih + Enter doğru, gizli değer gitmiyor; B2 aykırı.
- E2 DOĞRU: 12.000 → 9.000 bildirimi, kart ve veri tabanı aynı; 1,2 sn geciken yanıtta çift tıklama + 2 Enter = 1 istek, 1 kayıt; düşen yanıtta yeniden Kaydet ikinci kez yazmadı.
- E3 KISMEN: kutu ve tür kayıttan; dokunmadan kaydet dört kayıt türünde bütün tablolarda yalnız iz + istek kimliği (ve düzeltme anı) yazdı; kilitli ve faturaya bağlı doğru; B1, B4, B7, B8 aykırı.
- E4 KISMEN: satır, Ödemeyi Aç, nedenler doğru; sil → geri yükle alan alan aynı; B3 aykırı.
- E5 KISMEN: kutular işaretsiz, toplam, tür, tarih, araya giren kullanıcı (0 yazım), 500 sınırı doğru; B5, B6, B9.
- E6 DOĞRU: zil, takvim, Vade Takip aynı ad ve tutar; süzgeç ekran = PDF = Excel; satır doğru cariyi açar. Anlık Durum yalnız toplam gösterir (gecikmiş borç içinde), kalem adı yok.
- E7 DOĞRU: yalnız Müşteri'de; Esc / Vazgeç yazılanları korur; soru bir kez; Borç ↔ Alacak çevirme ve boş nedenli kayıt doğru.
- E8 DOĞRU: çekte kutu yok, cümle var, tarih ve açıklama geçiyor; POS adı Excel'de de. Taksit Tahsilatı formu eskiyle birebir aynı (S118 satırına bu fark dokunmuyor).
- E9 DOĞRU (yetkisiz telefon kullanıcısı DENENMEDİ): telefonda 400 açık borç + 1.250 → 850 gider; eski telefon sayfası kutusuz kaydeder, kayıt avans kalır, hata yok.
- E10 DOĞRU: düğmeler Makbuz ile aynı (11px / 700 / 26 px); 1440 ve 1366'da taşma yok; 390'da cari kartının taşması eskiyle aynı (187 px); Tab sırası görsel sırayla aynı.
- E11 DOĞRU: aynı betik iki ağaçta; Tahsilat ve Taksit metin + alan olarak aynı, Borç Yaz'da yalnız yardım cümlesi değişti. Faturadan ödeme ekranda DENENMEDİ (hof-invoices.js farkta yok).

## (b) Senaryolar taklitsiz
- senaryo-gider-odemesi-255: çıkış 1, 72 geçti, 2 kaldı. SENARYO yanlış, program değil: 86 ve 87. satır `api.raw(...).body` okur, yardımcı `buffer` döner (test/helpers.mjs `raw`); adım 11 bunun ardılı.
  Yalnız bu iki satırı düzeltilmiş kopya: çıkış 0, 83 geçti. senaryo-alacak-nedeni-255: çıkış 0, 37 geçti.
## (d) İki senaryoyu geçen yanlış kod
B1–B9'un hepsi (iki senaryo bu kodla yeşil). Eksik denetimler: kutu kaldırılınca çıkan metin; karşılığı 0 olan ödemede silme sorusu; borç ödeme tarihinden sonrayken iki cümle; A'nın altına inen tutar; düşen yanıt; `expense-stale` yolu;
silinen ödemenin geri yüklenmesi; 2.5.4 ile devredilmiş dosyada avans.

## Karar çelişkisi (docs/2.*-IS-LISTESI.md, GECMIS-KARARLAR, plan ve C7B arandı)
Bir aykırılık: kullanıcının 28.11'de "önerin uygun" ile onayladığı 7 maddenin 2'ncisi (docs/2.5.1-IS-LISTESI.md:83, 150), AYNEN: "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa (aşan kısım için) görünür;
gerçek avans için işaretsiz bırakılabilir". Program kutuyu borç ödemenin tamamını karşılasa da gösterir (3.000 / 3.000). Bu maddeyi değiştiren bir karar bana verilen metinlerde yok; sonraki kararlar 2.5.5 listesindeyse bakılamadı (yasaklı).

## KULLANICIYA SORULMALI
1. Ev sahibinde "hep işaretli gelsin" açık, tür Kira. Bir kez depozito öderken kutuyu kaldırdınız (ya da bir kez Bakım ve Onarım seçtiniz): program bunu sessizce kalıcı yapıyor; gelecek ay kutu işaretsiz (ya da Bakım ve Onarım) geliyor (c2 C4; yer 1371).
   A (ÖNERİ): tek seferlik değişiklik hatırlananı bozmasın; yalnız "hep işaretli gelsin" kutusuna dokununca değişsin. B: bugünkü gibi son seçim hatırlansın.
2. Ödeme borcu aşmıyorsa (borç 3.000, ödeme 3.000) Gider Ödemesi kutusu: A (ÖNERİ): görünsün, altında "gider karşılığı yazılmaz" yazsın (bugünkü). B: 28.11 kararındaki gibi hiç görünmesin.

## SONRAKİ SÜRÜME
Takvim kartı avans için "Tahsil Edilecek" ve (ekran okuyucuya) "tahsilatı" der (hof-promises.js:148) · Vade Takip'teki "Seçilenlerin Karşılığını Yaz" düğmesinin yanında seçim yok, seçim açılan pencerede (hof-overview.js:529) ·
500'den çok kalemde Tümünü Seç yalnız uyarır, ilk 500'ü seçmez.
## DOĞRULANMADI
Yok.
## DENENMEYEN
Faturadan Ödeme Yap ekranı · Blokeli POS satırı · telefonda yetkisiz kullanıcı · muhasebe ve avukat rolü (personel masaüstünde denendi) · ikinci şirket · kredi kartıyla kayıt (yalnız form görünürlüğü) · Windows · gerçek telefon.
Çifti taşıma (S-KS35-4): ekranda carisi değişen Düzelt yolu görülmedi, sunucu tarafı denenmedi.
