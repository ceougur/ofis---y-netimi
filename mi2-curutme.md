# MI-2 tasarımı — ÇÜRÜTME NOTU
Program: `ana-yk/son3` (1b62dd023). Betik ve çıktılar bu klasörde (`KOK=<program> bash kos.sh <betik>`). "Kopya" = `kopya/`: son3'ün git archive'ı + tasarımın index.html güvenlik satırı (denendi). Chromium 158, Linux, başlı.
Kısaltma: D = client/assets/hof-documents.js, W = client/assets/hof-workspace.js, T = tasarım bölümü.

## 1. DÜZELTİLMESİ GEREKENLER
### Yanlış kişi / yanlış bilgi
**1.1 Ofis ağında adlı sekme yeniden kullanılırsa resim ÖNCEKİ kişinin sohbetine yapışabilir.** T1 "adlı sekme yeniden kullanılıyor (1→2→2)" der, sonda ana bilgisayarda da istenir; T2.9 hangi sekme adının kullanılacağını yazmaz.
Denendi (sekme.mjs / .out; ikinci numaranın sayfası 3 sn gecikmeli): ofis ağı + adlı sekme → 2. basıştan 0,7 sn sonra Ctrl+V: "905001112233 sohbetine yapıştı" (istenen 905004445566). Her basışta yeni sekme (`_blank`) → hiçbir yere yapışmadı.
Yazılmalı: her basış YENİ sekme (`_blank`). Aynı ad ayrıca bugünkü fatura / ekstre WhatsApp sekmesini ezer: hof-invoices.js:3075 ve hof-whatsapp.js:417 `"hof-whatsapp"` adını kullanıyor. "SONRAKİ SÜRÜME: aynı sekmeyi yeniden kullanmak" satırı çıkmalı.
Gerçek WhatsApp Web'in geçiş süresi denenmedi; tehlike eski sayfa ekranda kaldığı sürecedir.

**1.2 `noopener` ile açılan sekme `null` döner; T2.9 "null dönerse: Tarayıcı engelledi" der.** Denendi (sekme.out son satır): sekme sayısı 1, dönen değer null. Bugünkü `openWhatsApp` (W:32) noopener kullanıyor; o satırı örnek alan kod her seferinde yanlış "engelledi" yazar.
Yazılmalı: noopener'sız aç, dönen pencerenin varlığına bak, sonra `w.opener = null` (bu son adım denenmedi).

**1.3 `waNumber` satır numarasını ülke kodu sanıyor: başka bir numara "geçerli" çıkıyor.** ayar.out: hücre "1. 0500 111 22 33" → öneri `105001112233`, valid; bugünkü kural doğru numarayı veriyor. "10500111223" (11 haneli kimlik no biçimi) de geçerli sayılıyor (alici.mjs:21). T2.9 bu düğmeyi tek tıkla sunuyor.
Yazılmalı: `+` ya da `00` ile başlamayan ve 905… olmayan numara hızlı düğme OLMAZ; elle yazılınca "Başına + ve ülke kodunu yazın" denir. `waNumber`'ın kendisi değişmez (elle ekstre yolu kullanıyor), kural bu pencerede eklenir.

**1.4 "Tümünü Sıfırla" kart işaretlerini SİLMEZ.** Önerilen anahtar `whatsapp.kart-alanlari.…`; sıfırlama `whatsapp` ile başlayan her ayarı korur (server/app.mjs:1448, 1523-1525).
Denendi (ayar.out): mode "all" sonrası bu anahtar `["EV SAHİBİ","TELEFON"]` olarak duruyor, başka önekli eşi silindi. Aynı sekme adıyla yeni tablo yüklenince (denendi: 200) ev sahibi adı ve telefonu İŞARETLİ gelir; karar "hiçbir alan kendiliğinden işaretli gelmez".
Yazılmalı: KEEP_SETTINGS'teki hiçbir önekle (office., client., whatsapp, invoice, company. …) başlamayan anahtar, ör. `kart-paylasim.…`.

**1.5 Pencere açıkken silinen resim yine gider.** T2.4 yalnız dosya isteği 404 dönünce uyarıyor; küçükler pencere kapanana kadar tutuluyor ve yeniden indirilmiyor.
Denendi (kart.out son satır): başka kullanıcı silince seçim 2 → 1'e indi, dosya 404 oldu, ama önceden indirilen resim bellekte duruyor ve çiziliyor. Yanlışlıkla eklenip silinen belge müşteriye gidebilir.
Yazılmalı: pencere belge listesi değişimini dinler; listeden düşen resim varsa düğmeler hemen pasif, görsel yeniden hazırlanır, adı yazılır. Aynı dinleme kart değerini de tazelerse T5'teki "eski fiyat gider" sınırı kalkar.

