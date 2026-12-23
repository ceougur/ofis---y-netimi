BİLGİ KAYBI / SAYI DEĞİŞİMİ VAR — Faturayı Düzenle ile hiç dokunmadan kaydetmek dört yerde bilgiyi ya da sayıyı bozuyor (B1–B4); B5 kapama sırası sorusudur.

# Dokunmadan Kaydet — Fatura (2.5.4)

Başlangıç: `73e39e5de`. Senaryo: `test/e2e/senaryo-dokunmadan-fatura.mjs`; liste: `test/fixtures/duzenleme-fatura.mjs`. Program DEĞİŞTİRİLMEDİ. Bütün denemeler ekrandan, sahte gün 08.10.2026.
Bulgu adımları bilerek KIRMIZI durur; düzeltme gelince (ya da kullanıcı "böyle kalsın" deyince) yeşile döner / izne çevrilir.

## Bulgular

**B1 — YÜKSEK. Alınan çek / senetli satışta keşideci siliniyor.** Satış, çek (keşideci "Başka Keşideci A.Ş.") + senet ("Mehmet Kefil") → Düzenle → Kaydet.
Keşideci kutusu BOŞ açılır; `cheques.drawer` ikisinde de cari adına ("Evrak Müşterisi") döner. 2.5.3'te de var. Neden: `invoices.payment_json` çekleri keşidecisiz yazılıyor (`server/routes/invoices.mjs:3582`).
Öneri: keşideci payment_json'a eklenir; B2'nin düzeltmesi bunu da kapsar. Buna izin veren eski karar bulunmadı.

**B2 — YÜKSEK. Çek / Senet kartında yapılan düzeltme geri alınıyor.** Çek faturayla girilir, sonra çek kartında düzeltilir, sonra fatura dokunulmadan kaydedilir:
alınan çekte vade 30.12 → 15.12, no "CK-YENİ" → "CK-ESKİ", banka, keşideci, not eski hâline döner; verilen çekte ayrıca çek hesabı (`cheques.bank_account_id` Birinci → İkinci Hesap) ve vade 21.01.2027 → 21.12.2026.
2.5.3'te de var. Neden: form ve kayıt payment_json'daki ilk hâli kullanıyor (`client/assets/hof-invoices.js:639`, `invoices.mjs:3582`); evrak silinip yeniden yazılıyor (`server/routes/cheques.mjs` voidFor 1154, create 1132).
Öneri: fatura kartının ödeme görünümü çekleri yaşayan `cheques` satırlarından okusun; yeniden yazarken evrakın kendi notu korunsun. Eski karar bulunmadı.

**B3 — YÜKSEK. Eski alış faturası, ürünün Alış Fiyatı'nı eskiye çekiyor.** 04.10 alışı 60 TL, 06.10 alışı 80 TL; 04.10 faturası dokunulmadan kaydedilir: `stock_items.unit_price` 80 → 60, `stock_price_history`'ye satır eklenir,
Stok ve Stok Değeri raporu 41.600 → 31.200 TL. 2.5.3'te de var. Neden: alış her yazılışta kart fiyatını yeniliyor, düzenleme / tarih ayrımı yok (`server/routes/stock.mjs:811`).
Karar: ERP-YOL-HARITASI:110 "Her alışta kart fiyatı yenileniyor" — yeni alışı anlatıyor, Düzenle için karar bulunmadı. Öneri: Düzenle'de kart fiyatı yalnız kalemin birim maliyeti değiştiyse yazılsın.

**B4 — ORTA. Eski satışın maliyeti bugünkü alış fiyatına dönüyor.** Ürün 11,25 iken satılır, kart 21,75 olur, satış dokunulmadan kaydedilir: `invoice_lines.unit_cost` 11,25 → 21,75;
"Ürün Bazında Satış ve Kârlılık" maliyet 150,47 → 255,47, kâr 456,19 → 351,19, oran %75,2 → %57,9. 2.5.3'te de var. Neden: `invoices.mjs:3639` ve `:3654` güncel kart fiyatını alıyor.
Karar: rapor kendisi "satış anındaki maliyet" diyor (`server/routes/report-center.mjs` ~2489); bugünkü davranış buna aykırı. Öneri: Düzenle'de aynı ürünün eski `unit_cost`'u korunsun.

**B5 — ORTA. KULLANICIYA SORULMALI (kapama sırası, ders 43).** Aynı müşteriye aynı gün, aynı vadeyle iki fatura (120 ve 240); müşteri 90 öder, para ilk faturayı kapatır. İlk fatura dokunulmadan kaydedilince 90 TL öbürüne geçer:
açık 30 / 240 → 120 / 150. Toplam bakiye aynı. Neden: borç satırı yeni kayıt anıyla yeniden yazılıyor; eşitlikte sıra kayıt anına bakıyor (`server/lib/obligation-queue.mjs` 440–453).
A) Düzenle ilk kayıt anını korusun, para ilk faturada kalsın (ÖNERİ; açık 30 / 240 kalır). B) Uç durum böyle kalsın (BİLİNEN SINIR; açık 120 / 150 olur).
2.5.3'te de var (vade 21.10 olan veriyle ayrıca denendi: 30 / 240 → 120 / 150; asıl veride 2.5.3'ün kapanmış vade hatası bunu örtüyor).

