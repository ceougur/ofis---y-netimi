# Yeni ana ekrana geçiş planı

Durum (26.12.2026 16.05 TSİ): tasarım ONAYLANDI, YAPIM BAŞLADI. Kendi sürümü 2.5.6, tek başına (kullanıcının son kararı S-256-F2b); hesap düzeltmeleri ayrı sürümde. Taban v2.5.5. Dayanak: `../2.5.6-IS-LISTESI.md` F2 (kullanıcının sözleri AYNEN, Ş1–Ş9).
Kullanıcının ölçüsü (AYNEN): "Mevcut kullananlar bilgileri kaybolmadan geçebilecek mi en önemlisi o. Tüm özelliklerin butonların bağlanması falan gerekiyor kusursuzca"

## 1. Dört ilke
1. DÜĞME TAŞINIR, YENİDEN YAZILMAZ. Bugünkü düğme (kimliği, sınıf adı, tıklanınca çalışan kodu) yeni yerine konur. Yeni düğme yalnız bugün olmayan iş için yazılır (Bugün sekmesi, dört yeni kutu).
2. VERİYE DOKUNULMAZ. Veri tabanı düzeni, kayıt / kaydetme istekleri ve yedek düzeni değişmez; bu iş göç (şema) içermez. Yeni kutuların sayıları yalnız OKUNUR.
3. KİŞİSEL AYARIN ANAHTARI DEĞİŞMEZ. Kolon sırası, genişliği, gizli / sabit kolon, sık görünüm, küçültülmüş kutular, değiştirilmiş menü / başlık adları, son açılan sayfa, rapor dönemleri aynı adla okunur.
4. HESABA DOKUNULMAZ (Ş9). Bu paketin farkında bakiye, taksit, fatura, stok, kasa, banka, defter, rapor ve devir hesabının kodu yer almaz. Yeni kutunun sayısı yeni bir hesapla değil, o modülün bugün kullandığı hesapla gelir. Hesap kodunda değişiklik gerekirse iş durur, kullanıcıya sorulur.

## 2. Güncellemede bilgi neden kaybolmaz (yayındaki 2.5.5'te koddan okundu)
- Program dosyaları ile veri ayrı klasörlerde durur; güncelleme yeni sürümü kendi klasörüne açar, veri klasörünü değiştirmez.
- Her güncellemeden önce ofisin veri dosyası yedeklenir (`guncelleme-oncesi-<sürüm>`). Yedek ALINAMAZSA güncelleme kurulmaz, eski sürüm çalışmayı sürdürür (`server/lib/update-orchestrator.mjs:306-311`).
- Yeni sürüm açılmazsa program eski sürüme döner; veri tabanı düzeni büyümüşse o yedeğe döner (aynı dosya, `trial`).
- İkinci şirketin yedeği de alınır; onun yedeği alınamazsa güncelleme durmaz, şema kapısı şirketi korur (2.5.0 BS-7). Bu iş göç içermediği için o yol da işlemez.
- Kalıcı testler: `test/update-flow.test.mjs`, `test/guncelleme-gercek.test.mjs` (Linux ve Windows, her push).

## 3. Bugünkü düğmelerin yeni yeri
Sayım: `envanter.mjs`, çalışan 2.5.5, yönetici, kayıt seçili, 1920 × 1080 → tablo satırları dışında 152 görünür denetim. Üstüne gelince / tıklanınca açılanlar: `envanter2.mjs`.