### Bozulan kullanım
**1.6 'Kime?' hızlı düğmeleri bugün bulunan numaraları kaçırıyor** (karar: "karttaki numara tek tıkla seçilir"). ayar.out, bugün → öneri: "0500 111 22 33 - 0500 444 55 66" 2 → 0 · iki boşlukla ayrılmış iki numara 2 → 0 · "Örnek Kişi A 0500 … (eşi 0500 …)" 2 → 0 · "0500 111 22 33 dahili 5" 1 → 0 · alt satırdaki ikinci numara 2 → 1.
Sütun adı deseni (W:1267) "İLETİŞİM", "İRTİBAT NO", "NUMARA", "EV SAHİBİ NO" adlarını tanımıyor; "CEPHE" ve "OTEL" ise eşleşiyor.
En dar çözüm: kart ALANLARININ hepsinde (belge adı, not, görev hariç) Türk cep numarası `extractPhones` ile aranır, sonuç `waNumber`'dan geçer, düğmede alan adı yazar. "+49 1512…" yanlışını önlemek için `+` ya da `00` ile başlayıp 90 olmayan parça önce ayrılır. "extractPhones KULLANILMAZ" cümlesi bu yüzden değişmeli.

**1.7 Excel güncellemesinde adı değişen sütunun işareti kaybolur.** T2.8 "asıl ad → işaret korunur" yalnız programdaki takma ad için doğru. ayar.out: ikinci dosyada FİYAT → FİYATI, program "benzer ad" diye eşledi, birleşince asıl ad FİYATI oldu.
`migrateSchema` (dataset.mjs:1089-1152) düzeltmeleri, takma adları, listeleri ve düzeni taşıyor; yeni ayar burada yok. Taşınmalı ya da "yeniden işaretlenir" diye BİLİNEN SINIR yazılmalı (sızma yönü yok, güvenli taraf).

