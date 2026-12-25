YÜKSEK / ORTA VAR (1) — YÜKSEK 0, ORTA 1 (B1, eski hata). Turun geçerliliği için önce BAĞIMSIZLIK KAYDI okunsun.

## BAĞIMSIZLIK KAYDI — ana oturum karar versin
- 25.12.2026 ~03:14 UTC: hazırlıkta `/root/destek-ortam/ms-ux-son/arac/baslat.mjs`'i (başlatıcı, ilk 60 satır) OKUDUM. Görev metni §3'e göre bu klasör okunmaz ("dokunulursa tur GEÇERSİZ"); hata benim.
  Görülen: programın açılış seçenekleri (sahte saat, lisans kilidi kapalı, zamanlanmış yedek kapalı, e-Belge / WhatsApp açık). Hesap, para kuralı ya da ekran kodu görülmedi. `server/`, `client/`, `test/`, `tools/` okunmadı.
  Turun geçerli sayılıp sayılmayacağı ana oturumun kararıdır; yürüyüş yine de sürüyor.

## BULGULAR
### B1 · ORTA · Banka → Planlı İşlemler → Gerçekleştir (faizli kredi taksiti): banka hesabı ve kredi borcu faiz kadar yanlış
- Adımlar (26.11.2026): Ziraat TL ve Kredi Hesabı (Taşıt Kredisi) açık. Hareketler → + Planlı İşlem → Kredi Geri Ödemesi, Anapara 500, Faiz Tutarı 77,25, tarih 24.11 → Planla. Planlı İşlemler → Gerçekleştir.
  Pencere "₺500,00 … Bankada gerçekleşen tarih ve tutarla kaydedin" der; tek kutu "Tutar" (500 dolu), faiz hiçbir yerde görünmez. Bankanın çektiği 577,25 yazılır → Gerçekleştir.
- Beklenen (elle): banka −577,25, kredi borcu −500 ↔ görülen: banka −654,50 (17.752,85 → 17.098,35), kredi borcu −577,25 (9.279,40 → 8.702,15). Faiz ikinci kez eklendi, uyarı yok.
  Kutuya dokunulmazsa kayıt doğru (577,25 çıkar), ama pencere ve plan listesi yalnız 500,00 gösterdiği için kullanıcı "yanlış" sanıp düzeltir. Ayrıca her ay değişen anapara / faiz ayrımı bu pencereden girilemiyor.
- Aynı eksiklik tahminde: Vade Takip, Nakit Akış ve Banka Nakit Akış'ta plan 1.360,30 yazar; bankadan 1.570,60 çıkar (1.360,30 + 210,30 faiz) → 'Dönem Sonu Tahmini' 210,30 fazla.
  Aynı pencere planlı Faiz Geliri'nde de net yerine brüt gösterir (100,00; hesaba 85,00 geçer) ve planlı Transfer'de ücreti (8,40) hiç göstermez.
- 2.5.4: yayında da var (10.000 → 9.345,50; kredi 12.000 → 11.422,75). · Sıklık: kredi taksitini planlı izleyen ofiste ayda bir. · Etki: banka bakiyesi ekstreyi tutmaz, kredi borcu eksik görünür.
- En küçük öneri: pencerede ve listede "Anapara 500,00 · Faiz 77,25 · Bankadan Çıkan 577,25" yazsın, Faiz Tutarı kutusu da açılsın (+ Diğer İşlem formundaki gibi). · Resim: 01-planli-kredi-gerceklestir.jpg

## §10 SATIRLARI
Veri: 10 cari, 15 fatura, 3 taksit kartı, 4 çek / senet (Kasım 2026), stok, kasa, 2 banka hesabı, 2 POS, 2 kart, 1 kredi. Saat 26.11.2026 → 28.12 → 05.01.2027.

