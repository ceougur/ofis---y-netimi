YÜKSEK / ORTA VAR (2) — iki ORTA; ikisi de 2.5.4'te de var, bu sürümün getirdiği YÜKSEK / ORTA görülmedi.

# 2.5.5 son inceleme — ekran1 (EKRAN GÖZÜ) · t255-aday = yerel aday · 25.12.2026
Yöntem: boş program, Başlarken'den; 70 satırlık kira Excel'i, 12 satırlık cari Excel'i, 6 satırlık taksit Excel'i kendim ürettim. Program günü 7 Eylül → 6 Ekim → 7 Ekim 2026. Her düzenleme
penceresinde kutular okundu, dokunmadan kaydedildi ve kaydın öncesi / sonrası yalnız kendi veri dosyamda satır satır karşılaştırıldı. Sonunda programın Mutabakat'ı: 89 denetim tamam.
Ara kayıtta B2 diye yazdığım "kapatılmış taksit kartlı faturada Düzenle" GERİ ÇEKİLDİ: soru penceresi "kapatılmış taksit kartı yeniden açılır" diyor (ilk okumada yalnız ilk satırına bakmışım).

## BULGULAR

### B1 · ORTA · Taksitler → KAPALI kartta taksit ✎: dokunmadan kaydedince gerçek vade siliniyor
- Adımlar (7 Eylül 2026): Şule Öztürk carisi → + Taksit Planı, kayıt 03.09.2026, 1.000 TL, 3 taksit, ilk vade 15.09.2026 (15.09 / 15.10 / 15.11) → Kartı Kapat →
  kapalı kartta son taksitin ✎ düğmesi → hiçbir şeye dokunmadan Kaydet → Yeniden Aç.
- Beklenen: Düzelt penceresi kayıtlı vadeyi (15.11.2026) gösterir, dokunmadan kaydetmek hiçbir şeyi değiştirmez; Yeniden Aç'tan sonra taksitler 15.09 / 15.10 / 15.11.
- Görülen: pencere Vade = 07.09.2026 (kapatma günü) ile açılıyor; kaydedince taksitin gerçek vadesi 15.11.2026 → 07.09.2026 olarak yazılıyor. Yeniden açılan kartta son taksit birinci
  sıraya geçiyor (07.09 "Bugün"), ertesi gün gecikmiş sayılır. Yalnız açıklama ya da tutar düzeltilse de aynı şey olur. Soru / uyarı yok.
- 2.5.4'te: yayında da var (aynı adımlar, aynı sonuç).
- Sıklık: çok seyrek (kapatılmış kartın taksiti düzeltilip kart yeniden açılınca).
- Etki: elle verilmiş vade sessizce kaybolur; gecikmiş ve hatırlatma yanlış güne kayar. Bakiye / toplam değişmez.
- Öneri: Düzelt penceresi kayıtlı vadeyle açılsın (listede gösterilen kapatma günüyle değil) ya da kapalı kartta ✎ kapatılıp nedeni yazılsın.
- Resim: s10-ekran1-kanit/01-kapali-kart-taksit-duzelt.jpg, 02-yeniden-acinca.jpg

### B2 · ORTA · Fatura → Stoktan Satış: ürün adı yazılıp Tab'a basılınca (listeden seçilmeden) satış stoktan düşmüyor, KDV oranı ürün kartından gelmiyor; kaydederken uyarı yok
- Adımlar (7 Ekim 2026): stokta Bakır Boru (BOR-2, 12,5 M, kartında KDV %10) var. Numara İki carisi → Satış Faturası → Stoktan Satış → Ürün / Hizmet kutusuna tam adı "Bakır Boru" yaz,
  açılan listeye dokunmadan Tab → Miktar 2, Birim Fiyat 30 → Faturayı Kaydet → onay penceresinde Faturayı Kaydet.
