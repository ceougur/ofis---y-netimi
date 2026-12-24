<!-- dk-son-2 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T14:24:45 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 5 ORTA, YÜKSEK yok.** Not (N) ve stok (S) bitti. Fiyat koşularını mesajın gelince bıraktım; B1–B3 o anki hâliyle duruyor.

Yedek dalı: `claude/ajan-255-dk-son-2`, uç 23f3f5989. Rapor: `docs/devir/2.5.5-DEVAM/dk-son-2-rapor.md`. Betikler `/root/destek-ortam/dk-son-2/betik/`, ham çıktılar `/root/destek-ortam/dk-son-2/*.txt`.

**Kalan kapsam**
- **B4 ORTA, seyrek (N1; önceki kodda da var):** Tek kişi yazıyor. "Ödeme 5 Ocak" merkeze ulaşıyor ama yanıtı kayboluyor. "Ödeme 5 Ocak, 14.00" düşüyor. Eşitlemeden sonra yeniden basınca not gönderilmiyor ve "başka bir bilgisayarda ya da sekmede değişti" deniyor.
  - Cümle yanlış, değiştiren kişinin kendisi. Yazı kutuda duruyor, kayıp yok (`not.mjs` C2 ve C12, resme bakıldı).
  - Yer: `client/assets/hof-boot.js`, `centralBefore` / `noteUnsent`. Öneri: tarayıcıdaki not, zincirdeki kendi basışlarından birinin metniyse de yeniden gönderilsin.
- **B5 ORTA (S1):** Aralıkta 10 Adet açılış stoku fiyatsız yazılıyor (form ya da Excel). Ocakta 28.12 tarihli 1 × 30 TL giriş yazılıyor. Devir 11 Adet'i **0,00 TL** ile açıyor, beklenen 330,00.
  - Bu farkla arşivin Stok ekranı 330,00 gösterirken yeni yılın açılışı 0,00 oldu; önceki kodda ikisi de 0,00'dı. Mutabakat yeşil, uyarı yok.
  - Neden: `cutPricesOf` (`server/lib/devir/plan-reader.mjs`) karta 30 yazıyor, ama `valueOf` (`server/lib/stock-valuation.mjs`) açılış miktarı olan ürünü ortalamayla değerliyor.

**Fiyat (sürümden çıkıyor)**
- **B1 ORTA:** 2.5.1'de yazılıp sonradan iptal edilmiş 1.000'e dönülüyor, beklenen 100. Önceki kodda da var.
- **B2 ORTA:** 2.5.4 ile devredilmiş dosyada iptal edilmiş 1.000, Devri Yenile'den sonra geri geliyor; beklenen 95 / 90.
- **B3 ORTA:** Devirden önce girilen ocak alışı yeni yılda iptal edilince, Yenile'de eklenen aralık alışının fiyatı karta geçmiyor (80, beklenen 95). Önceki kodda da var.

**İddialar**
- **A1:** çürütülemedi (26 tohum, 30.884 kart denetimi, 0 fark).
- **A2, A3, A4:** çürüdü. 90 yenilemedeki 24 duruşun hepsinde yazılan yol sonuç verdi.
- **N1:** yalnız B4 ile çürüdü. Denenen hiçbir sırada başkasının notu ezilmedi. İki sekme, yanıt kaybı, notu silme, sayfa yenileme ve yetkisiz kullanıcı doğru.
- **S1:** yalnız B5 ile çürüdü. Öbür stok sınıfları doğru. 2.5.4 ile devredilmiş dosya açılışta değişmedi, Yenile'den sonra düzeldi (1.880 → 5.040).
- **T1 (okuyarak, mutasyon koşulmadı):** `devir-d4a6` "son yazılan girişi al" kodunu geçirir ve B5'i görmez. F5 yanıtı kaybolan isteği denemiyor.

**Karar çelişkisi:** S-255-28 açılış miktarı ayrımı yapmıyor. S-D4B1-1'in kaydı ise kart fiyatı kuralını şu ürüne bağlıyor (`docs/2.5.2-IS-LISTESI.md:310`, AYNEN): "yıl içinde açılış / alış miktarı olmayan, faturasız girişli".

**KULLANICIYA SORULMALI:** Halıyı aralıkta 10 Adet açılış stokuyla, fiyatsız açtınız; ocakta 28 Aralık tarihli 1 Adet × 30 TL giriş yazdınız. 11 Adet kaç TL ile devredilsin?
- **A) 330 TL (önerim):** Stok ekranı da bugün bu değeri gösteriyor. Seçilirse aralıkta fiyatı yazılmış aynı ürün de bu kurala girmeli; o ürün 2.5.4'te de 0 ile devrediliyor.
- **B) 0 TL, bilinen sınır:** Arşivin Stok ekranı 330, yeni yılın açılışı 0 gösterir.

**SONRAKİ SÜRÜME:** İki basış ağda yer değiştirirse merkezde ilk yazı kalıyor, ekran "kaydedildi" diyor. Önceki kodda da var; sırayı betikle zorladım, gerçek ağda oluştuğu **DOĞRULANMADI**.

**DENENMEYEN:**
- **Fiyat:** yedekten geri yükleme, göçün ikinci kez koşması.
- **Not:** 2.5.4'ün not ekranı, mobil.
- **Stok:** alıştan iade, silinmiş ürün, dövizli fatura, ana şirkette devir (hep ikinci şirkette denendi).
- **Genel:** hız, tam `npm test`.
