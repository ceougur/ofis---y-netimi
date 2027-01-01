# 2.5.8 / TEKLİF ekran — rapor

## 1. SONUÇ
Fatura penceresinin üstünde Faturalar · Teklifler · Siparişler; teklif ve sipariş listesi, formu, kartı, kabul penceresi, çıktıları, "Siparişte" bilgisi yazıldı. Yeni senaryo **92 / 93**: kalan tek kırmızı sunucunun vermediği bir alan (aşağıda, AÇIK 1). **Bu alan eklenmeden CI'de `e2e-senaryo-teklif-258` kırmızı kalır.** Taban f236ea26e + `claude/ajan-258-teklif-sunucu` 90234bfca'ya kadar.

AÇIK (birleştirmeden önce):
1. `GET /api/workspace/stock/:id` yanıtında `ordered` yok (yalnız liste veriyor, server/routes/stock.mjs:183). Sunucu dosyasına dokunmadım. Kendi deneme kopyamda `detail()` dönüşüne `offers()?.orderedQty().items.get(item.id)` değeri `ordered` diye eklenince senaryo ci.yml komutuyla 93 / 93, "GEÇTİ".
2. "Faturaya Dönüştür" ve "Kaydet ve Hemen Faturala" pasif, nedeni yazılı ("bu sürümde henüz açılmadı"). `HOF.invoices.fromOrder(id)` gelince kendiliğinden açılır; o yol denenmedi. Yayına böyle çıkmaz.
3. `GET /meta`'da `sellerName` yok: WhatsApp / e-posta metnine firma adı yazılmıyor (alan gelirse yazılır).

## 2. Kabul tablosu (ekrandan; eski sürümde ekran yok)
| Örnek | Çıkan = beklenen | Yanlış kod ne gösterirdi |
|---|---|---|
| 2 masa 10.000 (%10) + 6 sandalye 1.000 (isk. %10, %20) + özel dolap 10.600 (%20) | 41.200,00 | iskontosuz 41.920; hepsi %20 43.200 |
| Kabulde masa 1, dolap 0 | sipariş 17.480,00; teklif 41.200 kalır | 41.200 |
| Elde 10, siparişte 8 | Kalır 2 (liste ve ürün önerisi) | 10 |
| Teklif, sipariş, kabul sonrası | cari hareketi, stok, Kasa, fatura sayısı değişmez | |
| Aynı adlı iki Veli Kaya | seçilmeden kaydedilmez; seçilince yeni cari açılmaz | ikinci cari |

## 3. Değişen dosyalar
- `client/assets/hof-teklif.js` (yeni), `hof-ui.css` (Teklif ve Sipariş bloğu), `index.html` (tek satır).
- `hof-invoices.js`: üstteki üç düğme; ayrıca ürün önerisinde "Siparişte" yazısı (madde 9 istiyor; TABS dışındaki tek değişiklik).
- `hof-stock.js`: listede ve kartta "Elde · Siparişte · Kalır", sipariş değişince yenileme.
- `hof-core.js`: LEDGER_PATHS, ARCHIVE_READ_PERMISSIONS, salt okunur `calc`. ARCHIVE_WRITE_FLAGS'e ekleme yok: düğmeler `offers.manage` yetkisine bağlı, o da arşivde düşer.
- `test/e2e/senaryo-teklif-258.mjs` (yeni; package.json, ci.yml iki yer, release.yml), `KILAVUZ.md`.

Görevle sözleşme arasındaki fark: görev "ekranda hesaplanmaz", sözleşme "Kalır ekranda hesaplanır" diyor; sözleşmeye uyuldu (Siparişte sunucudan, Kalır = Elde − Siparişte).

