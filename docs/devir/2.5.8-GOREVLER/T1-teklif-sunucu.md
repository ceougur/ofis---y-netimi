# 2.5.8 / TEKLİF — sunucu: tablolar, uçlar, kabul, çıktı

Ad: `teklif-sunucu` · Dal: `ajan-258-teklif-sunucu` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `ORTAK-KOD.md`, sonra `docs/devir/2.5.8-TEKLIF-PLANI.md` (tamamı), sonra `plan-arastirma/teklif/harita-sunucu.md` ve `harita-baglar.md`.
Bu paket 2.5.8'in içindedir (S-258-6 = B, tek sürüm); çalışma dalına kabul edilince ana oturum alır. ORTAK-KOD'un "GÖÇ YOK" maddesinin istisnasıdır: göç 71 burada açılır (72, DEĞERSİZ paketine ayrılmıştır); yalnız ekleyici ve yinelenebilir yazılır.

## Yapılacak (sıra SABİT, her adım ayrı commit)
1. **UÇ SÖZLEŞMESİ** (ilk commit, kod değil): `docs/devir/2.5.8-DEVAM/teklif-sunucu/SOZLESME.md` — her ucun adresi, gövdesi, yanıtı, hata kodu ve iletisi; belge nesnesinin alanları. Ekran ajanı bununla başlar; sonradan değişen alan aynı gün buraya yazılır.
2. **Göç 71**: `trade_docs`, `trade_doc_lines`, `invoice_lines.order_line_id` + kısmi dizin (plan bölüm 4). Eski satır doldurulmaz. "70" yazan testler harita-sunucu T1'de; numarayı bilerek değiştirin, başka beklentiyi değil.
3. **`server/routes/offers.mjs`** (`/api/workspace/offers`): liste (tür, durum, tarih, arama, sayfa, alt toplam), oku, hesapla (`computeInvoice`; cari istemez), kaydet (teklif; ayrıca teklifsiz sipariş, aşağıda), düzenle (satır kimliği DURUR, sil-yaz yok), sil, reddet / geri al, kapat / yeniden aç, kopyala. Tarihte `movementDate` KULLANILMAZ; dönem kilidi yok. Süresi dolma OKURKEN hesaplanır; hiçbir GET veri tabanına yazmaz.
4. **Kabul** tek işlemde: aday cari denetimi SUNUCUDA (vergi no → telefon → ad; 11111111111 eşleşmeye girmez) → aday varsa 409 ve adaylar → seçim ya da "yeni aç" → cari + sipariş + teklif durumu birlikte. Cari Yönetimi yetkisi olmayan yeni cari açamaz. Miktar düşürülebilir, artırılamaz; teklifin aslı değişmez.
5. **Kalan**: tek toplu sorgu + `closedArchives` okuması (`order_line_id` sütunu olmayan arşiv 0 sayılır; açılamayan arşivde "hesaplanamıyor" + ileti). Fatura tarafı bu pakette YAZILMAZ; `order_line_id` dolu satırlar testte doğrudan veri tabanına konarak sınanır. Dışa açılan işlev: `orderRemaining(lineIds, { exceptInvoiceId })`; teklif-fatura ajanı bunu fatura yazma işleminin içinden çağıracak.
6. **Çıktı**: `server/lib/invoice-pdf.mjs`'e isteğe bağlı belge metinleri (başlık FİYAT TEKLİFİ / SİPARİŞ FORMU, No, geçerlilik, koşullar, kapanış cümlesi); verilmezse fatura, fiş, makbuz ve proforma BAYT BAYT aynı (eski kopyayla karşılaştırma testi). Başlıkta logo + Tabela Adı (`report-header` signLines; tabela boşsa unvan), altında telefon, e-posta, adres, vergi no her ayarda. İmza kutusu yok. Excel `buildXlsx` ile, tutarlar gerçek sayı. Liste PDF / Excel'i alt TOPLAM'lı.
7. **Bağlananlar**: iki yetki (Teklifleri Görme `offers.view`, Teklif Yönetimi `offers.manage`; yerleşik rollere fatura yetkisine göre, özel role göçle) · `WRITE_PERMISSIONS` · iz türleri, adları, silme ve arama listeleri · Silinenler (tür adı, geri yükleme) · devir sınıfı iki listede ("aynen": iki dosyada da) · `UNDO_COUNT_TABLES` · `DATA_AUDIT_TYPES` ("veri dışı") · Şirket Verisini Sıfırla · Destek Dosyası sayısı (ad yok) · cari ve ürün silme engeli · olay türü (`offers`, yetkisi olmayana gitmez; Anlık Durum'u yenilemez).

## "Yazmadığımı kanıtla" denetimi
Teklif ve siparişin her ucu çağrılır; önce / sonra `account_entries`, `stock_moves`, `payments`, `plans`, defter ve banka tabloları bayt bayt aynı, Mutabakat Testi geçer. Tek istisna kabulde açılan cari satırıdır.

## Testler
`test/teklif-258.test.mjs` (yaşam, numara, durumlar, süresi dolma — sahte saatle; teklifsiz sipariş: carisiz ve silinmiş cariyle reddedilir, tekliften doğan siparişle aynı kalan / kapatma / silme), `test/teklif-kabul-258.test.mjs` (aynı adlı iki kişi, vergi no'lu firma, iki kişi aynı anda, çift tıklama, yetkisiz), `test/teklif-cikti-258.test.mjs` (fatura çıktısı aynı; tabela üç ayarda; döviz; 500 kalem), `test/teklif-baglar-258.test.mjs` (7. adımın her satırı; sıfırlama sonrası iki tablo boş).
Komşular: harita-sunucu'daki bütün test adları + sema-kapisi-bs7, geri yükleme testleri (ders 10), devir-d4b1-sinif, devir-d4a13-sifirla-kapsam, gecmis-turleri-257, izin testleri, fatura-215 / 217, ebelge testleri (PDF).
10.000 teklifli dosyada liste ≤ 1 sn; satır başına sorgu yok.

## Son adım: "Siparişte" bilgisi (S-258-46 = A)
Stok listesi ve ürün önerisi yanıtına, yalnız açık siparişi olan üründe "siparişte" miktarı eklenir (açık siparişlerin faturalanmamış kalanı; 5. adımın toplu sorgusu, satır başına sorgu yok). Satışı durdurmaz, eksi stok sorusunu ve stok değerini değiştirmez; açık siparişi olmayan dosyada yanıt bayt bayt aynı. Ekranı teklif-ekran ajanı yapar.
S-258-44 ve 45 (kapora, taksit) bu paketin DEĞİL; teklif-fatura paketinindir.

## Teklifsiz sipariş (S-258-52 = A; 3. adımda yazılır)
`kaydet` ucu doğrudan sipariş de alır: cari ZORUNLU ve var olan caridir (elle yazılan alıcı reddedilir, nedeni yazılır; bu uç cari AÇMAZ), kaynak teklif boş, durum Açık. Kalan, düzenleme, kapatma, silme, numara, çıktı ve devir kuralları tekliften doğan siparişle aynıdır; silinince geri dönecek teklif yoktur. Sözleşmeye yazılır.

## YANITLAR (ana oturum doldurdu)
- S-258-44 = A (öneri) · Kaporalı taksitli satış: Kapora önce düşsün, kalan 25.000 taksitlensin: 5 × 5.000.
- S-258-45 = A (öneri) · Eski borcu da olan müşterinin kaporası: Bugünkü gibi: para en eski borçtan başlasın. İsterseniz tahsilatı sonradan o faturaya bağlarsınız.
- S-258-52 = A (öneri; AYNEN "a şıkkı") · Teklif yazmadan sipariş: Siparişler'de "+ Yeni Sipariş" de olsun, aynı form, cari baştan seçilir.
- S-258-46 = A (öneri) · Siparişteki mal stokta nasıl görünsün?: Ürünün yanında "Elde 10 · Siparişte 8 · Kalır 2" yazsın; satış durmaz.