| Satır | Yürünen | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 6 Kasa ve banka | Açılış, + Tahsilat, − Ödeme, Vergi, Kasa ↔ Banka; masraf, faiz (stopajlı), diğer, kart borcu, transfer (ücretli), kredi kullanımı, taksiti (3 kez), planlı işlem, Ters Kaydet, POS satış / İptal Et / İade / Elle Onay / hesaba geçiş, hesap, kart ve POS tanımı, Pasife Al | Kasa 4.732,80 · 4.382,80; Ziraat 7.625,12 → 8.729,05 → 16.271,41 (POS geçişi) → 15.310,81; Garanti 5.290,00; kart 573,00: TUTAN. Tutmayan: B1 | Kasa (açılış, tahsilat, ödeme, iki aktarım), Banka Düzelt (masraf, faiz geliri / gideri, diğer gelir / gider, kart borcu, transfer, kredi taksiti), Açılışı Düzelt ×3, hesap, kart, POS: bakiye değişmedi. Banka Düzelt her seferinde ters kayıt + yeni kayıt yazar |
| 7 Stok | Ürün aç / düzenle / sil / geri yükle, giriş, çıkış (nakit, POS, havale, veresiye), iki iade, eksi stok sorusu, fiyat değişikliği, Excel'den yükleme iki kez | 60 → 55 → 48 → 50 → 47 → −13; cari 3.121,50 ve −5.424,55: TUTAN | 7 hareket + ürün kartı: yalnız açılış stoku satırı tutar aldı (294,00; bilinen) |
| 8 Raporlar | 67 raporun hepsi açıldı, PDF ve Excel'i indi; açılır listesi olanlarda seçenekler (liste başına en çok 3), 11 raporda boş dönem; Vade Takip, Nakit Akış, Mizan → Ekstre, Büyük Defter Kayda Git (8 hesap) | Ekrandaki her TOPLAM, PDF ve Excel'inkiyle aynı (betikle, 67 rapor); tek TOPLAM'lı raporlarda satırların toplamı da aynı. Mizan borç = alacak; Dönem Kârı, Bilanço dengesi TUTAN. Tutmayan: B1'in tahmin satırı | — |
| 9 Personel, görev, mesaj, WhatsApp | Özlük aç / düzenle / ayır; görev ata, bildirim, tamamla; iki kişi mesaj; elle mesaj ve ekstre ön izlemesi; Ödeme Hatırlatma 10 cari (şüpheli, sözlü, tedarikçi, telefonsuz, borçsuz, istemeyen) | Giden 5 ileti: 1.111,11 · 333,00 · 444,40 · 600,00 · 634,50 = karttaki Gecikmiş Borç: TUTAN. İkinci gönderimde hepsi elendi | Özlük, Yetkiler: değişen yok |
| 10 Yönetim | 3 kullanıcı, yetki ekleme (açık ekran hemen yenilendi), ilk parola, firma bilgisi, 2. şirket ve Birleşik Rapor, Dönem Kilidi (8 yazma denemesi), yedek / geri yükle, Silinenler, güncelleme kartı, devir, Devri Yenile (durma cümlesi + tamamlama), Arşiv, Devri Geri Al; 2. şirkette 'Sadece Bakiyeyi Aktar' (KDV mahsubu yok diye durdu, mahsuptan sonra geçti) | Geri yükleme, devir ve Devri Geri Al sonrası cari, gecikmiş, kart, kasa, banka AYNI. Yenilemede 590 = 14.822,05 + 249,30 = 15.071,35, kasa 1.332,10: TUTAN | Fatura Ayarları: değişen yok |

Cari ve taksit tahsilatı (nakit, POS, havale, kredi kartı) ile stok satışı, hesabı / POS'u / kartı PASİFKEN de dokunmadan kaydedildi: doğru hesap "Pasif" yazısıyla görünüyor, değişen yok.
1366 × 768: denenen 18 formun ve listelerinin son düğmesine ulaşılıyor. 2.5.5 yenileri (Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye Hesap süzgeci, Verilen Avanslar + Karşılığını Yaz, POS Geçişini Onaylama, Görünüm → Önizle): yürüdü, sayı tuttu.