## 4. Beklentisi değişen test
- `senaryo-ana-ekran-256`: "+ Yeni" listesine "Yeni Teklif" girdi (Yeni Alış Faturası'ndan sonra). Karar S-258-47 = A.
- Eklenen adım / satır: `senaryo-dokunmadan-fatura` (3 adım), `duzenleme-fatura.mjs` (4 satır), `senaryo-211` (6 pencere), `yazma-tarama-256` (Yeni Teklif).

## 5. Eski kodda kırmızı, mutasyon
- Taban kopyada senaryo 1. adımda `[data-offer-tab]` bulunamadığı için kırmızı; yeni pencere listesi `hof-teklif.js: 2` farkıyla kırmızı. Eski kopyada yalnız 1. adım koşuldu.
- Elle 7 mutasyon, 7'si de yakalandı: dövizde TL stok fiyatı; adayın kendiliğinden seçilmesi; süre sorusunun atlanması; `updatedAt` gönderilmemesi; Kalır = Elde; yetkisize düğme; siparişte cari zorunluluğunun kalkması.
- Rastgele dizi: ekranda yok (sunucu testinde).
- Senaryonun kendi okuma yarışı kapatıldı: toplam yenilenirken okuma boş dönebiliyordu. Zorlanınca eski okuma 300'de 191 kez boş, yeni okuma 0. Ekranda boşluk yok, kusur testteydi.

## 6. DENENEN / DENENMEYEN / BİLİNEN SINIRLAR
DENENEN (çıkış 0, kalan 0): dokunmadan-fatura yeni adımlar 42, senaryo-211 61, senaryo-215 73, ana-ekran-256 431, yazma-tarama (Yeni Teklif, Fatura, Stok) 21. Birim: istenen 9 dosya ve istemci kaynağını okuyan 19 komşu dosya yeşil; license 31, teklif-258 19, teklif-baglar-258 12. Ekran görüntülerine 1366 ve 390 pikselde bakıldı.

DENENMEYEN: tam `npm test` ve e2e yığını (yasak); dokunmadan-fatura'nın eski adımları; Windows; faturalanmış / kısmen faturalanmış siparişin ekranı (fatura bağı yok); gerçek arşiv yılı penceresi (yalnız yetki düşmesi sınandı); büyük veride liste hızı; gerçek WhatsApp / e-posta programı.

BİLİNEN SINIRLAR
- `offers.view` olup `invoices.view` olmayan kişide sol menüden giriş yok; Hızlı Arama ile açılır.
- Kabul adayları ilk Kaydet'ten sonra çıkar (ön sorgu ucu yok).
- Cari bilgisi sonradan değişmişse teklif düzenlenip kaydedilince yeni bilgi yazılır (sözleşme: faturadaki gibi).
- Görevde adıyla geçmeyen "Teklif Ayarları" düğmesi eklendi: geçerlilik günü ayardan değişiyor, başka yeri yoktu.

## 7. Yeni bulgu (düzeltilmedi, sorulacak)
**Fatura formunda ürün önerisi kutudan kopuk açılıyor.** Örnek: 1366 × 600 pencerede satıra "Masa" yazıldı; liste ekranın en üstünde (0–300 px), kutu 360 px'te, arada 60 px boşluk. 1366 × 768'de ilk satırda sorun yok. Neden: liste yukarı açılırken `placeHits` (hof-invoices.js:1330) `top`'u boşaltıyor, CSS'teki `top: 0` geçerli kalıyor. Kayıt ve sayı etkilenmez; seçim çalışır.
- A) Bu sürümde düzeltilsin (tek sözcük: `top: "auto"`; teklif formunda böyle). **ÖNERİ**
- B) Sonraki sürüme kalsın.
- C) Uç nokta, böyle kalsın.

## 8. Kılavuz ve sürüm notu: ekranda yeni sözler
Kılavuz metni: `KILAVUZ.md` (HTML'e dokunulmadı).
- Fatura üstü: Faturalar, Teklifler, Siparişler. + Yeni ve Hızlı Arama: Yeni Teklif.
- Liste: + Yeni Teklif, + Yeni Sipariş, Teklif Ayarları; Bekliyor, Süresi Doldu, Kabul Edildi, Reddedildi. Sipariş durumları: Açık, Kısmen Faturalandı, Tamamlandı, Kapatıldı.
- Form: Elle Yaz, Cariden Seç, Geçerlilik Tarihi, Teslim Tarihi, Koşullar, Ödeme Koşulu, Teslim, Not (Belgenin Altına Basılır).
- Kart: Kabul Edildi, Reddedildi, Reddi Geri Al, Faturaya Dönüştür, + Tahsilat, Kalanı Kapat, Yeniden Aç; Sipariş, Faturalanan, Kalan.
- Kabul: Teklif Kabul Edildi, Kabul Edilen, Bu Müşteri Kayıtlı Olabilir, Yeni Cari Aç, Kaydet ve Hemen Faturala.
- Stok ve ürün önerisi: "Elde 10 · Siparişte 8 · Kalır 2".

Sürüm notu: "Teklif ve Sipariş: Fatura penceresinden teklif verin, kabul edileni siparişe çevirin, kalanını izleyin."