| Bugün | Yeni ekranda | Ne değişiyor |
| --- | --- | --- |
| Logo, "DestekOfis" yazısı, altındaki alt başlık ("Ofis Yönetimi"; sektöre göre değişir, yönetici kalemle değiştirir) | Sol menünün başında, ince çizgiyle ayrı | Sekme gibi durmasın diye kutusuz; D ile yazı yan yana (tanıtım görsellerindeki düzen). Bugünkü gibi tıklanmaz. Alt başlık iki satıra sığar (144 sektörün hazır başlıklarında en uzunu 28 harf); daha uzunu ve 640 pikselden alçak ekranda ikinci satırı … ile kısalır, üstüne gelince tamamı okunur |
| Haciz Uyarıları (yalnız icra takibi açık ofiste, rozetli) | Sol menüde, Banka'nın altında, 14. kalem | Bugünkü yeri; en alçak ekranda simgeler küçülür, kalem düşmez |
| Sol menünün 12 kalemi, rozetler | Solda, aynı sırada | Her ekran boyunda AYNI dar sütun: simge üstte, ad altında (Ş5). Ekran alçaldıkça yalnız simge küçülür |
| Ayarlar (veri yükleme, sayfalar, bağlı tablo) | Sol menünün son kalemi | Yeri aynı, görünüşü menüyle bir |
| Kullanıcı menüsü (Profil, Parola, Yönetim, Başlarken, Çıkış) | Sol altta "Yönetici" düğmesinin içinde; tıklayınca açılır (`g-kullanici-menusu.webp`) | Bugün beşi de sürekli görünür, yeni ekranda bir tık fazla (kullanıcıya söylendi, 26.12.2026). Adlar, sıra ve yetkiler bugünkü gibi: Yönetim ve Başlarken yetkisi olmayana çıkmaz |
| Şirket seçici, tarih | Üst satır, solda | Şirket solda kararı aynen (Anayasa) |
| Hızlı arama (Ctrl+K, Ctrl+Shift+F, Enter ilk sonuca git) | Üst satır | Kısayollar aynen |
| Rapor Al, bildirim zili | Üst satır, sağda | Aynı; Rapor Al bugünkü gibi yalnız Anlık Durum'u görende |
| — | + Yeni (üst satır) | YENİ düğme (bugün yok; önce yanlışlıkla "Aynı" yazılmıştı): Hızlı Arama'da bugün bulunan yeni kayıt işleri, aynı yetkiyle |
| Anlık Durum'u küçült | "Kutuları Küçült" | Bugün adsız ok; adı yazılır. Kişinin son seçimi hatırlanır (aynı anahtar) |
| Beş kutu (Nakit Kasa, Gerçek Banka, Toplam Alacak, Toplam Borç, Kritik Stok) | Üstte, renkli | Tıklayınca açılan aynı |
| — | Fatura, Çek / Senet, Taksitler kutuları | YENİ, yalnız okur; tıklayınca o modül açılır |
| Tahsilat Takvimi (gecikmiş, bugün, yaklaşan) | Kutuların altında tek satır + "Bugün" sekmesi | Hepsi "Bugün"de; her kart bugünkü gibi kaydı açar |
| Ödenen Toplamı, Teslim Tarihi özetleri | Tablonun alt satırı | Tıklanınca bugünkü ayrıntı açılır |
| Sayfa düğmeleri, + Sayfa (Excel, Google Sheets, Boş), sayfa adını değiştir | Tablonun başındaki sayfa seçici | Aynı menü; tek sayfada da seçici durur |
| Sekmeler, sekme adını değiştir / sil | Sayfa seçicinin yanında | Çok sekmede bugünkü gibi yana kayar |
| Tabloda ara, Veri Sağlığı (rozetli), Verileri Yenile, Sık Görünüm, Dışa Aktar, + Yeni Kayıt | Tablonun başında | Bugün de simge olanlar simge kalır; dar ekranda Dışa Aktar da simge olur |
| Kolon başlığı: + Ekle, Sırala, Sil; sürükleyerek genişletme, çift tık otomatik | Aynı yerde | Aynı kod |
| Satırda Değeri düzenle, Kaydı sil | Aynı yerde | Aynı kod |
| Yana kaydırma okları, sayfa numaraları, "1–20 / 44 kayıt" | Tablonun altında | Kolonlar hiçbir boyda sıkışmaz; sığmayınca yana kayar |
| Kart: WhatsApp, Not, Telefon, Görev, Belge, Düzenle | Sağda "Kart Özeti" sekmesi | Aynı düğmeler |
| Kartta kolon adı kalemleri, Kayıt Adını Değiştir | Aynı yerde, üstüne gelince | Aynı kod |
| Belgeler: + Belge Ekle, Yan Yana Gör, önizle, yazdır, indir, sil, WhatsApp seçim kutusu | Kart Özeti › Belgeler | Resimde dört iş üç nokta düğmesinde, dosyada yan yana |
| İşlem Geçmişi: düzelt, sil | Kart Özeti › İşlem Geçmişi | Aynı |
| Başlarken adımları | Sağda "Başlarken" sekmesi, yalnız adım kaldıkça | Excel yüklenince kaybolmaz (bugün kayboluyor); Gizle aynen |
| Sol alttaki durum kartı (Senkron aktif, dosya adı, kayıt · kolon) | Sayfa seçicinin açılan menüsünde | Bugün de düğmesi yok, yalnız bilgi |
| Lisans / deneme şeridi (Lisans Ekranını Aç, gizle) | Bugünkü yeri: altta, ortada | Aynı kod; tablonun alt satırını örtmesin diye yer ayrılır |
| Menü, başlık ve sekme adlarını değiştirme kalemleri | Adın üstüne gelince; yeri olmayan başlıklar §3c'de | Değiştirilmiş adlar aynen gelir |
| Sayfa altındaki "Kaynak özeti" oku ve "Arayüz tabloya göre inşa edildi › Tabloyu değiştir" | KALKAR, iş kaybolmaz | İkisi de Ayarlar penceresini açıyor; Ayarlar menüde |
| Tabloya / Menüye Atla (klavye) | Aynı | Aynı kod |

