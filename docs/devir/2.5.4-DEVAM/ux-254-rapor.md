YÜKSEK YOK · ORTA VAR (1 adet, sınırda; 2.5.3'te de aynen var) — 2.5.4'ün getirdiği YÜKSEK / ORTA hata bulunmadı.

Aday t254-aday (2ea74165c). Yöntem: kod okunmadan, yalnız ekran + veri girişi için API; Chromium 1366×768 (ayrıca 1920 ve 390 px). Sayılar elle hesaplandı.
Veri: v1 (13 cari, 8 fatura, taksit / avans / şüpheli / söz, 5 tablo sayfası, 03.11.2026) → v2 (kopyası, 05-06.01.2027, devredildi, yenilendi, geri alındı);
v253 = 2.5.3'ün kendi koduyla üretilen veri (2 cari, 2 fatura, 1 taksit kartı, 36 satır tablo, 1 görev), adayla açıldı ve devredildi. Resimler: docs/devir/2.5.4-DEVAM/ux-254-kanit/.

# ORTA
## O1. Devri Yenile › Bitir, birden çok neden varken yalnız ilkini yazıyor (2.5.3'te de AYNEN)
- Ekran: Yönetim › Yıl Sonu Devri › Devri Yenile. Kullanıcı kararı (27.11.2026): devri durduran nedenler "birden çok neden birlikte" yazılır.
- Adımlar (v2, 06.01.2027): 05.10.2026 tarihli FIS2026000000007'ye (800,00) yeni yılda 400,00 iade gir → Devri Yenile → oturumda bu faturayı İptal Et → Bitir.
- Beklenen: iki neden birden (Ekim KDV mahsubu değişti; faturanın yeni yılda iadesi var). Görülen: "Devri Durduran Nedenler 1", yalnız KDV (06). Kullanıcı 3 mahsubu geri alıp 2 ayı yeniden mahsup
  ediyor, ikinci Bitir'de "Yeni Yılda İadesi Olan Fatura Değişmiş" çıkıyor (07); onun çözümü oturumu Vazgeç ile kapatmak, yani yapılan bütün iş boşa gidiyor.
- Yeniden üretim: ayrı veride (FIS2026000000001, 1.200,00, tam iade) hem 2.5.3'te hem adayda ilk Bitir yine yalnız KDV nedenini yazdı (17); orada ikinci aşamaya geçilmedi.
- Etkisi: sayı bozulmaz, veri kaybolmaz ("Canlı veriniz ve arşiv değişmedi" doğru); kayıp emek. Sınıf yalnız "kullanıcı kararı ekranda uygulanmıyor" ölçütünden; ana oturum DÜŞÜK sayabilir.
- En küçük öneri: "yeni yılda iadesi olan fatura" denetimi KDV nedeniyle aynı listede yazılsın.

# DÜŞÜK
Devir
1. Oturum dururken KDV nedeninin "Nereye" bağlantısı düzeltme oturumunu değil canlı 2027'yi açıyor; orada "mahsup fişi bu dosyada yazılamaz … Devri Yenile'yi kullanın" yazıyor (daire). 2.5.3'te de var.
2. "Önce Aralık Mahsubunu Yapın" uyarısı KDV'si ve devreden KDV'si olmayan Aralık'ta da çıkıyor; mahsup penceresi "mahsup edilecek tutar yok … mahsubu yapılmamış KDV'li ay yok" diyor, düğme pasif (12).
   Devri durdurmaz. 2.5.3'te bakılmadı.
3. Düzeltme oturumunda formların tarihi 06.01.2027 geliyor ve kabul ediliyor; Bitir "31.12.2026 tarihinden sonra tarihli 1 kayıt" diye duruyor, hangi cari / tutar olduğunu yazmıyor (10). 2.5.3'te bakılmadı.
4. Devir Raporu / Ön İzleme'de iç söz: "plan-33147e88-…", "Budanır", "Veri Sürümü 5e98…"; "Taksit Kartı 4 açık (2.200,00)" ↔ ekrandaki kart Kalanları 1.800,00 (avansla kapanan Avanslı D 400,00). 2.5.3'te bakılmadı.
5. "Devri Durduran Nedenler 0" kırmızı rozetle; Tamamlandı ekranında da. 2.5.3'te rengine bakılmadı.
Görev, kayıt, belge
6. Görevler listesinde bağlı kayıt iç kodla: "portföy satir:83c7433b8dc59741" (04); Değişiklik Geçmişi'nde de "Kayıt satir:…". 2.5.3'te de var. Öneri: Kayıt Adı.
7. + Görev Ata, Görevler'den açılınca ekranda seçili duran kayda bağlama kutusu işaretli geliyor. 2.5.3'te de var (Görev Ata menüsünde).
8. Kaydı Sil onayı kaydı Kayıt Adı yerine adresle anıyor. (Kayıt Adı 2.5.4'te yeni.)
9. Çok dosya yüklemede reddedilen dosyanın adı yazılmıyor ("Dosyanın içeriği .jpg dosyası gibi görünmüyor…"). 2.5.3'te bakılmadı.
10. Kayıt kartında Fiyat "1500000", tabloda 1.500.000,00. 2.5.3'te bakılmadı.
11. Yeni kayıttan sonra Sayfalar etiketi "40 kayıt", yan panel 41 (hemen yenilenmiyor). 2.5.3'te bakılmadı.
Öbür
12. + Yeni Kullanıcı'da rol Muhasebe seçilip yetkiye dokunulmadan kaydedilince "39 / 56 −2" kişisel kısıt yazılıyor (Banka Ekstresi / Mutabakat adlı iki yetki). 2.5.3'te de var (20).
13. Kalkmış "oturum" sözü: rapor adı "Tablo Verisi (açık veri oturumu)" (2.5.3'te de var), Tablo Raporları'nda "5 oturum birleşik".
14. İşlem Geçmişi (denetim kaydı) raporu İngilizce kod yazıyor ("plan.collected", "doubtful.writeoff"). 2.5.3'te raporun kendisi açılmadı.
15. Fatura formunda kalem yokken "Kaydet, Sonra Gönder / Kaydet ve Gönder" görünüyor, sonra "Faturayı Kaydet"e dönüyor (e-Belge bağlantısı yokken). 2.5.3'te bakılmadı.
16. 390 px: tablo başlığındaki ✎ + düğmesine hafif biniyor; ince kart adları kesik.
17. docs/2.5.4-DEGISIKLIKLER.md Veri Sağlığı düğmesine "kalkan" diyor; simge nabız çizgisi.

# İSTEK
| İstek | Ekranda var mı | Resim |
|---|---|---|
| Sütun sırası sabit, yönetici sıralar | VAR: ⇄ Sırala; yeni kayıt, boş alan, sil + Geri Al, Yerine Koy, yeniden açılış, Excel çıktısı aynı sırada; başka rolde düğme yok, istek 403 | 01 |
| Seçili resimleri WhatsApp ile gönderme | VAR: 1 / 2 / 3 / 6 / 10 resim; 11'de uyarı; PDF, bozuk dosya, numarasız kayıt bildirildi; güvensiz http adresinde de panoya resim düştü | 02, 03, 18 |
| Kayıt Adı | VAR: yeni kayıt, ✎, Excel sütunu, arama, WhatsApp, 95 karakter reddi; eksik: madde 6 ve 8 | 03, 04 |
| İnce kartlar, Veri Sağlığı düğme | VAR: sayılar elle aynı (30.483.333; 8 / 1 / 20 / 10); tutar / tarih olmayan tabloda yer kaplamıyor | 05 |
| Görev Ata menüden kalktı, Görevler'de | VAR: + Görev Ata; Verdiğim Görevler; Hızlı Arama'da duruyor | 19 |
| Ödeme Hatırlatma | KISMEN DENENDİ: elle WhatsApp metinleri doğru; bağlı değilken yol ve ileti açık; otomatik gönderim DENENMEDİ | — |
| Kilit bekleme yazısı | VAR: "Kilit uygulanıyor… Büyük dosyada bir dakikayı bulabilir…" | — |
| Geri alma sonucu ekranda | VAR: "2026 yılının devri 06.01.2027 10:30 tarihinde geri alındı" | 11 |

Sayı denetimleri: devir öncesi = sonrası 13 / 13 cari (bakiye + gecikmiş); Devri Yenile ile 15.12.2026'ya 250,00 eklendi → yalnız o cari 300 → 550; Devri Geri Al → 13 / 13 ilk hâline döndü;
Devir Raporu PDF + Excel indi, 9.790,50 = 9.790,50; v253 "Sadece Bakiyeyi Aktar" ile 1.950,00 ve 900,00 aynı kaldı; 2.5.3 verisinin adayla ilk açılışı: bakiyeler aynı, Mutabakat 62 denetim tamam.
Taksit: 450,00 kart, 200,00 değersiz, 250,00 tahsilat → 0, Tamamlandı; Hangi Taksite nedenleri "iade / değersiz ile kapalı görünüyor", "₺50,00 kadarı …" (14), avans (08); 500,00'de Kalanı Aşan Tutar.
Banka: açılış 1.000,00 + havale 100,00 = Gerçek Banka 1.100,00. 64 rapor Tüm Zamanlar ile açıldı; satır toplamı okunabilenlerde TOPLAM = satırlar, iki istisna: Bakiye (alacaklı satırlar işaretsiz yazılıyor,
fark 200,00 = 2 × 100,00) ve KDV Özeti (ara toplamlar; ay sayıları ayrıca elle denetlendi).
Yetki: yalnız 002'ye yetkili muhasebe 001'i seçicide görmüyor; adres çubuğundan 001, arşiv ve düzeltme oturumu "Bu şirketi görme yetkiniz yok"; muhasebe / avukat / personele Yönetim, Birleşik Rapor, yedek, kilit kapalı
(403). Birleşik Rapor sayıları tek şirketle aynı (15). İki sekme: birinde Vazgeç, öbüründe Bitir → "zaten bitiriliyor ya da kapanmış … Verileriniz değişmedi"; oturum açıkken öbür kullanıcı kayıt giremiyor (503, Türkçe).
Deneme penceresi: Daha Sonra / Esc'ten sonra 2 gün 22 saat çıkmıyor, 72 saat dolunca çıkıyor (16; lisans yanıtı tarayıcıda taklit).

# DERS 57 (hesaplanmış stil; yazı ailesi DM Sans, tablo başlığı düğmeleri Manrope)
| Denetim | Komşu | Punto / yükseklik / çerçeve | Uyuyor mu |
|---|---|---|---|
| ⇄ Sırala | + Ekle, × Sil | 11 px · 600 / 20 / 0 | EVET |
| Veri Sağlığı | Dışa Aktar, Sık Görünüm | 34 yükseklik, 10 px köşe; Sık Görünüm'ün çerçevesi biraz daha açık renk | EVET |
| + Görev Ata | Bana Atananlar, Tamamlananlar | 12 px · 700 / 32 / 1 px, 99 px köşe | EVET |
| WhatsApp (1 Resim) | Not, Telefon, Belge, Düzenle | 12 px · 700 / 34 / 1 px (yeşil) | EVET |
| Seçimi Temizle | + Belge Ekle | 12 px / 28 / 1 px; kalınlık 600 ↔ 700 | KÜÇÜK FARK |
| WhatsApp İçin Kopyala | WhatsApp'ta Aç | 13 px · 700 / 40 / 1 px | EVET |
| Kayıt Adı kutusu | öbür alanlar | 14 px · 500 / 44 / 1 px | EVET |
| Sekme adı ✎ | Kayıt Adı ✎ | 12 px / 24; kalınlık 400-800 (yalnız simge) | EVET |

# KILAVUZ (33 sayfa; 19 bölümün metni okundu, aşağıdakiler ekranla karşılaştırıldı)
| Cümle | Ekran | Aynı mı |
|---|---|---|
| Ana ekran, Kasa, Cari, Grup Özeti, Taksitler, Stok, Çek / Senet, Fatura, Banka, Raporlar, Yönetim'deki düğme adları (yaklaşık 150 ad) | topluca arandı | AYNI; koşullu olanlar aşağıda |
| "Devir Raporu … satırındadır; PDF ve Excel olarak iner, muhasebe de görür" | Muhasebe Yıl Sonu Devri'ni açamıyor; yalnız arşivin üst şeridinde, yalnız PDF (13) | FARKLI (DÜŞÜK) |
| "Toplam Alacak (… + açık satış faturaları)" | Kutuda "Cari … · Çek …"; açık fatura carinin borcunun içinde | FARKLI söz (DÜŞÜK) |
| Sütun sıralama, Resimleri WhatsApp ile gönderme, + Görev Ata, Başlarken, Devri Yenile, Devri Geri Al, Geçen Yılın Faturasına İade, Kapatılacak Fatura | yürütüldü | AYNI |
| Güncellemeleri Denetle, Lisans › Şimdi Doğrula, Mesajlar › Arşivi İndir, WhatsApp › Gönderimler / Webhook Bilgileri / Bağlantıyı Sına / Kendime Deneme Gönder / Gönderim Onayı | bu ortamda görünmüyor (kurulum, lisans, eski ileti ya da Meta bağlantısı ister) | DENENMEDİ |
| e-Belge gönderme, Telefondan Kullanım, Kurtarma Anahtarı akışı | yürütülmedi | DENENMEDİ |

# SONRAKİ SÜRÜME
Bütün DÜŞÜK maddeler; O1 de 2.5.3'ten beri var, ana oturum böyle karar verirse.

# DOĞRULANMADI
- Güvensiz http adresinde panoya resmin yanında yazı olarak `<img src="blob:…">` da düşüyor; gerçek WhatsApp Web'de yazı olarak yapışıp yapışmadığı bilinmiyor.
- Bir komut sırasında www.gib.gov.tr ve www.alomaliye.com'a iki bağlantı denemesi ağ vekilince reddedildi; kaynağı bilinmiyor (makine ortak, kendi sunucu günlüklerimde yok). Hiçbir GİB çağrısını ben başlatmadım.

# DENENMEYEN
- Ödeme Hatırlatma otomatik penceresi: kişi seçimi, elenme nedenleri, Yine de Ekle, Yine de Gönder, "N kişiye" sayısı (Meta bağlantısı ister).
- Gerçek WhatsApp'a yapıştırma; gerçek lisans; Windows kurulumu; programın kendiliğinden yeniden başlaması (başlatıcıda elle yapıldı); 3 yıl üst üste devir; devrin yarıda kesilmesi; Google Sheets eşitlemesi (canlı).
- Kilitli dönemde iade düğmesinin nedeni; klavye ile baştan sona iş akışı (yalnız yeni pencerelerde Tab, Enter, Esc, Alt+↑).

Okuduğum dosyalar: ux-254-istem.txt, ms-ux-kararlar.md, docs/2.5.4-DEGISIKLIKLER.md, client/kilavuz PDF'i, CLAUDE.md (bağlamda). server/, client/ (PDF hariç), test/, tools/, git geçmişi, iş listeleri OKUNMADI.
Sürücüm bir kez kendi hatasıyla kapandı, yeniden açıldı (program değil). Ortak kaynaklar: yalnız kendi sunucularım pid ile kapatıldı.