**B6 — DÜŞÜK. KARARLA ÇELİŞİYOR — KULLANICIYA SORULMALI.** Firma adresi değişince eski fatura dokunulmadan kaydedilirse belgedeki satıcı adresi yenilenir (`invoices.seller_json` Bağdat Cad. 12 → Yeni Firma Adresi 5). 2.5.3'te de var (`invoices.mjs:3558`).
Karar 1: `server/lib/migrations.mjs` ~921 "kesildiği andaki alıcı ve satıcı bilgisi … değişmez" ve 2.4.4 iş listesi:243 "kesilmiş belgenin party_json'u değişmez". Karar 2: `invoices.mjs:5402` iletisi "Düzenle ile yeniden kaydedip gönderin (belge alıcı bilgisini kaydedildiği anki cari kartından alır)" — alıcı için bilerek.
A) Alıcı Düzenle'de yenilenir, satıcı kesildiği andaki gibi kalır. B) Bugünkü gibi ikisi de yenilenir (ÖNERİ: böyle kalsın, BİLİNEN SINIR — düzeltilip gönderilecek belgede güncel firma bilgisi istenir). Ek tutarsızlık: VKN'siz caride alıcı bilgisi yenilenmiyor, VKN'li caride yenileniyor.

**B7 — DÜŞÜK.** Portföyden ciro edilmiş çekli alışta çek Düzenle formunda görünmüyor; "Kalan 1.200,00" yazıyor (doğrusu 949,75). Kayıt değişmiyor. 2.5.3'te de var. Neden: tutar yalnız portföy listesi yüklenince sayılıyor (`hof-invoices.js:1383`, `:1022`). Öneri: Düzenle'de cirolu evrak varsa liste açılışta yüklensin.
**B8 — DÜŞÜK.** Stoğu zaten eksi olan üründe değişiklik yokken "Stok Eksiye Düşecek" sorusu çıkıyor. 2.5.3'te de var. Karar "Eksi stok: program sorar … böyle kalır" ile çelişmez; `editInvoice` yorumu ise yalnız düşürünce sorulacağını söylüyor.
**B9 — DÜŞÜK.** Aynı günün Kasa satır sırası ve satırlardaki yürüyen bakiye değişiyor; gün sonu bakiyesi aynı. 2.5.3'te de var. B5 / A düzeltmesi Kasa'ya da uygulanırsa kapanabilir (denenmedi).
**B10 — DÜŞÜK.** Fatura Ayarları'nda stopaj oranı kesirliyse (17,5) kutu "17,5" gösterir, Kaydet "Stopaj oranı 0 ile 40 arasında olmalı." der ve ayarların hiçbiri kaydedilmez. 2.5.3'te de var. Neden: sunucu virgülü okumuyor (`invoices.mjs:391` `Number(d.stoppageRate)`).
**B11 — DÜŞÜK (söz).** Yalnız fatura yetkisi olan kullanıcı, banka hesabına bağlı peşin satırı olan faturada kaydedemiyor; ileti "Açıklama değiştirilebilir" diyor ama faturada notu değiştirmek de durur. Bilgi değişmiyor. Değişmemiş satır için yetki istenip istenmeyeceği karar konusudur.

## Denenenler

