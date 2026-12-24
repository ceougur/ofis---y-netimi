YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK (gerileme), 1 ORTA (yanlış cümle). İncelenen a3a095fce, önceki 84b0e6e35. Betikler ve ham çıktı /root/destek-ortam/dk-gider-2 (hucre, hucre2, fuzz, devir, ekran, hiz .mjs; is1–is7, devir2 .log).

## B-1 · YÜKSEK · GERİLEME · S-PG-3'e ve BAŞ MİMAR YORUMU (d)'ye bağlı
Bakiyesi 0 ya da bize borçlu caride, çoktan kapanmış borç "açık borç" sayılıyor: kira kutusu görünmüyor, gider yazılmıyor, kişi bize borçlu görünüyor, kapanmış / iade edilmiş belge yeniden açılıyor.
KAÇ ŞART (2): (1) caride birbirini kapatmış iki karşı kayıt (Borç Yaz ↔ Alacak Yaz; Mahsup Et yapılmamış satış ↔ alış; açılış borcumuz ↔ satış; satış ↔ kendi iadesi) · (2) o cariye gider ödemesi.
En küçük örnek: "Diğer" cari · 01.09 Borç Yaz 5.000 · 05.09 Alacak Yaz 5.000 (bakiye 0, Vade Takip boş) · Ödeme 3.000, kira.
| Durum | Önceki kod | Yeni kod |
|---|---|---|
| Borç Yaz 5.000 ↔ Alacak Yaz 5.000, kira 3.000 | kutu var, gider 3.000, bakiye 0 | kutu YOK, gider 0, bakiye +3.000, Vade Takip "Tahsil Edilecek Borç 3.000" |
| aynı, ödeme 8.000 | gider 8.000, bakiye 0 | gider 3.000, bakiye +5.000 |
| satış 5.000, tamamı iade; kira 3.000 | gider 3.000, bakiye 0 | kutu YOK, gider 0, +3.000; iade edilmiş fatura 3.000 açık |
| satış 10.000, 4.000 iade; kira 3.000 | gider 3.000, bakiye +6.000 | kutu YOK, gider 0, +9.000; fatura kalanı 6.000 → 9.000 |
| satış 8.000, alış 5.000; kira 3.000 | gider 3.000, bakiye +3.000 | kutu YOK, gider 0, +6.000 |
| tedarikçi satış 10.000 ↔ alış 10.000; beş ay 3.000 | gider 15.000, bakiye 0 | gider 5.000, bakiye +10.000 (ilk üç ay kutu yok) |
| satış 10.000, 6.000 tahsil, tamamı iade; ödeme 12.000 | gider 12.000, bakiye −6.000 (yanlış) | gider 2.000, bakiye +4.000 (yanlış; doğrusu 6.000 ve 0) |
Ekrandan da görüldü (ekran.mjs, iki kod): yeni kodda kutu görünmüyor, bildirim "Ödeme kaydedildi. Bakiye ₺3.000,00 Borçlu". Mahsup Et yapılmış satış ↔ alış etkilenmiyor (gider 3.000).
Neden: server/lib/expense-payment.mjs payableAt, sınırsız ölçüm satırının NELERİ kapatacağını okuyor. O satır (a) obligation-queue.mjs unnet ile eski netleşmeyi geri açıyor, (b) implicitRefunds'ın son döngüsünde borç kapatmış iadenin "geri ödemesi" sayılıyor. Kutu hof-accounts.js `covered` ile gizleniyor.
En küçük düzeltme (ayrı kopyada sınandı): açık borç, carinin o günkü NET borcunu aşmasın — payableAt'ta open = min(open, max(0, alacak − borç)), markableOf'ta aynı sınır. Tablodaki yedi durum doğru çıktı (son satır 6.000 / 0); hücre 1, 4, 5, 6 değişmedi;
  ikizler tohum 1 ve 2 farksız, Mutabakat yeşil. YALNIZ hücre 2 ve 3 değişir: gider 2.000 yerine 7.000, bakiye 0. Yalnız unnet'i kapatmak yetmiyor (iadeli durumlar kalıyor); implicitRefunds'ı da kapatmak hücre 4'ü (bağsız) bozuyor.

## B-2 · ORTA · G5 (Düzelt cümlesi ↔ kayıt)
KAÇ ŞART (4): cariden alınmış para · onu aşan kutusuz ödeme · ödemeden sonraki tarihte borç · kutunun sonradan işaretlenmesi.
01.09 Tahsilat 10.000 · 16.09 kutusuz Ödeme 12.000 · 20.09 Alacak Yaz 3.000 · Düzelt → kutu. Cümle: "10.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 10.000,00 TL borcunuz olarak kalır". Kayıttan sonra alınan 8.000, açık borç 3.000 (cümleye göre 10.000 ve 1.000).
Toplam bakiye −11.000 ikisinde de. Sonraki 20.000 kutulu ödemede gider 17.000 (cümleye göre 19.000). Sayılar önceki kodda da aynı; yeni olan cümlenin tutar söylemesi. Yer: markableOf tam tutarla ölçüyor; kayıttan sonra ödeme sırada yalnız 2.000 ile duruyor ve ödeme gününde borç olmadığı için alınan parayı kapatıyor.
En küçük düzeltme: bu durumda cümle alınan parayı söylemesin. Sayı düzeltmesi sonraki sürüme (dört şart; ana oturum BİLİNEN SINIR sayabilir, ama sonraki ayın gideri 2.000 eksik).