- Beklenen (elle hesap): stok 12,5 − 2 = 10,5; KDV %10 → 6, toplam 66 TL. En azından kaydetmeden önce "bu ürün stokta var, stoktan düşmeyecek" sorusu.
- Görülen: fatura 72 TL (KDV %20 = 12), birim "Adet"; stok 12,5 kalıyor, stok hareketi ve maliyet yazılmıyor. Onay penceresi "Stok, cari, Kasa … birlikte yazılır" diyor. Tek işaret satırın
  altındaki küçük "Stoksuz: hizmet kalemi" yazısı. AYNI adım Stoğa Mal Alışı'nda DİKKAT uyarısı veriyor ("“Bakır Boru” stok kartı olmadan GİDER olarak kaydedilir, stoğa girmez"); satışta yok.
  Stok Kodu kutusuna kod yazıp Tab / Enter ve ad yazıp Enter doğru ürünü bağlıyor; açık yol yalnız ad + Tab (ya da ad yazıp başka kutuya tıklama; ikisi de denendi). Miktar kutusuna dokunulmazsa (1 kalırsa) o küçük yazı da çıkmıyor (iki sürümde).
- 2.5.4'te: yayında da var (aynı adımlarla denendi: 72 TL, stok 12,5 kaldı).
- Sıklık: her gün yapılan iş (stoktan satış); hata yalnız ad yazılıp listeden seçilmezse. Klavyeyle çalışan kullanıcıda sık olabilir.
- Etki: stok miktarı ve değeri fazla görünür, satılan malın maliyeti yazılmaz, ürünün KDV oranı farklıysa KDV yanlış kesilir.
- Öneri: Stoktan Satış'ta kalem adı stoktaki bir ürünle aynıysa Tab'da o ürüne bağlansın; en küçüğü: alıştaki DİKKAT cümlesi satış onayına da eklensin.
- Resim: 04-stoktan-satis-listeden-secilmedi.jpg, 05-kaydedilen-satis.jpg

