YÜKSEK / ORTA VAR (1) — YÜKSEK 0, ORTA 1 (yayındaki 2.5.3'te de var; bu sürümün getirdiği YÜKSEK / ORTA görülmedi)

# ekran2 — ekran gözü raporu (t254-son5 = ace3aad17; tek tur, 23.12.2026)

Veri: 10 cari, 16 fatura + 1 iade, 3 taksit kartı, 4 çek (Kasım 2026), 2 banka hesabı, 2 kredi kartı, 1 kredi, 2 POS, 3 ürün; hepsinde ayrı tutar ve gün. Kurulum verisi (cari, fatura, kart, çek)
kit.mjs ile; kasa, banka, POS, stok, personel, yönetim ve devir EKRANDAN girildi. Dokunmadan kaydetten önce ve sonra kendi veri dosyam satır satır karşılaştırıldı.

## BULGULAR

### B1 · ORTA · Banka › Genel Bakış › "Bugün ve Bu Ay" tablosu yanlış toplam gösteriyor
- (b) POS geçişinde "Transfer Çıkış" eksiye düşüyor (asıl bulgu). Adım: hesap › Düzenle › POS Kullan; + POS Ekle (tek çekim %2,75, valör 1 iş günü); 23.11.2026'da cariden 250,00 POS tahsilatı;
  24.11'de Banka › Genel Bakış. Elle: banka net 243,12 aldı, gönderilen transfer yok → Transfer Çıkış 0,00. Görülen: Transfer Giriş 243,12, Transfer Çıkış **−₺6,88**. "Bu Ay"da gerçek transfer çıkışı komisyon
  kadar eksik: aynı veride Raporlar › Banka Bakiye Raporu Çıkış 3.047,76 / Transfer Çıkış 20.800,75 derken Genel Bakış 3.074,54 / 20.773,97 diyor (iki satırda da fark 26,78 = POS komisyonu).
- (a) Düzeltilen işlem üç kez sayılıyor. Adım: açılış 1.000 (02.11); 24.11'de Faiz Geliri 200; hareketi aç › Düzelt › 210. Elle: Giriş 210, Çıkış 0. Görülen: Giriş 410, Çıkış 200 (bakiye 1.210 doğru).
  Hiçbir şey değiştirmeden Düzelt ve Kaydet de o ayın toplamlarını büyütüyor (gerçek kredi girişi 12.000 → transfer girişine 24.000 yazıldı). Banka Bakiye / Günlük / Aylık Banka raporları da böyle sayıyor;
  bu, ters kaydın defterde ayrı işlem olmasının sonucu, yani bilinçli tasarım olabilir.
- 2.5.3'te: ikisi de aynı adımlarla aynı sayılar (−₺6,88; 410 / 200) — yayında da var.
- Sıklık: (b) POS kullanan ofiste her gün; (a) ayda birkaç kez, düzeltmeden sonra o ay boyunca.
- Etki: özet tablodaki giriş / çıkış sayıları yanlış okunur. Hesap bakiyeleri, Gerçek Banka, hareket listesi, defter ve mizan DOĞRU. Sınıf bu yüzden sınırda; ana oturum DÜŞÜK sayabilir.
- En küçük öneri: (b) Genel Bakış, komisyonu raporlardaki gibi yalnız bir yerde saysın (Transfer Çıkış'tan düşmesin).
- (a) KULLANICIYA SORULMALI: A) ters kaydedilmiş işlem ile ters kaydı giriş / çıkış toplamına girmesin (210 / 0; öneri) — B) böyle kalsın (410 / 200, BİLİNEN SINIR). Bakiye iki şıkta da aynı.
- Resim: s10-ekran2-kanit/b1-banka-254.jpg, b1-banka-253.jpg

## §10 SATIRLARI

