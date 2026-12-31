# Teklif → Sipariş: ekran ve çıktı haritası (kod d4ac996a8, yalnız okundu)

Kısaltma: INV = `client/assets/hof-invoices.js`, ACC = `client/assets/hof-accounts.js`, WS = `client/assets/hof-workspace.js`, CORE = `client/assets/hof-core.js`, CSS = `client/assets/hof-ui.css`, PDF = `server/lib/invoice-pdf.mjs`, RI = `server/routes/invoices.mjs`.

## 1) HAZIR PARÇA

| Parça | Nerede | Teklifte | Uymayan yanı |
|---|---|---|---|
| Kalem tablosu (kod, ad, miktar, birim, fiyat, isk., KDV, tutar) | INV:1203 `renderLines`, boş satır INV:608, kayıttan satır INV:609 | Aynı kolonlar ve görünüm | `view.form`, `body()`, iade, gider, tevkifat dalları içinde; ortak işlev değil |
| Stoktan seçme: yazınca liste, barkod + Enter, Tab ile çıkış | INV:1329 `searchItems`, 1359 `pickItem`, 2377 `pickByCode`, 2318 `formKey`; sunucu RI:4541 | Davranış aynen istenir | Uç `invoices.view` ister (RI:4542). Alış dışındaki boş sonuç yazısı "hizmet kalemi olur" der (INV:1351) |
| Öneri listesinin yeri | INV:1313 `placeHits` | Olduğu gibi ayrılabilir | `body()` bağı parametre olmalı |
| Stok kartı olmayan satır | RI:2175-2210 (`goods` yalnız `itemId` varsa) | Özel ölçü / hizmet satırı yazılır | Faturada HİZMET sayılır, stok düşmez (tuzak 4) |
| "+ Yeni Stok Kartı" | INV:837, 1385; sunucu yalnız alışta RI:2182 | Teklifte gerekmez | Satışta yok |
| Son fiyat ipucu | INV:1260 `priceHint`, 1282 `loadPrices`; RI:4562 | "Bu Cariye Son Satış" yararlı | Carisi olmayanda yalnız başka cariler + stok kartı gelir |
| KDV dahil / hariç, genel iskonto, tüm kalemlere KDV | INV:892-894, 2238 | Aynen | Stopaj ve Netten Brüte alınmaz |
| Döviz ve kur | INV:868-869; kur zorunlu RI:2069-2073 | Para birimi seçilir | Teklifte kur gerekmez; faturaya dönüşte o günün kuru sorulmalı |
| Hesap | `server/lib/invoice-math.mjs`:190 `computeLine`, 251 `computeInvoice` (saf, kuruş) | Teklif de BUNUNLA hesaplanır; fatura ile kuruş farkı çıkmaz | `/invoices/calc` KULLANILAMAZ: cari zorunlu (RI:2054, 1897), sıradaki fatura numarası ve e-Belge sorunu döndürür (RI:4585-4611). Ayrı uç gerekir |
| Yazıyla tutar | `invoice-math.mjs`:396 (dövizli, "Yalnız …") | Aynen | `plan-report.mjs`:39'da AYNI ADLI ikinci işlev var (makbuz, yalnız TL, küçük harf); yanlışı alınmasın |
| Ödeme bölümü (peşin, çek, POS, taksit) | INV:1433 `renderPay`, 1934 `payBody` | HİÇ alınmaz; yerine "Ödeme Koşulu" yazı kutusu | Tamamı deftere bağlı |
| Cari seçici | ACC:664 `picker` | Doğrudan kullanılır (`onPick`, `focusQuiet`, `setAccount`); faturadaki örnek INV:970 | Yazılan ad cari değilse serbest ad olarak KALMAZ; carisiz firma için ayrı alanlar gerekir |
| + Yeni Cari penceresi | ACC:2583 `newFor` → 1041 `editAccount`; `onSaved` 1219 | Teklif KABUL edilince ön dolu açılır | Ön doldurma yalnız ad, tür, telefon, kayıt tarihi, kayıt bağı, açılış (ACC:1055-1073). E-posta, adres, VKN, vergi dairesi TAŞINMAZ (1061-1064 yalnız `account`'tan okur) → genişletilmeli |
| Aynı ad / telefon uyarısı | ACC:829 `samePeople`, 1184-1199 | Kabulde aynen çalışır | Vergi no'ya bakmaz; uyarı yeni cari açmaya zorlamaz ama teklifi var olana BAĞLAMAZ, o cariyi açar (1188-1191) |
| Vergi no'dan cari bulma | `server/routes/accounts.mjs`:2517 `findByTaxNo` | Kabulde önce bu sorulur | `createForParty` (2529) cariyi SORMADAN açar; kabulde kullanılmaz |
| Alıcı kopyası | RI:1979 `partySnapshot` | Teklifte firma bilgisi aynı alan adlarıyla saklanırsa PDF (`partyLines` PDF:44) hazır çalışır | Cari satırı ister |
| Liste, süzgeç, sayfalama | INV:350 `renderList`, 306 `loadListOnce` (200'er, "Daha Fazla"), kapı CORE:795 `listGate`, tarih kutusu CORE:334 | Aynı kalıp | `hof-table.js` UYGUN DEĞİL: yalnız ortadaki Excel / Sheets tablosunun hücre ve sayfa araçları (1-10) |
| Pencere, kaydedilmemiş değişiklik sorusu | CORE:1274 `modal`; form kapsamı INV:222 | Aynen | — |
| Fatura PDF'i | PDF:360 `invoicePdf`, 57 `drawInvoice` | Logo (PDF:107), kalem tablosu, "SAYIN" bloğu (169), toplamlar (221), yazıyla tutar + not + IBAN (234-238), sayfa taşması, kaşe / imza (272-297), sayfa no hazır | Bölümler tek işlevin içinde, dışa açık değil. Başlık (34), "Fiş No" (303), "Bu belge proformadır" (242), "TESLİM ALAN" (281) ve dosya konusu "Fatura" (362) faturaya özgü |
| Tabela Adı | `server/lib/report-header.mjs`:76 `signLines`, 90 `pdf`, 96 `preamble`; ayar INV:3696 | Ekstrede `statementPdf(…, header.pdf())` (`routes/accounts.mjs`:1849) | Faturada BİLEREK yok (report-header.mjs:10). Tabela boşsa `null` döner → unvana düşülmeli. Firma satırlarında telefon / e-posta YOK (46-55) |
| Excel | `server/lib/xlsx-write.mjs`:116 `buildXlsx` | Belge biçimi bugünkü seçeneklerle çıkar: `preamble` = tabela, "FİYAT TEKLİFİ", No, tarih, firma; kolonlar = kalemler; `footers` = Ara Toplam, KDV, Genel Toplam; `footnotes` = koşul, not, IBAN. Tutarlar gerçek sayı olur (typedCell 37) | Logo, birleştirilmiş hücre, satır kaydırma, yatay / sayfaya sığdır yok; süzgeç oku ve donmuş başlık her zaman var (226, 230). Hepsi A kolonunda alt alta: sade ama okunur |
| `report-files.mjs` reportXlsx / reportPdf | :72, :33 | Teklif LİSTESİ için uygun | Belge için değil ("Oluşturma / Hazırlayan" satırı basar, 90) |
| PDF / Yazdır düğmeleri | `hof-plans.js`:381 `outputButtons`, CORE:129 `outputButton` | "PDF", "Yazdır", "Excel" aynı görünür | — |
| WhatsApp / e-posta | INV:3210 `sendWhatsapp`, 3191 `sendEmail`, 3201 `downloadPdf` | Aynı yol: PDF iner, hazır metinli sohbet / posta açılır, dosyayı KULLANICI ekler | `hof-doc-share.js` UYGUN DEĞİL: seçili tablo kaydının RESİMLERİNİ birleştirir (1-4, 223-225); PDF paylaşmaz |
| Sipariş → fatura | INV:684 `startForm` | `draft: {…, id: ""}` yolu cari, kalem, döviz, KDV türü, iskonto, not ve Sipariş No'yu doldurur (Düzenle aynı yolu kullanır, 686) | `HOF.invoices` dışa açmıyor (4309); `copyOf` Sipariş No'yu TAŞIMAZ (714). Satırın sipariş satırıyla bağı yok (`lineFrom` 609, `lineBody` 1898 bilinmeyen alanı atar) → kalan miktar için alan eklenmeli |

**Sol menü nasıl eklenir:** `SIDE_ITEMS` WS:1025 · simge WS:1012 çevresi · tıklama WS:1234-1245 · ad kalemi `server/lib/profile.mjs`:35-39 (yoksa "Bu başlık değiştirilemez") · renk `hof-home.css`:979-1024 · yeni yetkide gizleme kuralı CSS:1271 · betik `client/index.html`:34 (`?v=` şart, `test/asset-version.test.mjs`:14) · Hızlı Arama ve "+ Yeni" INV:4312-4323. Gizleme yalnız yetkiyle (`data-requires`, `hof-boot.js`:315) ya da sektör modülüyle (`module: "haciz"`, WS:1044). `hof-boot.js`'te sayfa ekleme yeri yok; sayfalar penceredir.
**Pro / Standart kilidi:** arayüzde ve sunucuda Pro denetimi bulunamadı (arama: "Pro", `'pro'`, edition). Kural: "Pro'ya özel" denmedikçe herkese (`docs/PRO-UZAKTAN-GORUNTULEME.md`:85) → teklif herkese açık.

**Ekran düzeni (CSS'ten hesap; ekranda ölçülmedi)**
- 1366×768: pencere 1280 px (CSS:10610), iç alan ≈ 1222; kalem tablosu en az 1022 (10673) → yana kaydırma yok. Yükseklik 732: başlık + kalem + alt bölüm sığmaz, pencere dikey kayar. Ödeme solda, Toplamlar sağda (10715).
- 390: iç alan ≈ 316 px; başlık alanları tek sütun (10650), ödeme / toplam alt alta (10799-10804); kalem tablosu 1022'de kalır, yalnız üçte biri görünür, yana kaydırılır (10672). Satırı karta çeviren kural yok. Telefon görünümünde (`client/mobil/*.js`) fatura ekranı bulunamadı.

## 2) TUZAKLAR

1. **Menü sırası testlerle kilitli.** Cari…Taksitler bitişik (`test/e2e/senaryo-215.mjs`:140), Banka Taksitler'in hemen altında (`test/banka-210-arayuz.test.mjs`:50), Haciz Banka'nın altında (`senaryo-ana-ekran-256.mjs`:707). Tam liste ve sayı 13 / 14 aynı dosyada 264, 277, 705, 909-911, 1153; ad listesi `test/insight.test.mjs`:510. Yeni kalem hepsini kırar ve sekiz ekran boyunda (28) sığma yeniden ölçülür (`hof-home.css`:1187 menüyü 14 kaleme göre ayarlar).
2. **Kolon genişlikleri sıraya bağlı**: CSS:10681-10687 `td:nth-child(4…8)`. `.hof-inv-lines` kullanılıp kolon çıkarılırsa genişlikler kayar.
3. **Fatura formunu ortaklaştırmak para ekranına dokunur**: `formInput` 2114, `formChange` 2208, `formClick` 2413 tek `view.form` üstünde; bütün fatura senaryoları komşu olur.
4. **Stok kartı olmayan teklif satırı faturada hizmet olur**, stok düşmez (RI:2183). Ayrıca adı stokla aynı satırın kendiliğinden bağlanması yalnız `goods_sale` senaryosunda (INV:2225); dönüşümde senaryo doğru seçilmezse stoklu mal atlanır.
5. **Fatura türü yapılırsa** (`INVOICE_KINDS`'a "teklif") liste, sayaç, rapor, e-Belge, devir hepsi onu fatura sanabilir; `docBody` / `documentInput` cari ister. Taslak faturayı teklif diye kullanmak da olmaz: numarasız ve carili.
6. **Canlı yenileme**: yeni adres `LEDGER_PATHS`'te (CORE:744-760) yoksa açık liste kendi yazımından sonra yenilenmez; `/invoices/…` altına konursa her teklif kaydı Kasa, Cari, Stok pencerelerini boşuna yeniler ve hesap ucu `READ_ONLY_POSTS`'a (CORE:763) yazılmalı.
7. **Arşiv (devredilmiş yıl)**: yeni okuma yetkisi `ARCHIVE_READ_PERMISSIONS`'a (CORE:54) eklenmezse arşivde ekran kaybolur; yazma bayrağı `ARCHIVE_WRITE_FLAGS` adlarıyla verilmeli (CORE:62).
8. **İz ve Silinenler**: ad / yetki eşlemesi `server/lib/audit-log.mjs`:73-88; geri alma türleri `server/routes/trash.mjs`:34, 526. Eklenmezse izde ad görünmez, silinen teklif dönmez.
9. **Devir**: ön denetimin fatura bölümü taslak FATURAYI sayar (`server/lib/devir/plan-reader.mjs`:722); teklif / sipariş için karşılığı yok.
10. **Yazım testi `server/lib`'i taramaz** (yalnız `client/assets/hof-*.js` ve `server/routes`, `test/yazim-duzeni.test.mjs`:156, 229) → PDF / Excel adları elle bakılır. `senaryo-211` CI'de koşmaz (`test/ci-kapi-listesi.test.mjs`:191-196); yeni pencere oradaki gezintiye (senaryo-211.mjs:502) elle eklenir ve elle koşulur.
11. **Yeni ekran senaryosu dört yere yazılır**: `package.json`, `ci.yml` adımı, `ci.yml`:424 `--beklenen`, `release.yml`; biri eksikse `ci-kapi-listesi` kırmızı (39, 67, 226).
12. **Dokunmadan Kaydet**: her PUT / PATCH / `/edit` çağrısı listede ve senaryoda olmalı (`test/duzenleme-pencereleri.test.mjs`:16, 20).
13. **Kılavuz**: yeni bölüm numarası 14-19'u kaydırır; "17. bölüm", "13. bölüm" göndermeleri (kılavuz html:140, 538, 542) ve `metin-denetle.mjs`:60-66 bozulur. Doğru yer: 13. Fatura içinde, e-Fatura başlığından (html:362) önce `<h3>Teklif ve Sipariş</h3>`; ardından PDF yeniden üretilir.
14. **Fatura PDF'ine teklif için dokunulursa** fatura, fiş, makbuz ve proforma çıktısı bayt bayt aynı kaldığı gösterilmeli.

## 3) EN BASİT YOL ÖNERİSİ

- **Ekran**: ayrı dosya `hof-teklif.js`, ayrı pencere, ortak CSS sınıfları. Kalem düzenleyicisi teklif için sade yazılır (stoktan seç, serbest satır, miktar, birim, fiyat, iskonto, KDV). Bedel: ~200-300 satır tekrar (tahmin). Karşılığı: çalışan fatura formu değişmez. Öbür seçenek (ortak bileşene ayırmak) daha temiz ama para ekranını yeniden sınatır; sonraki sürüme bırakılabilir.
- **Hesap**: ayrı uç, `computeInvoice` ile. Fatura ucu kullanılmaz.
- **PDF**: `invoicePdf`'e isteğe bağlı "belge metinleri" (başlık, No adı, bilgi satırları, kapanış cümlesi, sol imza kutusu) eklenir; verilmezse bugünkü çıktı. Satıcı adı yerine `signLines()`.
- **Excel**: `buildXlsx` değişmeden.
- **Paylaşma**: faturadaki WhatsApp / E-Posta kalıbı.
- **Faturaya geçiş**: `HOF.invoices`'a tek yeni giriş; form dolu açılır, kullanıcı görür ve Kaydet'e basar.
- **Cari açma**: `newFor` ön doldurması VKN, adres, e-posta ile genişletilir; önce VKN / ad / telefonla var olan cari sorulur.

## 4) KULLANICIYA SORULMASI GEREKENLER

**S1. Teklif nereden açılsın?** Örnek: müşteri aradı, teklif hazırlayacaksınız.
A) Fatura penceresinde **Teklifler** ve **Siparişler** sekmesi, "+ Yeni" menüsünde **Yeni Teklif** (ÖNERİ: menü kalabalıklaşmaz, Fatura yetkisi olan herkes kullanır) · B) Sol menüde ayrı **Teklif / Sipariş** kalemi (tek tık; menü 14 kaleme çıkar, küçük ekranda simgeler küçülür) · C) B gibi, ama Ayarlar'dan açılana kadar gizli.

**S2. "Yalnız Tabela Adı" seçiliyse teklifte telefon ve adres çıksın mı?** Örnek: tabelanız "Yıldız Market"; ekstrede yalnız bu yazıyor. Teklifi alan yeni firma sizi nereden arayacak?
A) Üstte Tabela Adı, altında telefon, adres, vergi bilgisi her zaman (ÖNERİ) · B) Ekstredeki ayar aynen: yalnız Tabela Adı · C) Teklif için ayrı ayar. (S-258-4 "ekstredeki ayarla" dedi; A onu genişlettiği için sorulmalı.)