| Pencere | Denenen durumlar | Kutu ↔ kayıt | Fark | Sonuç |
|---|---|---|---|---|
| Fatura › Düzenle, satış | kesirli / tevkifat / istisna / iskonto; KDV dahil; vadesi geçmiş kısmi tahsil; vade = fatura günü; vade günü 30 + elle vade; nakit; havale + nakit; POS 3 taksit; kısmen taksitli; elle değişmiş taksit kartı; fiyat farkı; mahsuplu; şüpheli; Mevcut Borç kartında; tekrar şablonu; borç kesim kaydı | aynı | yok | YEŞİL |
| Fatura › Düzenle, makbuz | SMM; gerçek kişi stopajsız | aynı | yok | YEŞİL |
| Fatura › Düzenle, alış | mal (KDV dönemi, havale + açık); gider (stopaj, kart); verilen çek + senet; mahsuplu | aynı | yok | YEŞİL |
| Fatura › Düzenle, iade | satıştan (2), alıştan, arşivdeki faturaya (yıl devrinden sonra) | aynı | yok | YEŞİL |
| Fatura › Düzenle, alınan çek + senet | keşideci müşteriden farklı | FARKLI | keşideci | KIRMIZI B1 |
| Aynı pencere, çek kartı sonradan düzeltilmiş | alınan ve verilen çek | FARKLI | vade, no, banka, keşideci, not, çek hesabı | KIRMIZI B2 |
| Aynı pencere, ürün fiyatı değişmiş | eski alış; eski satış | aynı | kart fiyatı; satış maliyeti | KIRMIZI B3, B4 |
| Aynı pencere, eş vadeli iki fatura / aynı gün Kasa | bağsız tahsilat; yürüyen bakiye | aynı | açık tutar; satır sırası | KIRMIZI B5, B9 |
| Aynı pencere, ciro / eksi stok / firma adresi | 1'er | ciro görünmüyor | gereksiz soru; satıcı adresi | KIRMIZI B7, B8, B6 |
| Aynı pencere, cari adresi değişmiş | VKN'siz; VKN'li | aynı | VKN'lide alıcı bilgisi (izinli) | YEŞİL |
| Başka yerden açılan kart | cari kartı, taksit kartı, Banka › POS İşlemleri | aynı | yok | YEŞİL |
| Gönderilecekler'deki belge | e-Arşiv; e-SMM | aynı | yok | YEŞİL |
| Taslak › kaydet | satış, taksitli, SMM, gider, iade, ileri tarihli, tekrardan doğmuş | aynı | yok | YEŞİL |
| Fatura Ayarları | bütün alanlar dolu; stopaj 17,5 | aynı | yok; 17,5 kaydedilemiyor | YEŞİL; KIRMIZI B10 |
| e-Dönüşüm ve Entegrasyon Ayarları | beş sekme dolu | aynı | yok | YEŞİL |
| Yetkisi az kullanıcı | fatura + banka hareketi yetkisi: 6 belge; yalnız fatura yetkisi: 1 belge kaydeder, 4 belge nedeniyle durur | aynı | yok | YEŞİL |

## Verilen izinler
- Düzenle evrakı geri alıp yeniden yazdığı için geri alınmış (`deleted_at` dolu) evrak satırı ve olayı iki yanda sayılmaz; yaşayan evrak alan alan karşılaştırılır.
- VKN'li caride `invoices.party_json` serbest: program bunu bilerek yapıyor (`invoices.mjs:5402`).
- Taslakta BOŞ vade ve ödeme düzeni varsayılanla dolabilir (`hof-invoices.js:1947`); dolu değer değişirse kırmızı.
- Kasa satırındaki yürüyen bakiye yalnız kendi adımında (B9) tutulur, öbür adımlarda serbest.
- `created_at` / `updated_at` ortak yardımcıda serbest; sıraya etkisi API sayılarından yakalanıyor (B5 böyle çıktı).

## DENENMEYEN
Döviz (kapalı özellik); ekstreyle eşleşmiş / mutabık banka satırı; 2.5.0 öncesi hesapsız havale kaydı; logo / kaşe görseli; açık vade takip ve çek kartından açılan fatura bağlantısı (aynı işlev, ayrıca tıklanmadı); iadesi, tahsilatı ya da gönderimi olduğu için Düzenle'si kapalı belgeler; Windows; GitHub CI (senaryo ci.yml'ye eklenmedi, ana oturumda).

## SONRAKİ SÜRÜME
B7, B8, B9, B11 (DÜŞÜK; bilgi ya da toplam değişmiyor). B10 küçük düzeltme, istenirse bu sürümde.

## Ham sonuç
- Son tam koşu (`6f4a24134`, süreç çıkış kodu 1): 64 adım, 53 yeşil, 11 kırmızı; 486 denetim geçti, 23 kaldı; 685 sn. Kırmızıların hepsi B1–B10'un adımları (B2 iki adım), beklenmeyen hata 0. Ham çıktı `/root/destek-ortam/dokunmadan-fatura/tam3.out` (depoda değil).
- 2.5.3 ile tam koşu (`/root/destek-ortam/ana-yk/son3`): 396 geçti, 113 kaldı; ek kırmızıların başlıca nedeni 2.5.4'te kapanmış vade hatası (Düzenle elle verilen vadeyi hesaplanan güne çekiyordu). Bu koşu senaryonun iki veri taşması düzeltilmeden önceki hâliyle yapıldı; bulgu adımlarının 2.5.3 sonucu adım adım okundu.
- Süre: 685 sn, 900 sn koşu sınırına yakın; kapıda ayrı iş ya da `YALNIZ` ile bölme önerilir.
- `test/duzenleme-pencereleri.test.mjs`: hof-invoices.js 4 = 4, fatura satırları yeşil; dosya adedi denetimi öbür paylar bu ağaçta boş olduğu için kırmızı.
- `test/ci-kapi-listesi` + `test/kanit-araci`: 60 / 60. `test/lisans-servisi-izolasyonu` 1 kırmızı, BU İŞTEN DEĞİL: tabanda duran `test/e2e/senaryo-ekran-254.mjs:672` `createApp` çağrısı (ana oturum baksın). `test/platform-tasinabilirlik`, `test/yazim-duzeni` yeşil.
- Ortam (bitişte): Yük 5,35 / 4 çekirdek (başka ajanlar da çalışıyor), bellek kullanılabilir 13 GB, disk boş 13 GB.