## 3a. Kullanıcının adıyla saydığı günlük özellikler (Ş7) — biri eksikse yayın yok
Kaynak: 2.5.5'in kodu (`client/assets/hof-documents.js`). Hepsi Kart Özeti › Belgeler'den açılır.
1. YAN YANA GÖR (iki ve daha çok belgede): Tümünü Seç; 1 / 2 / 3 / 4 yan yana (seçim hatırlanır); toplu İndir, Yazdır, WhatsApp; "+N belge daha" satırı da aynı pencereyi açar.
2. WHATSAPP GÖRSELİ: karttaki resim seçim kutuları → "N Resim Seçili" ve SEÇİMİ TEMİZLE (çizimde yok, kodda yeri olacak) → WhatsApp → işaretlenen kart bilgileriyle tek görsel → sohbete yapıştırıp gönderme. PDF / Excel seçilince çıkan açıklama da kalır. Aynı iş Yan Yana Gör penceresinden de yapılır.
3. Sürükleyip bırakarak belge ekleme.
Koruyan test bugün var ve GitHub'da koşuyor: `test/e2e/senaryo-wa-resim-254.mjs` (görseli piksel piksel okur). Yeni ekranda değiştirilmeden geçmeli.

## 3b. Yalnız bazı durumlarda çıkan parçalar (ilk sayımda YOKTU; 26.12.2026'da koddan bulundu)
İlk sayım programı tek durumda saymıştı: genel sektör, Excel sayfası, bir kayıt seçili, yönetici. Aşağıdakiler o durumda görünmediği için tabloda eksikti. Yerleri öneridir; P6 başında her biri açılıp görülür.
| Parça | Ne zaman çıkar | Yeni yeri |
| --- | --- | --- |
| Boş (serbest) sayfa ızgarası: hücre, formül, Σ toplam, satır / kolon ekle ve sil | "+ Sayfa › Boş" ile açılan sayfa | Tablonun yerinde, aynı ızgara |
| Karttaki Taksit Planı | Kişinin taksit kartı varsa | Kart Özeti'nde, bugünkü sırasıyla |
| Karttaki Haciz düğmesi (yedinci düğme) ve haciz kayıtları | İcra takibi açıksa | Kartın düğmeleri arasında; kayıtlar İşlem Geçmişi'nde |
| Tablodaki Filtrele düğmesi ve durum şeridi (Tümü, Devam ediyor, İcra aşamasında, Beklemede, Kapanmış, Temizle) | İcra takibi açıksa | Tablonun araçları arasında; şerit açılınca tablonun hemen üstünde |
| Sekme içindeki alt tablolar (ikinci düğme satırı) | Excel sekmesinde alt alta birden çok tablo varsa | Sekmelerin hemen altında ikinci satır; yalnız o sekmede çıkar |
| Akıllı denetim kutusu (düzelt / Yok Say) ve şüpheli satırın işareti | Kayıtta tutmayan bilgi varsa | Kartın üstünde; işaret satırın başında |
| "Bu kayıt bağlı Google Sheets'te artık yok" notu | Bağlı tabloda silinen kayıt | Kartın üstünde |
| Akıllı özet kartları, ilk yüklemeden sonraki sektör önerisi | Doğrulanmış kolon / yeni veri varsa | P6 başında görülüp yeri seçilir |
| Üst ve alt şeritler: arşiv yılı, lisans / deneme, veri düzeni uyarısı, "Yenile" | Devredilmiş yıl açıkken; lisansa ya da güncellemeye göre | Bugünkü yerleri |
| Şirket uyarısı, şirket listesi | İki şirketli ofis | Şirket seçicinin altında |
| Sağ alttaki bildirimler, sohbet penceresi | Vade, görev, ileti | Bugünkü yerleri; yeni ekranda hiçbir düğmenin üstünü örtmez |