| Satır | Yürünen | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 6 Kasa, banka | kasa tahsilat / ödeme / açılış / düzelt / sil / geri yükle; kurulum sihirbazı, 2 hesap, 2 kart, kredi hesabı, 2 POS; masraf (BSMV dahil / hariç), faiz + stopaj, diğer gider, transfer + ücret, kart borcu, kredi kullanımı ve geri ödemesi, planlı işlem (ayın 31'i: 31.12 → 31.01 → 28.02 → 31.03; Atla, Gerçekleştir), kasa ↔ banka transferi, silip geri yükleme; POS tek çekim / 3 taksit, valör geçişi, iade | Tutan: Kasa 9.932,98; Ziraat 18.047,19 → 18.385,11 (21.12 valörü) → 18.335,11; Garanti 15.607,75; kart 1.511,10 / 272,20; kredi 11.000,00; POS bekleyen 573,00 → 382,00 → 182,00. Tutmayan: B1 | kasa hareketi, iki yönlü transfer, açılış (kasa, banka), 8 banka fişi, hesap, kart, POS, oranlar, cariden 8 tahsilat / ödeme, Banka Ayarları: bilgi değişmedi. Pasif POS, kart ve hesapta cari ve stok pencereleri "· Pasif" ile kendi kaydını korudu |
| 7 Stok | 3 ürün, Excel'den 3 satır, giriş / çıkış (nakit, havale, POS, açık hesap), müşteri iadesi, tedarikçiye iade, eksi stok sorusu, fiyat değişikliği, hareket sil / geri yükle | Tutan: Toner 12+7−3−4+1−2−2−1 = 8; Kaya 5.187,78; Hale 5.374,75; Funda 4.178,75; Kağıt −2; değer −577,75 | 10 hareket + 3 ürün kartı: değişen yalnız açılış satırının tutarı (zaten yazılı) |
| 8 Raporlar | 62 raporun hepsi açıldı, PDF ve Excel'i indi (Cari Ekstre hariç); süzgeç seçenekleri tek tek; boş ay "Bu dönemde kayıt yok. Tüm Zamanları Göster"; Uzman 18 banka raporu + işlem geçmişi, Muhasebe finans raporlarını görüyor, Personel rapor görmüyor (sunucu da 403) | Toplam satırı olan bütün raporlarda ekran = PDF = Excel; satır toplamı = TOPLAM; Cari Mizanı 41.921,11 / 18.971,49 elle tuttu | — |
| 9 Personel, görev, mesaj, WhatsApp, hatırlatma | özlük kartı; görev ver / tamamla / bildirim / Verdiğim Görevler; iki kullanıcı arası mesaj; karttan 2 resim + bilgi; cari mesajı; Ödeme Hatırlatma önizleme, elenme nedenleri, Yine de Ekle, gönder, Gönderimler | Giden 6 ileti = karttaki Gecikmiş Borç: 1.000,10 / 600,00 / 500,00 (şüpheli 300 düşülmüş) / 500,00 / 200,55 / 333,00; ikinci deneme "Daha Önce Gönderildi" | personel kartı: "Değişiklik yok" |
| 10 Yönetim | 3 kullanıcı (3 rol), yetki ekle / kaldır (açık ekran hemen değişti), ilk giriş parolası, özel rol, şirket adı, 2. şirket ve yetkisi, Birleşik Rapor, firma bilgileri, Dönem Kilidi, yedek al / geri yükle, Silinenler; KDV Sırayla Mahsup Et, devir, arşiv, Devri Yenile (yanlış yıl kaydıyla durdu, silinince bitti), Doğrula, Devri Geri Al | Devirden önce / sonra cari, kasa, banka, POS, çek, taksit, açık fatura, yaşlandırma aynı; Yenile: 10.208,03 + 10,00 − 65,40 = 10.152,63 ve Arda 2.869,85; Geri Al: dokuz özetin hepsi devirden önceki hâliyle aynı; Mutabakat 97 / 99 denetim tamam | Fatura Ayarları, cari, devirli taksit kartı, devir sonrası bağlı tahsilat: değişmedi. Cari kartında yalnız boş ülke "Türkiye" oldu (kit.mjs ile açılmış caride) |

1366 × 768: 30 pencerenin son (kaydet) düğmesine ulaşıldı, tıklanabilir.

## DÜŞÜK
- Pasif hesap ya da kartla yazılmış BANKA FİŞİ'nin İşlemi Düzelt penceresi başka hesabı / kartı gösteriyor ("· Pasif" yok); kaydetmeyi sunucu nedeniyle reddediyor, veri değişmiyor (d-pasif-hesap.jpg).
- Yeni açılan Uzman ve Muhasebe kullanıcısında, hiçbir yetki kaldırılmadığı hâlde "−2" yazıyor (37 / 39 yetki): ekranda görünmeyen iki banka yetkisi (ekstre, mutabakat) formda düşüyor. Bugün etkisi görülmedi; o özellikler açılırsa bu kullanıcılarda kapalı kalır.
- Devri Yenile "Düzeltme Yeni Yıla Dokunuyor" nedeni yalnız "1 kayıt" diyor; hangi kayıt olduğu (kasa, 12,00 TL, 03.01.2027) yazmıyor.
- Mahsup edilecek Aralık KDV'si yokken de "Önce Aralık Mahsubunu Yapın" uyarısı çıkıyor; gidilen pencerede düğme pasif.
- Devirden sonra şüpheli alacağı olan carinin Borç ve Alacak Toplamı şüpheli tutar kadar büyük (6.791 / 3.050 → 7.891 / 4.150); bakiye aynı.
- Stok Durumu › Kritik Seviyedekiler, kritik seviyesi 3 olan −2 stoklu ürünü göstermiyor; Kategoriye Göre raporu aynı ürünü kritik ve tükenen sayıyor.
- Stok listesi 0,0745'i ₺0,07, 3,125'i ₺3,13 gösteriyor (düzenleme penceresi dört haneyi doğru gösteriyor).
- Stok Hareketleri, Çek / Senet Hareketleri ve iki yönlü Çek / Senet Portföyü raporlarında TOPLAM satırı yok.
- Nakit Akış'ta kaynak sütunu "pos" (küçük harf) yazıyor; pasife alınmış kartın 272,20 borcu orada görünmüyor.
- Anlık Durum: 14 gün gecikmiş verilen çek için "₺1.720 çek 7 gün içinde" yazıyor.
- Kasa'daki "Tahsilat · Bu Ay" açılış bakiyesini de sayıyor (pencere "gelir sayılmaz" diyor).
- Kullanılan İzinler yarım gün (7,5) kabul etmiyor. Elle WhatsApp "Ödeme Hatırlatma" metni tedarikçiye "güncel alacağınız … Ödemeniz için teşekkür ederiz" yazıyor.

## DOĞRULANMADI
- DÜŞÜK'lerin 2.5.3'te olup olmadığı denenmedi (yalnız B1 denendi).

## DENENMEYEN
- Banka ekstresi içe aktarma: programın ekranında ve kılavuzunda böyle bir yol yok; yürünemedi. Kredi için ayrı taksit planı ekranı da yok (kullanım, geri ödeme ve planlı işlemle yürüdü).
- Personelde ayrı izin / avans kaydı yok (yalnız Kullanılan İzinler günü). Güncelleme: ekran açıldı, kurulum Windows servisi istediği için denetim / kurma denenmedi. İşten ayrılış, kullanıcı silme, parola sıfırlama, şirket sıfırlama / silme: süre.
- Cari Ekstre ekranda okundu, PDF / Excel'i indirilmedi. Cari Bazında Tahsilat, Geciken Taksitler ve Taksit Tahsilatları'nın süzgeçleri betikte takıldı; ilk açılış ve toplamları tuttu.
- "Sadece Bakiyeyi Aktar" devri, ikinci şirkette devir, mobil: süre. Birinci şirkette yeniden başlatma elle yapıldı (sınama kurulumu).

## OKUNAN DOSYALAR
Görev metni; docs/2.5.4-DEGISIKLIKLER.md; kılavuz PDF'i (8, 9, 17, 18, 19. bölümler ve aranan satırlar); s10/arac/ (s10.sh, yard.js, kit.mjs, repl.mjs, wa-sunucu.mjs). Program kodu, testler, araçlar, kanıt, iş listeleri ve başka ajan klasörleri açılmadı.
Yük: başlangıçta 5,75 / 4 çekirdek, bellek boş 12 GB, disk boş 7,3 GB. Sunucular ve tarayıcı kapatıldı. Program saati Türkiye saatiyle (Europe/Istanbul) koştu; UTC koşusu yapılmadı.