## §10 SATIRLARI
| Satır | Yürünen | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 1 Kayıt | Excel yükleme (70), yeni kayıt (boş, Esc sorusu), kartı düzenle, not / telefon ✎, not ×, 3 belge, görev, Görevler ve cariden Kayda Git, kaydı sil / geri yükle | Kira toplamı 892.062,50 tuttu | Kayıt Düzenle, Not, Telefon: değişen yok |
| 2 Cari | yeni cari, aynı ad sorusu, Excel (12), Borç / Alacak Yaz (İndirim), tahsilat nakit / havale / POS 3 taksit (eksik, fazla, çift tıklama), Ödeme + Gider Ödemesi (1.000 / 3.000 / 12.000, düzeltme 2.800 / 5.000), Karşılığını Yaz, sil / geri yükle, pasife al, sil, ekstre PDF | 14 cari bakiyesi, Kasa 1.923,50, Banka 45.285,10, Toplam Alacak / Borç, Gecikmiş 15.579,25 tuttu | Cari (bütün kutular dolu), Tahsilat ×4, Borç, Alacak, Ödeme, gider ödemesi, atanmamış havale, iade ödemesi: yok |
| 3 Taksit | cariden kart (yeni ve mevcut borç, sınır 915), 1.000 / 3, vade / tutar / not, taksitten ve cariden tahsilat, fazla (soru), sil, Otomatik Dağıt, Kartı Kapat / Yeniden Aç, Excel (6), toplu (2), Alacak Yaz | kalan ve taksit satırları tuttu | Taksit, Kart (açık, kapalı, Excel'den), Hareket, Açılış: yok. KAPALI kartta Taksit: B1 |
| 4 Fatura | stok alışı (yeni ürün), stoktan satış (nakit + havale + POS + çek + vade), hizmet, taksitli + peşin, tevkifat + sipariş / irsaliye, USD + istisna, stopajlı gider alışı, serbest meslek, ciro ile alış, Nihai Tüketici; taslak, tekrar, iade, iptal, sil, geri yükle, Kapatılacak Fatura, Mahsup Et (fazla, tutarı mahsubun altına indirme), + Tahsilat Ekle → POS ve Çek, iki pencere, eksi stok, ileri tarih | KDV, iskonto, tevkifat, stopaj, kur ve kalanlar tuttu; B2 dışında stok da | Alış, karma ödemeli satış (çek kartı düzeltildikten sonra da), taksitli, tevkifatlı, USD, taslak, SMM, iade, ciro'lu, mahsuplu: yok |
| 5 Çek / senet | al (Taksite Say, faturaya bağlı), ver, ciro, karşılıksız, iki kez geri al, bankaya tahsile ver, tahsil, ödeme, sil / geri yükle | cari, taksit ve banka tuttu | portföyde, tahsil edilmiş, verilmiş, faturadan gelen: yok |
Ek: iki pencerede cari, hareket, taksit, çek ve fatura düzenlendi; sonradan kaydeden uyarı aldı, ilk yazılan kaybolmadı. Dönem kilidi (30.09) iletileri açık. 1366 × 768'de 14 pencerenin son düğmesine
ulaşıldı; 390 pikselde ana ekran, cari listesi, cari kartı ve ödeme formu taşmıyor. Stok kartı, banka hesabı ve kredi kartı Düzenle: değişen yok.

## DÜŞÜK
- Taksit kartında Alacak Yaz varken + Tahsilat formu kartın Kalan'ını değil kendi hesabını yazıyor: kart 886, form 1.286; ilk taksit kapalıyken 161 öneriyor; 950 girilince "Kalanı Aşan Tutar"
  sorusu çıkmıyor, cari 64 alacaklı kalıyor (bakiye doğru). Resim 07.
- Fatura Düzenle, taksit kartı kapalıyken: pencere kartın açılacağını söylüyor, elle verilen vade / tutar / notun silineceğini söylemiyor (açık kartta korunuyor). Resim 03. 2.5.4'te de siliniyor.
- Zilde ödeme sözü verilmiş borç: "4 gün gecikti … vade 12.09.2026" (bugün 07.09); 12.09 söz günü, vade 03.09. Cari kartında Gecikmiş kaleminin yanında başka borcun söz günü (25.09) yazıyor.
- Faturayı Sil sorusu "Serinin son numarasıysa sayaç geri alınır" diyor; son fatura (…008) silinince sıradaki …009 oldu.
- İptal Et düğmesinin ipucu "Bütün etkileri geri alınır" diyor, ters kaydı söylemiyor (pencere söylüyor). Faturadan gelen çekin Düzenle'si tutar için "faturayı iptal edin" diyor; fatura Düzenle ile de değişiyor.
- Mahsup edilen ALIŞ faturasının kartında karşı belge yerine kendi numarası yazıyor (Mahsup · Alış DNZ2026000000117).
- Yeni faturada toplam hesaplanmadan önce VKN / TCKN'li caride "Kaydet ve Gönder" düğmeleri görünüyor; fiyat yazılınca Faturayı Kaydet'e dönüyor.
- Cari listesi eski aramayı hatırlıyor: Excel'den 12 cari açılınca listede görünmediler. Kayıtta 8 haneli telefon uyarısız kabul ediliyor. Sayfa düğmesinde 70 kayıt, tabloda 71.
- Çek Al formunda "Tutar boş bırakılamaz" yazısı kutu dolduktan sonra da duruyor. Çekin tutarı düzeltilince taksit makbuz no'su değişiyor (11 → 12). Toplu Taksitlendir tutarı "Plaka" alanından öneriyor.
- Taksit Ekstresi PDF'inde "Taksit ekstresi", "Toplam tutar", "Tahsil edilen" yazım düzenine uymuyor. Taksit tahsilatında cari satırı yolu (nakit / POS) yazmıyor.

## DOĞRULANMADI
- B1'de yalnız açıklama ya da tutar düzeltilince de vadenin silineceği: aynı pencere aynı vadeyi gönderdiği için beklenir, ayrıca koşulmadı.
- DÜŞÜK'lerin 2.5.4'te olup olmadığı (kapalı kartlı fatura dışında) denenmedi.

## DENENMEYEN
- Fiyat Farkı Faturası, alıştan iade, POS İadesi; Google Sheets; çek ve stok Excel yüklemesi; kapatılmış kartta geçen yıl (devir) — süre. POS Düzenle açılamadı (düğmeye ulaşan adımı kuramadım).
- e-Belge gönderimi, Mükellef Sorgula, WhatsApp gönderimi (dış servis yasak). Yetkisi kısıtlı kullanıcı, telefon ekranı, yıl sonu devri (öbür gözlerin satırı).
- Deneme uyarısı kutusu sınama ortamından geldiği için değerlendirilmedi.

## OKUNAN
Görev metni, docs/2.5.5-DEGISIKLIKLER.md, kılavuz PDF'i (bölüm 1–2, 4–6, 9–17), s10 araçları (s10.sh, yard.js, kit.mjs, repl.mjs). Program kaynağı, test ve devir belgeleri açılmadı; sürüm
değişiklik belgeleri ile CHANGELOG'da bir kelime arandı. Kendi veri dosyam (s10/ekran1-255/v1, v254) yalnız öncesi / sonrası karşılaştırması için okundu.