### Karar dışı eklenen / metin
**1.8 İz ucu (T2.10) hiçbir kararda yok** ve lisans istisnası da istiyor. Tek belge indirme bugün iz yazmıyor (documents.mjs `/file`). En küçük çözüm: iz ucu olmadan. Kalacaksa kullanıcıya baş mimar yorumu diye gösterilmeli; sunucu `fields` adlarını o tablonun sütunlarıyla sınamalı, yoksa istemci ize değer yazdırabilir.
"Tam yol" sözü de yanlış: adreste `:key` var, READ_ONLY_ALLOWED'a desen gerekir (license.mjs:68-82).
**1.9 "Kopyalama 50-100 ms" küçük dosyayla ölçülmüş** (akis.out: 0,1-1,9 MB; T1'in kendi tablosunda gerçek görsel 7-13 MB). 16,5 MB görselle ölçtüm: çerçeve 199-244 ms, pano API'si 315-487 ms; sekme yine her denemede açıldı. Sonuç değişmiyor, sayı düzeltilmeli.
**1.10 "En çok 6 satır görünür" değil 7:** 7 belgede 7 satır, 8 belgede 6 satır + "+2 belge daha" (kart.out; D:91). T2.2'deki "6 satırdan sonrası" da buna göre.
**1.11 Çerçeveyle kopyadan sonra odak boşa (BODY) düşüyor** (kopyala-oneri.out `odak`); pano API'sinde düğmede kalıyor. Kopyadan sonra odak düğmeye geri verilmeli.

## 2. ATLANAN KOMŞULAR
Aramalar: `grep -rlE "hof-whatsapp|data-doc-|hof-gallery|wa\.me|extractPhones|hof-documents" test server client`; `grep -rnE "FROM settings|DELETE FROM settings" server`; `grep "iframe" client/assets/*.js`.
- Şirket sıfırlama: app.mjs KEEP_SETTINGS (1.4). Sütun göçü: dataset.mjs `migrateSchema` (1.7).
- `"hof-whatsapp"` adlı sekmeyi paylaşan fatura ve ekstre / hatırlatma yolları (1.1).
- W:222 Telefon penceresi ve W:1254-1273 kart / tablo telefon hücresi `extractPhones` + wa.me ile çalışıyor; tasarım dokunmuyor, doğru.
- Öbür çerçeveler: D:341, 373, 474; hof-invoices.js:3711; hof-plans.js:340; hof-reports.js:157. Yeni `frame-src` hepsini kapsar; hücre 21 yalnız belge PDF'ini sayıyor → fatura, taksit ve rapor yazdırması da eklenmeli.

## 3. KABUL HÜCRELERİ
- Hücre 12'nin verisi ayırt etmiyor: telefon hücresinde TEK numara var. "0500 111 22 33 - 0500 444 55 66" ve "1. 0500 111 22 33" eklenmeli (1.3, 1.6).
- Hücre 17 karardan değil SORU 2'den geliyor; yanıt gelmeden kesin beklenen yazılmamalı. Hücre 18-19'un iz kısmı da karardan gelmiyor (1.8).
- Hücre 20 ekrandan koşulamaz: `BILGI_YOLU` sabit; iki değer için birim testi ya da sınama kancası gerek.
- EKSİK: (a) ikinci numara, sayfa geç gelirken hemen Ctrl+V → ilk kişiye yapışmaz; (b) Tümünü Sıfırla + aynı adlı tablo → işaret 0; (c) pencere açıkken başkası seçili resmi siler → görselde yok; (d) Excel'de sütun adı değişir → 1.7'de seçilen davranış; (e) A'da resim tikli, B'ye geç → B'nin düğmesi B'nin numarasını açar; (f) gerçek boy fotoğraf (≥ 10 MB görsel) ile kopya + sekme.

## 4. ÇÜRÜTÜLEMEYENLER
- Bugünkü güvenlik kuralı ofis ağında kopyalamayı engelliyor; önerilen satırla görsel tam ölçüsünde yapışıyor. Programın gerçek penceresi (`HOF.modal`) içinden, 16,5 MB görselle iki adreste denendi (kopyala-bugun.out, kopyala-oneri.out).
- İzin satırı gerekenden geniş değil. CSP'ye dokunmayan üç yol denendi: sayfadaki resmi seçip kopyalama, copy olayına dosya koyma, boş çerçevede seçme → hepsinde "ok: true" ama yapışan resim YOK. `'self'` şart: onsuz belge PDF'i engellendi (kart-selfsiz.out), onunla ihlal yok (kart.out).
  Dikkat: bu yollarda `execCommand` true döndüğü hâlde resim gitmedi; dönüş değeri yalnız HAZIR resim çerçevesinde anlamlıdır.
- Açılır pencere engeli açıkken kopyadan sonra sekme açılıyor (büyük görselde de, iki adreste).
- Belgeyi görmek ve indirmek yalnız giriş istiyor; yükleme yetkisi olmayan kullanıcı da görselini zaten indirebiliyor (documents.mjs `requireUser`) → yeni yetki gerekmiyor.
- Panodaki yazı kısmında yalnız geçici blob adresi (ofis ağı adresiyle) ve ölçü var; ad, telefon, dosya adı yok (kopyala-oneri.out `html`).
- "+49 1512…" → 905123456789 yanlışı doğru; kod v2.5.2 ile aynı. Kart ham, tablo biçimli fiyat gösteriyor; tabloda da yalnız FİYAT biçimleniyor, "DEPOZİTO 25000" ham (kart.out) → SORU 1'in metnine eklenmeli.
- Tik yokken kart düğmesinin bugünkü yolu değişmiyor (tasarım satırları aynen bırakıyor; kod yazılmadığı için ekranda denenmedi).

## 5. GÖSTERİLEMEDİ / OKUNMADI
- Gerçek WhatsApp, Edge, Windows: denenmedi. "Seç + düğmeye bas" şartı pencere yüzünden iki basış oluyor; tasarım bunu risk yazmış, SORULAR'a alınmamış → kullanıcıya gösterilmeli.
- "Geç çerçeve ara sıra düşüyor (3'te 1)" yalnız onların çıktısından okundu, yeniden üretilmedi. Hazırlama süreleri, EXIF, 108 MP, `--app` penceresi yeniden koşulmadı.
- Serbest sayfa kartı, arşiv yılı, salt okunur lisans: denenmedi. hof-free.js okunmadı.
- SONRAKİ SÜRÜME: kart tikinde liste yeniden çizilince klavye odağının korunması.