**S3. Stokta kartı olmayan ürün faturaya dönerken ne olsun?** Örnek: teklifte elle "Özel Ölçü Masa" yazdınız, müşteri kabul etti.
A) Fatura formunda o satır hizmet gibi gelir, stok düşmez; isterseniz listeden ürün seçersiniz (ÖNERİ, bugünkü fatura kuralı) · B) Her böyle satırda "Stok kartı açılsın mı?" sorulur · C) Uç durum: stok kartı olmayan satır teklife yazılamaz.

**S4. Teklifin altındaki imza yeri?** Örnek: müşteri çıktıyı imzalayıp geri yolluyor.
A) Solda "Müşteri Onayı", sağda sizin kaşeniz; Fatura Ayarları'ndaki kutu kapalıysa ikisi de basılmaz (ÖNERİ) · B) Yalnız sizin kaşeniz · C) İmza yeri yok.

## 5) BAKILAMAYANLAR

- Ekran açılmadı: 1366 ve 390 ölçüleri CSS'ten hesap; ekran görüntüsü yok. Hiçbir test, PDF ya da Excel üretilmedi.
- Sipariş → fatura için `draft` yolu koddan okundu, DENENMEDİ.
- Şema sınıfı, geri yükleme, yedek ve devirin iç kuralları bu görevin dışında; yalnız ekranla kesişen satırları verildi.
- Yetki listesinin tamamı, `hof-boot.js` ve `hof-core.js`'in kalanı, `release.yml` içeriği okunmadı.
- Araştırma raporu (yaygın programlar) görülmedi; öneriler yalnız bugünkü koda dayanır.
