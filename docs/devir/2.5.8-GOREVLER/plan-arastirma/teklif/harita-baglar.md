# Dönüşüm ve bağ haritası (2.5.8 Teklif → Sipariş → Fatura)
Taban: d4ac996a8. Yalnız kod okundu; test / sunucu koşulmadı. Kısaltma: INV = server/routes/invoices.mjs, STK = server/routes/stock.mjs, ACC = server/routes/accounts.mjs, MIG = server/lib/migrations.mjs, UI = client/assets/hof-invoices.js.

## 0) Sonuç
- Bağ SATIRA kurulur: fatura kalemi sipariş kalemini gösterir (`order_line_id`); örneği bugün var: iade kalemi (`origin_line_id`, MIG:1001, 1030).
- Kalan SAKLANMAZ, sorguyla bulunur: sipariş miktarı − kaydedilmiş (`issued`) faturalardaki miktar. Örnek `returnedQty` (INV:665-674). İptal / silme / geri yüklemede ayrıca iş çıkmaz.
- Tek istisna yıl sonu devri: devredilen yılın faturası yeni dosyada yoktur; "devirden önce faturalanan" satırda taşınmazsa kalan yanlış açılır (2. bölüm, T1).

## 1) HAZIR PARÇA
| Parça | Yer | Teklif / siparişte kullanım | Uymayan yanı |
|---|---|---|---|
| Taslak fatura | `writeDraft` INV:3963-4039 | Stok, cari, Kasa, taksit yazmaz; numarasız | Cari zorunlu (`documentInput` → `accountOf`, INV:2054); teklif carisiz de olur → teklif faturanın türü olamaz. ≤ 31 Aralık taslağı devri durdurur (lib/devir/preflight.mjs:329-337) |
| Kaydetme | `writeIssued` INV:3683-3953 | Dönüşümün tek yazım yolu olmalı: tek işlemde stok (3852), cari borcu (3878), peşin (3880-3887), çek / senet (3894-3906), taksit kartı (3930) | Sipariş bağını bilmez |
| Dolu form açma | UI:609 `lineFrom`, UI:753 "Kopya hazır" | "Faturaya Dönüştür" = formu siparişin KALANIYLA dolu açmak; kaydı kullanıcı yapar | Kopyala bağı taşımamalı (iade bağı da taşınmıyor: `keepOrigin`, UI:627, 724) |
| İade kalanı | INV:2142-2153 (`return-exceeds`) | "En çok X faturalanabilir" iletisinin örneği | Denetim yazma işleminin DIŞINDA (T3) |
| İade seçim listesi | `returnable` INV:4269-4305 | Kalemleriyle "faturalanacak siparişler" listesinin örneği | Sipariş için arşiv okuması yok |
| Gelen e-Faturayı alma | INV:6729-6788 | "Bir belge bir kez alınır" örneği; vergi no ile cari bulma ya da açma (6745, 6749) | Bağ belgeye; parça parça almaz |
| İstek kimliği | INV:4657-4669; ömrü 30 gün, lib/idempotency.mjs:91 | Çift tıklama ikinci belge açmaz | Yalnız aynı formu tanır; iki kişiyi ayırmaz |
| Sürüm denetimi | `assertInvoiceVersion` INV:650; lib/row-version.mjs:36-44 | Siparişi iki kişi düzenlerse 409 | Gövdede sürüm yoksa denetlemez |
| Sipariş No / Tarihi | MIG:968-969; INV:2120-2121, 3789, 4006; UI:875-878, 2936 | Dönüşümde kendiliğinden dolar; PDF (lib/invoice-pdf.mjs:152), e-Belge (lib/einvoice/ubl-tr.mjs:237), aramada var (INV:1814) | Serbest yazı, 60 karakter; bağ DEĞİL. e-Belge'ye tek sipariş yazılıyor |
| İrsaliye No | MIG:970; INV:2122-2126; ubl-tr.mjs:241; 7 gün uyarısı INV:4316 | 2.6.0'a kadar aynen | — |
| Son fiyat / mevcut | INV:4553, 4562 | Teklif satırında öneri | — |