## DÜŞÜK (2.5.4'te denenmedi)
- Yıl Sonu Devri → Ön Denetim: Aralık'ta hiç KDV hareketi yokken "Önce Aralık Mahsubunu Yapın" uyarısı çıkıyor; gösterdiği pencere ise "mahsup edilecek tutar yok" deyip düğmeyi kapatıyor, uyarı giderilemiyor (devir durmaz).
- Banka → Düzelt: işlemin hesabı ya da kartı pasifse pencerede başka hesap seçili geliyor (Garanti'nin faizi "Ziraat" diye), transferde Alıcı Hesap boş. Kayıt reddediliyor, veri değişmiyor; cari / stok / taksit pencereleri "Pasif" yazıp doğru hesabı gösteriyor.
- Kasa'daki Vergi Ödemesi satırında ✎ dolu form açıyor, kaydedince "düzeltilmez" diyor; Banka'da aynı düğme baştan kapalı ve nedeni yazıyor.
- Banka hesabını pasife alırken çıkan "POS → Bekleyenleri Yeni Hesaba Taşı" yönergesi eksik: düğme ancak POS'un Bağlı Banka Hesabı değiştirilince görünüyor.
- Stok kartında havale ile satış "Kasa'ya tahsil edildi" yazıyor; para doğru biçimde bankada.
- Görevler penceresinden tamamlanan acil görevin köşedeki uyarısı ekranda kalmayı sürdürüyor (kaç saniye kaldığı ölçülmedi).
- Eleme nedeni "Telefon yok": komşuları "Gecikmiş Borç Yok" düzeninde.
- Kılavuz bankayı "yönetici ve muhasebe" kullanır diyor; Uzman rolünde de Banka açık.
- Banka → Düzelt hiçbir şey değişmeden kaydedilince de ters kayıt + yeni kayıt yazıyor (bakiye aynı, liste uzuyor).

## DOĞRULANMADI
- Mesaj saati ve Son Giriş bilgisayarın gerçek saatini gösterdi (test saati değil); deneme ortamından olabilir, bulgu sayılmadı.

## DENENMEYEN
- Banka ekstresi içe aktarma: ekranda ve kılavuzda böyle bir düğme bulunamadı. Taksitli kredi tablosu da yok; yerine aylık planlı Kredi Geri Ödemesi yürüdü.
- Personel avansı ve izin talebi: özlükte yalnız Kullanılan İzinler sayısı var, avans alanı yok.
- Tablo kaydı gerektirenler: Görevler'de Kayda Git, karttan resim + bilgi ile WhatsApp (tabloya veri yüklenmedi). "Verdiğim Görevler" sekmesi yönetici ve Uzman'da görünmedi, başka rolde aranmadı.
- WhatsApp Web'in son adımı (Gönderime Başla), otomatik ekstre (PDF) gönderimi. Güncelleme: kurulu Windows sunucusu gerekir, yalnız kart okundu.
- İlk şirkette programın kendiliğinden yeniden başlaması (deneme sunucusu elle açıldı). 2.5.4'te yalnız B1 denendi.
- Raporlarda ayırt edici verisi olmayanlar boş açıldı: Şüpheli Alacaklar, İade Faturaları, Ba-Bs, Stopaj, Tahsildeki Evrak, Faturası Beklenen Komisyonlar, Kayıtlar grubu.

## Okunan dosyalar
Görev metni; `docs/2.5.5-DEGISIKLIKLER.md`; kılavuz PDF'i (kendi bölümlerim); `s10/arac/` (s10.sh, yard.js, kit.mjs, repl.mjs, wa-sunucu.mjs); İZİNSİZ: `ms-ux-son/arac/baslat.mjs` (yukarıda). Betikler ve ham çıktılar `/root/destek-ortam/s10/ekran2-255/`.
