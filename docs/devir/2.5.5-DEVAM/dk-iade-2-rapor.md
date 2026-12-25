YÜKSEK / ORTA bulgu YOK (9232e1cd3 → c4afc1595). Test açığı 1 (programı değiştirmez); önceki kodda da aynen olan 2 yanlış gider 'SONRAKİ SÜRÜME'.

## Kanıt
Betikler ve ham çıktı: /root/destek-ortam/dk-iade-2/ (hucre.mjs, asama2.mjs, ekran.mjs, karsilastir.py, fark.py, cikti/, resim/).
61 hücre × (baştan, sonradan, kutusuz) = 183 cari; her biri devredilmemiş ve devredilmiş dosyada, önceki ve yeni kodda. Dört koşunun çıkış kodu 0. Beklenen sayılar elle.
Türler: çek (portföyde, ciro, devirden önce / ödemeden sonra karşılıksız, verilen çekle geri ödeme), faturaya bağlı tahsilat, taksitli satış (karttan / cariden tahsilat, kısmi iade), Mahsup Et (tam / kısmi),
alışa bağlı ödeme (2026'da ve Ocak'ta), alıştan iade ve geri tahsilat, açılış (borç / alacak), iade iptali, nakitli iade, peşinatlı satış, iadeye bağlı ödeme, tutar düzeltme / silme / geri yükleme.
- Önceki kodun doğru verip yeni kodun bozduğu hücre: 0. Açık borç + alınan para ≠ alacaklı bakiye: 0.
- Yeni kod: devirli = devirsiz 183 / 183 (önceki kodda 42 hücrede baştan ≠ sonradan, devirli dosyada); baştan = sonradan 61 / 61, iki dosyada.
- Elle beklenenden ayrılan 4 hücre: AI3 ve TAK2 (önceki kodda aynı), IKI1 / IKI2 (iki satış, ikisi de iade, araya para: önceki kodda da yanlıştı → yazılı BİLİNEN SINIR).

## İddialar
- K1 KAPANDI. Ara sürümde hücre 2 gider 6.000 (beklenen 10.000), hücre 3 ikinci ay 8.000 (12.000), hücre 4 (Ocak / Şubat'a kaydırılmış) ikinci ay 13.000 (20.000), hücre 6 devirli-sonradan 6.000 (5.000); yeni kodda altı hücre de doğru.
- K2 TUTUYOR. 61 kutusuz cari × 2 dosya: cari kartı, kartlar, Açık Faturalar, 4 rapor, Vade Takip önceki kodla aynı. Fark yalnız rastgele belge numarası ve aynı günlü iki faturanın satır sırası (sayılar aynı).
- K3 TUTUYOR (yukarıdaki sayılar).
- K4 TUTUYOR. Tarayıcıda 5 yürüyüş (hücre 2 ve 5: Ödeme formu + Düzelt; devirli hücre 1: form): cümle = gider satırı = bakiye, sayfa hatası 0. Bütün hücrelerde API cümlesi = yazılan gider.
- K5 TUTUYOR. Mutabakat Testi 64 / 65 denetim yeşil (devirsiz / devirli), Mizan farkı 0.
- T1 KISMEN. Üç yanlış kod denendi: 'geri verilen para en YENİ paradan düşer' yakalandı (2 kırmızı) · 'gerçek ödemenin payı düşmez' yakalandı (3 kırmızı) ·
  'sonradan işaretlerken geçen yıl okunmaz' (server/lib/expense-payment.mjs:92'de `{ history: "all" }` yok) YAKALANMADI: iki dosyada 24 / 24 yeşil. Aynı yanlış kod hücre 6'da devirli-sonradan 6.000 / −9.000 verir (doğrusu 5.000 / −8.000).

## Bulgu
1. DÜŞÜK (test açığı, T1; program doğru). Hücre 6 kalıcı testte yok. En küçük düzeltme: test/gider-alinan-para-255.test.mjs hücre 18'e 'Tahsilat 9.000 · alış 2.000 · DEVİR · kutusuz 1.000 · Ödeme 7.000 → gider 5.000, bakiye −8.000'.

## SONRAKİ SÜRÜME (önceki kodda da AYNI sayı; iki dosyada)
a. ALIŞTAN İADENİN AYNASI. 02.11 alış 10.000 (ödenmedi) · 05.11 hepsi iade · 10.11 Tahsilat 50.000 · 20.01 işaretli Ödeme 20.000 → ölçü açık 10.000 / alınan 40.000, gider 10.000, bakiye −40.000. Beklenen gider 20.000, bakiye −50.000.
   4 şart: ödenmemiş alış · iadesi · sonra aynı kişiden para · işaretli ödeme. S-255-39 (1)'in tedarikçi aynası. Neden: sonradan alınan gerçek para, iade edilmiş alışın geri tahsilatı sayılıyor
   (server/lib/obligation-queue.mjs:616-633; tarih sınırı yalnız ölçüm satırında). Para sayısı yanlış olduğundan uç durum elemesine girmez; karar kullanıcının.
b. TAKSİTLİ SATIŞ + KART SEÇMEDEN TAHSİLAT. Satış 10.000 (5 taksit) · carinin kendisinden Tahsilat 4.000 · tam iade · işaretli Ödeme 12.000 → açık 0 / alınan 4.000, gider 12.000, bakiye −4.000. Aynı para KARTTAN alınınca gider 8.000, bakiye 0.
   4 şart: taksitli satış · tahsilat karttan değil · tam iade · işaretli ödeme. Neden: `!c.payer.ownCard` (obligation-queue.mjs:611).

## KULLANICIYA SORULMALI
1. (a için) "10.000'lik mal aldınız, ödemeden hepsini iade ettiniz. Sonra aynı kişi size 50.000 borç verdi. Siz ona 20.000 kira ödediniz, kutu işaretli." A) Gider 20.000, borcunuz 50.000 (öneri: satıştaki A yanıtınızın aynısı).
   B) Bugünkü gibi gider 10.000, borcunuz 40.000 (BİLİNEN SINIR). Önceki kodda da böyle; 2.5.5'e alınması para çekirdeğinde yeni tur demektir.