### Bugünkü yaşam
- **Kaydet:** tarih ileri olamaz (INV:2057). Stoksuz (yalnız ad yazılmış) kalem satışta geçer, stok hareketi yazmaz (INV:2179, 2186).
- **Düzenle:** `editInvoice` INV:1294; eski etkiler geri alınır, yenisi yazılır. Kalemler SİLİNİP YENİ KİMLİKLE yazılır (INV:3808, 3845, 3869). İadesi varsa, e-Belge gönderildiyse, taksitinden tahsilat varsa ya da dönem kilitliyse kapalı (`modifyBlock` INV:1266-1281).
- **İptal:** `cancel` INV:4128; etkiler kalkar (`reverseEffects` INV:4049-4066), durum `cancelled`, kalemler kalır. İade varken 409 (INV:4156).
- **Sil:** önce iptal, sonra belge kalemleriyle Silinenler'e (INV:4892-4933). Faturayı iade / e-Belge / kilit / mahsup edilmiş KDV ayı / taksit tahsilatı durdurur (`deleteBlock` INV:4855-4890).
- **Geri Yükle:** kaydedilmiş belge ETKİSİZ, "İptal Edildi" döner; taslak taslak döner (INV:4992-4995).
- **İade:** kalan = asıl − kaydedilmiş iadeler; iptal edilen iade sayılmaz (INV:669).

### Bağ bağ: üç durum
| Bağ | Aynı şeyi iki kez | İki kişi aynı anda | Fatura silinince |
|---|---|---|---|
| Sipariş → Fatura | BUGÜN HİÇBİR ŞEY önlemiyor (Sipariş No serbest yazı; aynı numara ikinci faturaya sorulmadan girer). Gerekli: kalan sorgusu | Yazımlar sıraya girer (`BEGIN IMMEDIATE`, lib/db.mjs:506) ama kuralı kimse sormaz. Gerekli: kalan `writeIssued`'ın işlemi İÇİNDE yeniden okunur, 409 | Sorguyla kendiliğinden açılır |
| Fatura → İade (örnek) | `returnedQty` (INV:2142-2153) | Denetim yazmadan önce (T3) | Arşiv dahil sorguyla |
| Gelen e-Fatura → Alış | `state = 'imported'` 409 (INV:6733), uuid tekil (MIG:1058) | Durum gövde okunmadan ÖNCE bakılıyor (6733), sonra `await readJson` (6744); işlem içinde yeniden bakılmıyor — denenmedi | Kutu yeniden "Yeni" (INV:4921) |
| Taslak → Kayıt | Durum işlemin içinde yeniden okunur (INV:3812-3813) | Aynı satır + sürüm (INV:4711, 4721) | — |
| Teklif → Sipariş | Yeni; teklifte `siparis_id` tek olmalı, Taslak → Kayıt örneğiyle durum işlem içinde okunur | aynı | Sipariş silinince teklif yeniden açılmalı (Gelen e-Fatura örneği) |
| Teklif kabulü → Cari | Vergi no eşleşmesi var (ACC:2517); ad / telefon bu ajanda okunmadı | Cari açma + teklif durumu AYNI işlemde (INV:6748-6749 örneği) | — |

