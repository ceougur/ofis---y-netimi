# İKİNCİ GÖZ — günlük iş yürüyüşü (2.5.5 eski ekran ↔ 2.5.6 aday 76a97de67)
**Yürütülen iş: 53 (iki sürümde aynı adım) + 10 (+ Yeni menüsü). Taranan düğme / sekme / rapor: 267 tıklama × 2 sürüm. EKSİK: 0. FARKLI: 4 (1 ORTA görünüm, 3 DÜŞÜK). Para, kayıt, rapor sayısı farkı: 0.**
Resimler: goz2/img/ (cift-… = solda eski, sağda yeni). Sürücü: s/repl.mjs, ham tarama: s/tarama/, ikiz: s/ikiz.py + ikiz-sonuc.txt.

## Bulgular (hepsi en az iki kez üretildi)
| No | Önem | Ne | Nasıl üretilir | Resim |
|---|---|---|---|---|
| B1 | ORTA (görünüm) | Kart Özeti'nde türü tanınmayan alanların yanında simge yerine dolu yeşil kare çıkıyor (Malzeme, Miktar, Kayıt Adı, Bilgi 1…). 38 kolonlu sekmede kart boydan boya yeşil kare. 1760 px ve üstünde görülür; 1680 px ve altında simge gizli. | 1920 genişlikte Geniş Liste sekmesi ya da serbest sayfa aç, bir satır seç. Neden: hof-home.css:1190 `--home-simge: 36px` (menü simgesi boyu) aynı adla kalıtılıyor, 3687 `var(--home-simge, var(--ik-not))` yedeğe hiç düşmüyor. Aynı kalıp 4078 ve 4197'de de var (orada kırık görülmedi). | img/cift-sik.jpg, img/B1-genis-yeni.jpg, img/B1-kayitadi-ikon-yeni.jpg |
| B2 | DÜŞÜK | Durum kolonu başa alınınca Veri Sağlığı uyarısı olan satırda renkli durum etiketi yukarı kayıp kesiliyor, turuncu uyarı noktası da kayboluyor. Eskide nokta görünür. | Ayarlar › Sütunları Sırala › Durum › Başa Al › Kaydet; 2026/103 satırı. Neden: uyarı noktası (hof-ui.css:4191) ile etiket (hof-home.css:2977) aynı `::before`'u kullanıyor. | img/cift-B2-pil.jpg |
| B3 | DÜŞÜK | 1920'den dar ekranda alt satırda "44 kayıtta tutar" yazısı yok; yalnız fare üzerinde açıklamada. Belge satırındaki tür / boyut / ekleyen / tarih de yazı olarak görünmüyor, fare üzerinde çıkıyor. | 1536 ya da 1366'da ana ekran; kartta Belgeler. | img/ana-1536-yeni.jpg, img/cift-i05-secili.jpg |
| B4 | DÜŞÜK | Yeni ekranda birkaç ipucu / cümle değişmiş: "Cari adı, telefon ya da cari no yazın…" → "…cari no"; "Ad, telefon, cari no ara…" → "Ad, telefon, no ara…"; "Ad, dosya no, telefon" → "Kişi ara…"; "Faturanın üstündeki No" → "Belgedeki No"; "ortadaki şerit" → "tablonun başındaki sayfa düğmesi". İşlev aynı. | Fatura, Çek / Senet, Taksit formları; Tablo Raporları; Ayarlar. | img/i09-alis-yeni.jpg |

## 2.5.5'te de var (yeni ekranın hatası değil)
- Satırı olmayan yeni Boş Sayfa oluşturup eski sekmeye dönünce kartın alanları Belgeler ve İşlem Geçmişi'nin altına iniyor; sayfa yenilenince düzeliyor (iki sürümde aynı; img/cift-i22-genis.jpg).
- Stok'ta "Tükenen" ya da "Eksi Stoktakiler" süzgeci seçilince "Kritik" sekmesinin sayısı 3 iken 0 görünüyor.
- Açılıştan sonraki ilk birkaç saniye zil bir eksik (8, sonra 9): acil görev sonradan geliyor; pencere o an açıksa kendini yenilemiyor.
- Değişiklik Geçmişi'nde bazı satırlar iç kodla yazıyor (plan.created, invoice.created).

## İKİZ
92 tablo (iki tarafta aynı), eski 605 satır = yeni 605 satır, şema farkı 0, **fark 0**. Günün ilk bölümünden sonra da bakıldı: 593 satır, fark 0. Bir kuruşluk bilerek bozma yakalandı.
Ayıklanan / eşlenen: rastgele kimlikler (183 kimlik bire bir eşlendi, tutarsız 0), parola tuzu, gerçek saatten yazılan anlar (belge, sohbet, serbest sayfa, oturum, ayar, son giriş), sayfa silme yedeğinin dosya adındaki saat (audit_events, 1 satır). Denetim izi satırları ayıklanmadı, sırasıyla aynı.
Dışa aktarılan 9 dosya (tablo Excel bu sekme / tüm sekmeler / CSV; cari, fatura, mizan Excel + PDF) iki sürümde bayt bayt aynı.