2. YAYIN NOTU. İlk gerçek devirler Ocak'ta 2.5.4 ile yapılacak. O dosyada S-255-39 (2)'nin kendi örneği Devri Yenile'den ÖNCE 12.000 gider YAZAR (beklenen 2.000), bakiye −10.000 kalır; Devri Yenile'den sonra 2.000 ve 0.
   Bilinen sınır bunu 'görünüm' diye anlatıyor; oysa yazılan gider de etkilenir. A) Sürüm notuna ve teslim notuna 'Ocak'ta Gider Ödemesi girmeden önce Devri Yenile'yi bir kez çalıştırın' cümlesi (öneri). B) Yalnız bilinen sınırda kalsın.
   Ölçüm: gerçek v2.5.4 koduyla devredilmiş 30 cari; önceki kod = yeni kod 30 / 30; Devri Yenile'den sonra 30 / 30 elle beklenen.

## Karar çelişkisi
Çelişki bulunmadı. En yakın eski karar 2.4.6 KS8.1 (docs/2.4.6-IS-LISTESI.md:59): "KS8.1 (artan, kapatıcı iadenin geri ödemesi; kapattığı açık yeniden açılır)". Gerçek (kutusuz) ödemede aynen sürüyor; yeni sınır yalnız ölçüm satırında.
Baş mimar yorumları (a), (b), (c) ve İADE BORCU tanımı karar metinlerine uyuyor; tanım taksitli satışta (b) tutmuyor. İşleyiş süzgeci: kutusuz iş değişmedi; ortağından borç alıp ona kira ödeyen, iadeli müşterisine ödeme yapan kişinin sayıları düzeldi.

## DOĞRULANMADI
- Ölçü artık geçmişi olan her caride devir geçmişini okur; geçmiş satırı bozuksa önceden açılan form cümlesi / kaydı reddedebilir (history.mjs:143). Bozuk satırla üretilmedi.

## DENENMEYEN
POS / kartla tahsilat, POS iadesi · stok ürünlü satış ve iade · Mevcut Borç kartı · şüpheli alacak · 'Sadece Bakiyeyi Aktar' · ikinci devir · mobil ekran · iki kullanıcı aynı anda · hız ölçümü (makine dolu) · ikinci saat dilimi · makbuz PDF'indeki ad satırı (server/lib/plan-report.mjs:206) yalnız okundu.