## 3c. Değiştirilebilen başlıklar
Bugün yönetici sekiz başlığı ve modül adlarını kalemle değiştirebiliyor. KURAL (baş mimar kararı; 2.0.10'da tablo açıklaması için konan kuralın aynısı): yeni ekranda yeri olmayan başlık, ofis onu DEĞİŞTİRMİŞSE görünür, değiştirmemişse çizimdeki gibi sade kalır. Kimsenin yazdığı kaybolmaz.
| Başlık | Yeni yeri |
| --- | --- |
| Kenar Çubuğu Alt Başlığı | Logonun altında, her zaman |
| Operasyon Merkezi Başlığı ve modül adlarının kalemi | Kalem: menünün üstüne gelince çizginin yanında. Başlık: değiştirilmişse çizginin altında tek satır |
| Modül adları (en çok 32 harf) | Simgenin altında; sığmayan … ile kısalır, üstüne gelince tamamı okunur |
| Sayfa Başlığı | Sayfa seçicinin yazısı; açılan listede her sayfa kendi adıyla durur |
| Sekmeler Başlığı | Değiştirilmişse sekmelerin önünde |
| Tablo Başlığı, Tablo Açıklaması | Başlık: tek sekmeli tabloda sekme adının yerinde. Açıklama: bugünkü gibi yalnız yazılmışsa, tablonun başında |
| Özet Başlığı, Özet Açıklaması | Bugün de görünmüyor; değişmez |
Koruyan test bugün var: `test/e2e/senaryo-dokunmadan-genel.mjs` (alt başlık, sayfa ve sekmeler başlığı).

Yapımın teknik kararları ve paketleri: `YAPIM-TASARIMI.md`; dayanağı olan inceleme raporları `rapor/`.

## 4. Nasıl bozulur? (testler bu listeden çıkar)
1. Kolonlarını sıralamış, gizlemiş, genişletmiş, menü adını değiştirmiş ofis güncellenir → ayarların biri başa döner.
2. Bir düğme taşınır ama tıklanınca bir şey olmaz; ya da iki kez çalışır (iki kayıt, iki WhatsApp iletisi).
3. Yönetici olmayan kullanıcı para kutularını görür (bugün Anlık Durum yalnız yöneticide). Yetkisi olmayan modülün kutusu ya da menüsü çıkar.
4. Düzenlenen ama kaydedilmemiş kart, sekme değişince (Kart Özeti → Bugün) kaybolur.
5. Menü adı uzun yazılmıştır ("Taksitli Satışlar ve Tahsilat"); 12 sekmeli Excel; 40 kolonlu tablo; tutar kolonu hiç olmayan tablo.
6. Excel hiç yüklenmemiş ofis; yalnız Google Sheets bağlı ofis; boş sayfa; iki şirket arasında geçiş; yıl sonu devri sürerken açılan ekran.
7. Küçük ekran, %125 / %150 büyütülmüş Windows, iki ekranlı bilgisayar, telefon (mobil özet ayrı ölçülür).
8. İki kişi aynı kaydı açıkken biri değiştirir → kart ve kutular yenilenir mi?
9. Büyük veride açılış yavaşlar: üç yeni kutunun sayısı (ders 47, 53).
10. Güncelleme sırasında açık kalmış eski ekran yeni sunucuya istek atar.

## 5. "Kusursuz" nasıl kanıtlanır (kabul koşulları)
1. DÜĞME SAYIMI: `envanter.mjs` eski ve yeni ekranda, §3b'deki HER DURUMDA ayrı koşar (sektör, sayfa türü, bir / iki şirket, kayıt seçili / değil, arşiv yılı, şeritler); bugünkü her denetim yeni ekranda bulunur, görünür, tıklanır ve AYNI isteği gönderir. Eksik = 0. Kalkan iki kutu listede adıyla durur.
2. İKİZ DENEME (prensip §2 2c): aynı günlük iş (kişi gir → cari → fatura → taksit → tahsilat → kasa → belge → not → WhatsApp → rapor) biri eski biri yeni ekranda iki kopyada yürür; iki veri tabanı satır satır aynı çıkar.
3. GÜNCELLEME DENEMESİ (Ş1, Ş6): bütün sayfa, sekme, kolon, satır ve elle yazılmış değerler, resimler ve belgeler güncellemeden önce ve sonra tek tek karşılaştırılır, fark 0. 2.5.5'in gerçek koduyla üretilmiş, kişisel ayarları değiştirilmiş ofis (iki şirket, üç kullanıcı) yeni sürüme güncellenir; bütün kayıtlar ve bütün ayarlar aynı okunur. Geri dönüş de denenir.
4. BUGÜNKÜ EKRAN TESTLERİ: 217 dosyanın hepsi yeni ekranda koşar. Beklentisi değişen test tek tek, nedeniyle yazılır; silinen test yok.
5. DOKUNMADAN KAYDET: bütün düzenleme pencereleri (prensip §2 2a).
6. EKRAN BOYLARI: `sinir.mjs` 14 boy (1280 × 600 – 2560 × 1300): menü hepsinde aynı, modül adı 13 / 13 (icra takibi açıkken 14 / 14), logo sekmeden ayrı ve sığıyor, kesik tutar yok, kırpılmış düğme yok. 42 / 42 ölçüm. Çizimde bugün 0 kusur; aynı ölçü kodda da tutulur.
7. YETKİ: yönetici, muhasebe, personel; her biri için sayım ve ekran görüntüsü.
8. HIZ: açılış ve kayıt seçme, büyük veride önce / sonra.
9. MODÜL VE SEKME SAYIMI (Ş8): 152 denetimin sayımı yalnız ana ekranı kapsıyor. Kod başlamadan ÖNCE bugünkü programdan ikinci liste çıkarılır: sol menünün 12 kalemi, Haciz Uyarıları ve Ayarlar, her modülün içindeki bütün sekmeler, raporlar ve açılan pencereler; üç yetki için ayrı. Yeni ekranda her biri tıklanır, doğru başlıkla ve dolu açılır, hata yazmaz. Eksik = 0. Yeni kutular ile Bugün sekmesinin bağları da tıklanır.
10. HESAP AYNI (Ş9): (a) `git diff v2.5.5` → son aday: hesap kodunda değişiklik 0 satır; (b) aynı veriyle eski ve yeni ekran: cari bakiyeleri, Gecikmiş, taksit Kalan'ları, kasa, banka, stok, mizan ve bütün raporların toplamları kuruşu kuruşuna aynı, fark 0; (c) her kutudaki sayı, tıklanınca açılan modüldeki sayıyla aynı; (d) kâhin, mutabakat ve güvenilirlik testleri beklentisi DEĞİŞMEDEN geçer.
11. İKİ GÖZ (Ş10, kullanıcı istedi): son adayda, yayından ÖNCE, birbirinin raporunu ve yazanın notlarını görmeyen iki yeni ajan. İkisi de aynı veriyle 2.5.5'i ve adayı yan yana açar.
   Birinci göz ana ekrandan yürür (her düğme, sekme, kutu, sayı, yazı; §3–§3c'nin her satırı, her yetki). İkinci göz günlük işten yürür (prensip §10 listesi, her modülün içi) ve listeye bakmadan önce KENDİ listesini çıkarır.
   Çıktı: satır satır "eskide var / yenide var / aynı bilgi / aynı sonuç" tablosu. Eksik ya da farklı satır 0 olmadan yayın yok; bulunan her fark ana oturumda yeniden üretilir.

## 6. Açık kalanlar
- (KAPANDI, S-256-F2c = A) Yönetici olmayan kullanıcı: kutu satırı ve "Kutuları Küçült" yok, tablo yukarı gelir; Tahsilat Takvimi bugünkü yetkiyle durur; menüde yalnız yetkisi olan modüller. Çizim `h-personel-a.webp`, kaynağı `h.mjs`.
- Telefon görünümü ve renkli kutuların koyu / açık okunurluğu kodda ölçülecek.