## Bir ofisin günü (iki sürümde aynı adım, aynı bildirim, aynı sayı)
| Eskide var | Yenide nerede | Bilgi | Sonuç |
|---|---|---|---|
| Giriş, yanlış parola uyarısı, parola değiştir, çıkış, yeni parolayla giriş | Giriş ekranı aynı; Parola / Çıkış sol alttaki kullanıcı düğmesinde | aynı | aynı |
| Profil, Başlarken, Yönetim | Kullanıcı düğmesinin menüsü; Başlarken ayrıca sağ sekmede | aynı | aynı |
| Tabloda ara (Ctrl+Shift+F), ilk sonuca git | Tablo başlığında büyüteç | aynı | aynı |
| Kayıt ekle, düzenle, hücrede düzelt, sil | + Yeni Kayıt tablo başlığında; × ve ✎ satırın üzerinde | aynı | aynı |
| Not, telefon, görev, belge (2 resim), önizle, Yan Yana Gör, WhatsApp görseli | Kart Özeti sekmesi | aynı (B3) | aynı |
| Cari aç (müşteri; açılış borçlu tedarikçi), borç yaz, alacak yaz | Sol menü › Cari | aynı | aynı |
| Satış faturası (nakit peşinatlı), alış faturası (havaleli) | Sol menü › Fatura | aynı | aynı |
| Tahsilat nakit / havale / POS, ödeme nakit | Cari kartı | aynı | aynı |
| Taksit kartı, taksit tahsilatı | Sol menü › Taksitler | aynı | aynı |
| Çek al, çek ver | Sol menü › Çek / Senet | aynı | aynı |
| Kasa giriş, çıkış, bankaya yatırma | Sol menü › Kasa | aynı | aynı |
| Banka hesabı aç, masraf yaz | Sol menü › Banka | aynı | aynı |
| Ürün aç, stok giriş, eksiye düşen çıkış (soru soruldu) | Sol menü › Stok | aynı | aynı |
| Görev ata, tamamla; mesaj; personel kartı | Sol menü | aynı | aynı |
| Boş sayfa ekle ve doldur; dosyadan sayfa ekle; sayfa adı; sayfa sil | Tablonun başındaki sayfa düğmesinin kutusu (+ Sayfa) | aynı | aynı |
| Sekme adı, sayfa başlığı, kolon adı, sütun sırası | Sekmedeki kalem; sayfa kutusu › Başlıkları Düzenle; Ayarlar | aynı | aynı |
| Senkron durumu, kaynak adı, "45 kayıt · 13 kolon" | Sayfa düğmesinin kutusu | aynı | — |
| Rapor Al, Dışa Aktar, PDF / Excel, Fatura Ayarları | Üst satır; tablo başlığında ok simgesi; modüller | aynı | aynı |

## + Yeni menüsü (ayrı kopya; onu da gerçekten kaydedildi)
Yeni Kayıt, Yeni Cari, Yeni Satış Faturası (₺1.200), Yeni Alış Faturası (₺240), Çek / Senet Al, Çek / Senet Ver, Yeni Taksit Kartı, Yeni Ürün, Yeni Banka Hesabı, Görev Ata: 10/10 doğru pencere, bildirim çıktı, veri tabanında satır oluştu. Serbest sayfada Yeni Kayıt o sayfaya ekliyor. Tablo yokken "Önce bir veri kaynağı gerekli" diyor. Yetki: muhasebede Görev Ata, uzmanda Yeni Banka Hesabı, personelde kayıt dışındakiler yok; modüllerdeki yetkiyle uyumlu.

## Modüller, kutular, Yönetim
- 13 menü kalemi, sekmeleri, süzgeçleri ve Raporlar'ın 81 düğmesi: başlık, düğme, toplam farkı 0 (yalnız B4). Yönetim'in 10 sekmesi aynı; tek fark sürüm numarası.
- 8 kutunun sayısı açılan pencereyle aynı (önce ve gün sonunda). Kutuları Küçült şeridi eskisiyle aynı 4 sayı; yenileyince hatırlanıyor.
- Tahsilat Takvimi ve Bugün satırları aynı küçük kartı açıyor; Ödeme Gir ve Kartını Aç doğru yere gidiyor.

## Bildirimler
Tahsilat, kritik stok, mesaj, kurtarma anahtarı, lisans şeridi ve işlem sonucu bildirimi iki sürümde de çıkıyor, metin aynı. Yeni ekranda örttükleri yalnız sağ kartın alt bölümündeki düğmeler (taksit ₺, Taksit Kartını Aç, alan kalemleri; bildirim kapanınca erişilir); eskide 1536 / 1366'da Yeni Kayıt, Dışa Aktar ve kart düğmeleri de örtülüyordu. Üst satır, + Yeni, sayfa numaraları örtülmüyor.

## BAKILMADI
- Google Sheets'e gerçek bağlanma, wa.me / WhatsApp'ın açılması, gerçek yazdırma, e-Belge gönderimi (dış ağ yok).
- İkinci şirket, yıl sonu devrini yapma, yedekten geri yükleme, mobil ekran, iki kişinin aynı anda çalışması.
- Cari / stok / çek için Excel'den toplu yükleme, faturadan iade / iptal, çek tahsil / ciro / iade, POS tanımlama, vergi ödemesi: pencereleri açıldı, kaydedilmedi.
- İcra, Sheets, devir, boş ve Excelsiz ofislerde yalnız ana ekran (1536) karşılaştırıldı; Haciz kaydı girilmedi.
- 1366×768'de yalnız ana ekran ve bildirimler; modül pencereleri 1920'de gezildi.
- Göreve ait sağ alt açılır bildirim görülmedi (yalnız zil penceresinde); kırmızı hata bildirimi üretilmedi (form içi hata yazısı görüldü, aynı).