### Kapora
- Bugün: cari kartı + Tahsilat, faturasızsa avans. Sonra kesilen AÇIK HESAP faturayı kendiliğinden kapatır: bağsız ödeme vadesi en önce gelen borca, artanı sonra doğan borca doğduğu gün (lib/obligation-queue.mjs:5-9 S2, karar 1). Müşterinin eski borcu varsa kapora önce ONU kapatır.
- Bağ sonradan kurulabilir: tahsilat düzenlenip "Kapatılacak Fatura" seçilir (ACC:1670, 1748); taslak, iptal ve TAKSİTLİ faturada reddedilir (`invoiceLink` ACC:1389, 1392). Fatura iptalinde bağ düşer, para avans kalır (INV:4202).
- Fatura formu avansı SÖYLEMEZ (UI'da "avans" sözcüğü yok). Kullanıcı kaporayı faturada "peşin" yazarsa Kasa'ya İKİNCİ KEZ girer (INV:3880-3887).
- Taksitli satışta kart faturanın peşinden kalanının TAMAMIDIR (`payment.rest`, INV:2304, 3930); kapora tutarı küçültmez, ilk taksitleri kapatır (obligation-queue.mjs S50; routes/plans.mjs:302).
- Hazır doğru yol: fatura açık hesap kaydedilir, sonra carinin mevcut borcu taksitlendirilir; sınır bakiyedir, avans düşülmüştür (`coverageOf` plans.mjs:883-903).
- Sipariş iptalinde iade: cari kartından − Ödeme ("iade ya da avans olarak yazılır", hof-accounts.js:1365); ayrı belge gerekmez.

### Stok ayırma
- Mevcut her yerde stok hareketinden (`stockLevel` lib/accounts.mjs:245). Eksi sorusu ÜÇ ayrı yerde: fatura STK:834-842 (`invoiceStock.add`), fatura Düzenle INV:1433-1441, stoktan satış STK:417-422. İletiler ayrı; ekranda "Yine de" yolu UI:2746.
- "Ayrılan" eklenirse ayrıca: ürün araması INV:4553, son fiyat kutusu INV:4262, stok listesi / PDF / Excel (STK:121, 284, 305), ürün kartı (STK:101), rozet (STK:872), raporlar (report-center.mjs:3027, 3086, 3136), özet ekranı (overview.mjs:167), mobil (client/mobil/app.js:53; lib/mobile-sync.mjs:152-156).
- `stockLevel`'e ya da `stock_moves`'a KARIŞTIRILMAMALI: stok değeri, defter ve Mutabakat aynı miktarı okur. Ayrı "Siparişte" sayısı olur; fatura kendi siparişinin ayırdığını engel saymamalıdır.

### Döviz ve e-Belge
- Kur faturada elle yazılır (INV:2070), faturanın tek kuru vardır (MIG:944). Tekrarlayan fatura şablonun ESKİ kurunu taşır (INV:4485); sipariş dönüşümünde bu örnek alınmamalı.
- Gönderilmiş (işleniyor / iletildi / kabul / red / iptal) e-Belge düzenlenmez (E_SENT INV:1218, 1274) ve silinmez (INV:4873, 4876). REDDEDİLMİŞ e-Fatura `issued` kalır → İptal Et yapılmadan siparişin kalanı açılmaz; sipariş kartı nedenini yazmalı.
- Tek `OrderReference` yazılıyor (ubl-tr.mjs:237). Birden çok siparişte ne yazılacağı şemadan doğrulanmadı.

## 2) TUZAKLAR
- **T1 DEVİR (en önemlisi):** yeni yıl dosyasında ≤ 31 Aralık faturaları silinir (lib/devir/apply.mjs:528-529). 100'lük siparişin 60'ı Aralık'ta faturalandıysa yeni yılda kalan 100 görünür → ikinci kez faturalanır. İadede aynı sorun arşiv okunarak çözülmüş (INV:2143). Siparişte devir, satıra "önceden faturalanan" miktarını yazmalı; Devri Yenile de bunu yeniden kurmalı.
- **T2 KALEM KİMLİĞİ:** faturanın kalemi her Düzenle'de yeni kimlik alır → bağ yalnız fatura kalemi → sipariş kalemi yönünde olur, tersi KOPAR. Sipariş Düzenle'si fatura gibi sil-yaz YAPMAMALI; satır kimliği durmalı.
- **T3 YARIŞ:** iadede miktar `documentInput`'ta denetleniyor; kayıttan önce EDM beklemesi var (INV:4683), `writeIssued` yeniden bakmıyor. Koddan okundu, DENENMEDİ; iki kişi aynı kalemi aynı anda iade ederse fazla iade geçebilir (e-Belge açıkken). Siparişte bu örnek kopyalanmamalı.
- **T4 BAĞIN TAŞINACAĞI YERLER** (biri unutulursa bağ sessizce kopar): LINE_SQL INV:634 · `linesInput` 2177-2215 · INSERT 3869 ve 4030 · taslağı kaydetme / Seçilenleri Kaydet eşlemesi 4712 · UI `lineFrom` 609, `lineBody` 1898. TAŞINMAYACAK: Tekrarla 4484, Kopyala UI:627. Silinenler sütunları kendiliğinden taşır (4904-4915, 5003).
- **T5 CARİ DEĞİŞİMİ:** Düzenle'de fatura carisi değişebiliyor (INV:1320-1325 yalnız para bağına bakar) → siparişe bağlı faturada reddedilmeli.
- **T6 CARİ / ÜRÜN SİLME:** cari silme engeli tablo listesinden sayar (lib/account-movements.mjs:15), ürün engeli yalnız faturalı stok hareketine bakar (STK:357). Açık siparişli cari ve ürün silinebilir kalır.
- **T7 TABLO SINIFI:** yeni tablo iki listeye yazılmazsa devir uygulanmaz ve test kırılır: DEVIR_TABLE_CLASSES (lib/devir/plan-reader.mjs:52-63), APPLY_RULES (apply.mjs:41-78). Değişiklik damgası tabloları ve iz türleri plan-reader.mjs:178, 185.
- **T8 SIFIRLA:** MOVEMENT_TABLES (server/app.mjs:1495) — girmezse sıfırlanan şirkette sipariş kalır.
- **T9 SİLİNENLER:** tür adları (routes/trash.mjs:17), geri yükleme kolu (trash.mjs:526 fatura örneği). Sipariş geri yüklenince bağlı faturalar yeniden sayılır; faturası olan sipariş silinmemeli (iade örneği INV:4872).
- **T10 PARA TABLOSU DEĞİL:** FINANCIAL / SCOPE_TABLES'a (lib/db.mjs:100, 245) eklenmez; siparişin bağı kalem tablosunda olduğundan fatura yazımı bugünkü kapıdan geçer.
- **T11 YETKİ, OLAY:** fatura yetkileri lib/permissions.mjs:73-75, 218-220; olay `publishAll` INV:3954-3961. Fatura kaydı / iptali açık sipariş ekranını da yenilemeli.
- **T12 BİRLEŞTİRME:** faturada tek para birimi, kur, KDV dahil / hariç ve genel iskonto var (MIG:943-946). Bunları farklı iki sipariş tek faturada birleşemez (satır iskontosuna çevirmek kuruş farkı doğurur).

### Testlere giriş
- Dokunmadan Kaydet: `oku` bütün tabloları okur (test/e2e/dokunmadan-ortak.mjs:12-18), yeni tablo kendiliğinden karşılaştırılır. Gerekenler: teklif ve sipariş pencereleri için yeni adım; senaryo-dokunmadan-fatura.mjs'e SİPARİŞE BAĞLI taslak ve kaydedilmiş fatura (T4'ü yakalayan sınama).
- İkiz: YOLLAR'a (test/fixtures/ikiz-257.mjs:27-47) sipariş-fatura-iptal, -sil, -iade-iptal, -sil-geri; `T.dosya` sipariş kalanını okumadığı için "kalan" karşılaştırmaya EKLENMELİ, yoksa bozulan bağ yeşil görünür.
- Rastgele: test/guvenilirlik/rastgele.mjs şirket / cari / Kasa / banka sürer, fatura sürmez (başlık notu, 1-20) → sipariş için ayrı küçük üreteç: sipariş, parça fatura, düzenle, iptal, sil, geri yükle, iade, devir; beklenen: hiçbir an Σ faturalanan > sipariş (izinli fazla hariç).