## İddialar
G1 DOĞRULANDI: kutusuz rastgele diziler, tohum 11 ve 12, 45'er cari, 462 istek: bakiye, Gecikmiş, fatura kalanları, taksitler, Vade Takip, Kapatılacak Fatura, Açık Faturalar, Alacak Yaşlandırma, taksit raporları 0 fark. Nakit Akışı karşılaştırılmadı.
G2 eşitlik DOĞRULANDI (tohum 1 ve 2, 70 cari × 2 yol, 1.276 istek, 0 fark; alınan para, Alacak Yaz, alış ve kutulu ödemeden oluşan carilerde elle kuralla da aynı); iki yolun ortak sayısı B-1'de YANLIŞ.
G3 DOĞRULANDI (aynı koşular: tutar, tarih, sil / geri yükle, borç silme; Mutabakat yeşil, kalanlar toplamı = bakiye). Cari değiştirme, Karşılığını Yaz, borç iptali denenmedi.
G4 DOĞRULANDI: 11 hücre devirli = devredilmemiş (gider, bakiye, açık borç), Devri Yenile (değişikliksiz) sonrası AYNI. Bir hücrede yalnız Vade Takip dökümü ayrıştı; betiğimin süzgecinden olabilir → DOĞRULANMADI.
G5 yeni ödemede form = kayıt ve ön okuma = kayıt (bütün ikizler); cümle için B-2. Hızlı yazım / geç yanıt tarayıcıda denenmedi, yalnız kod okundu.
G6 DOĞRULANDI: her koşunun sonunda Mutabakat Testi yeşil. Gider hesabının kodu ve Mizan ayrıca okunmadı.
H bulgu yok: 1.366 (önceki) / 1.481 (yeni) hareketli cari (süre sınırı 2.000'e yetmedi), ms: kart 91 / 60, open-payable 38 / 41, kutulu kayıt 158 / 155, sonradan işaret 339 / 274. Yük 4,1–4,8: ölçüm yalnız "saniye düzeyinde fark yok" der.
T1 EKSİK: yeni testlerde bakiyesi 0 ya da bize borçlu, geçmişi netleşmiş cari yok; tek karşı yönlü hücre (9) net borçlu. B-1'li kod bu yüzden yeşil. Eklenecek: tablonun 1., 3., 5. ve 7. satırı.

## Karar çelişkisi: VAR (B-1)
S-PG-3 = A: "önce açık borç kapanır, kalan karşılık olur". 2.5.2-IS-LISTESI satır 172 (2): "yalnız carinin bizim borcumuz olan açık kalemi yoksa ya da tutar onu aşıyorsa (aşan kısım için) görünür". Kılavuz: "kutu da ancak ödeme borcunuzu aşınca görünür". Bakiye 0'ken kutu gizleniyor.
S95 = A (artan ödeme eski netleşmeyi geri açar) kutusuz ödeme için verilmiş; Gider Ödemesi'nde artan kısım zaten giderdir.
İŞLEYİŞ SÜZGECİ: bozulan günlük iş, mal alıp sattığımız ya da iade yaptığımız kişiye kira / nakliye / maaş ödemek.

## KULLANICIYA SORULMALI (ders 43; hücre 2 ve 3'ün beklenen sayısı değişir)
Bir tedarikçiye 5.000'lik mal sattınız, ondan 8.000'lik mal aldınız; aranızda 3.000 borcunuz var. Ona 10.000 ödeyip "Gider Ödemesi"ni işaretlediniz.
A (ÖNERİ): önce aradaki 3.000 kapanır, 7.000 gider yazılır, hesap sıfırlanır. Hesabınız zaten sıfırsa ödemenin tamamı giderdir.
B (bugünkü aday): 8.000'lik alışın tamamı kapanır, 2.000 gider yazılır, tedarikçi size 5.000 borçlu görünür. Hesabınız sıfırken yaptığınız kira ödemesinde kutu çıkmayabilir.

## SONRAKİ SÜRÜME
Kutulu ödemenin kapattığı borcun tarihi ödemeden sonraya alınınca (ya da ödeme öne alınınca) borca giden 8.000 alınan parayı kapatıyor, borç yeniden açılıyor; sonraki ay gider 12.000 (20.000 olmalı), alınan 42.000'e iniyor. İlk sonraki ayda önceki kod da aynı (yeni kodda bir kez, eskide her ay).
  4 şart: alınan para · kısmen borca giden kutulu ödeme · tarih düzeltmesi · sonraki kutulu ödeme. Para sayısını etkiliyor: kapsam kararı ana oturumun.

## DENENMEYEN
2.5.4 ile devredilmiş dosya; Devri Geri Al; yenileme oturumunda değişiklik; hücre 7'nin birebir hâli; taksit kartı fazlası ve Mevcut Borç kartının ayrı hücresi; mobil; kart / havale yolu; kopan yanıt.