## 3) EN BASİT YOL ÖNERİSİ
1. Ayrı tablolar: belge (teklif / sipariş) + satır; `invoice_lines.order_line_id` ve satırda "devirden önce faturalanan".
2. Dönüştür = fatura formunu kalanla dolu aç; kaydedilene kadar hiçbir şey değişmez. Yeni para yolu yok.
3. Kalan ve durum (Açık / Kısmen / Tamam) sorguyla; denetim `writeIssued` işleminin içinde.
4. Taslak fatura kalanı düşürmez; siparişte "taslakta 40" yazar, ikinci taslak kaydedilirken durur.
5. Kalanı bırakma: siparişte "Kapat"; geri açılabilir.
6. Kapora: siparişe para alanı yok; + Tahsilat, fatura formunda "Carinin avansı: X TL" cümlesi.
7. İlk sürümde bir fatura = bir sipariş; satır bağı birleştirmeye hazır kalır.
Bedel: sütun göçü, T4'ün yerleri, devir kuralı. Seçenek (saklanan sayaç) daha ucuz görünür ama iptal, sil, düzenle, toplu iptal ve devirde ayrı ayrı güncellenmek ister; biri unutulursa kalan yanlış olur.

## 4) KULLANICIYA SORULMASI GEREKENLER
1. **Kaporalı taksitli satış.** 30.000 TL'lik sipariş, 5.000 kapora, 5 taksit. Bugün kart 5 × 6.000 olur, kapora ilk taksitin 5.000'ini kapatır (koddan okundu, koşulmadı). A) Kalan 25.000 taksitlensin, 5 × 5.000 (ÖNERİ; para kuralı, kullanıcı kararı şart) · B) Bugünkü gibi · C) Siparişten taksitli fatura bu sürümde yok; fatura kaydedilir, cari kartından taksitlenir.
2. **Kapora hangi borcu kapatsın?** Müşterinin eski 3.000 borcu var, sipariş için 5.000 verdi. A) Bugünkü kural: önce eski borç; isterse sonradan Kapatılacak Fatura seçilir (ÖNERİ) · B) Kapora siparişe bağlansın, yalnız onun faturasını kapatsın (yeni para bağı, büyük iş) · C) Program tahsilatta sorsun.
3. **İade gelince.** 100 sandalyenin 100'ü faturalandı, 10'u iade. A) Sipariş Tamam kalır; yenisi istenirse yeni sipariş (ÖNERİ) · B) Kalan 10 yeniden açılır · C) İadede sorulur. (İptal / silmede kalan her durumda açılır.)
4. **Siparişten fazla.** 100 sipariş, 110 teslim. A) Program sorar, onayla geçer (ÖNERİ; eksi stok sorusu gibi) · B) Hiç geçmez · C) Sormadan geçer.
5. **Stok ayırma.** Stokta 10 masa, 8'i siparişte; tezgâhta 5 satılıyor. A) "Siparişte 8" bilgisi görünür, satış durmaz (ÖNERİ) · B) Program sorar · C) Ayırma yok.
6. **Dövizli sipariş.** 1.000 USD, siparişte kur 40, fatura günü 42. A) Fatura günü kuru yazılır (ÖNERİ) · B) Siparişteki kur · C) Siparişte seçilir.
7. **Aynı müşterinin iki siparişi tek faturada?** A) İlk sürümde bir fatura bir sipariş (ÖNERİ) · B) Para birimi ve KDV biçimi aynıysa birleşsin · C) Uç nokta, böyle kalsın.
8. **Yıl sonunda açık sipariş.** A) Kalanıyla yeni yıla geçer (ÖNERİ) · B) Devir sorar · C) Eski yılda kapanır.

## 5) BAKILAMAYANLAR
- Hiçbir davranış koşularak denenmedi (kapora ↔ taksit örneği, T3 yarışı, gelen e-Fatura yarışı dahil).
- Cari birleştirme yolu ACC'de bulunamadı; başka dosyada aranmadı.
- Okunmadı: ad / telefonla cari önerisi, Devri Yenile kodunun ayrıntısı, Mutabakat denetim listesinin tamamı, UBL-TR şeması, mobil yazma yolları, alış tarafı.
- Yaygın programlardaki davranış okunmadı (araştırma raporunun işi).
