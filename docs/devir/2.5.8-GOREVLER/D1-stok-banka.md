# 2.5.8 / STOK VE BANKA — arşivin stok değeri, Devri Yenile'de fiyat, planlı banka tahmini, 200'den çok belge (7, 13/3-p2.8, ET-64, 13/6-p5.5, 13/1-k1.92)

Ad: `stok-banka` · Dal: `ajan-258-stok-banka` · Taban: ana oturumun verdiği commit (ürün kodu v2.5.7). Önce `docs/devir/2.5.8-GOREVLER/ORTAK-KOD.md` okunur. GÖÇ YOK.
Planlar: 7 → `docs/devir/2.5.8-GOREVLER/plan-arastirma/isler/devir-belge/plan.md`; öbürleri → `…/isler/sinirlar/plan.md`. `deneme*.patch`'ler örnektir.

## Sıra (her iş ayrı commit; birbirini beklemez)
1. **7**: devredilen arşivin stok değeri açılışla aynı olsun (`server/lib/devir/apply.mjs` prepareArchive: kilidi geri çekmeden önce donmuş kartların fiyatı okunur). Koşulmamış hücreler de yazılır: kilit 31.12'den sonraki günde, silinmiş ürün, hizmet kartı, ikinci devir.
2. **13/3-p2.8**: Devri Yenile'den sonra kart, iptal edilmiş alışın fiyatına dönmesin (`server/lib/devir/renew.mjs` renewedCardPrice).
2b. **ET-64** (BEKLER: S-258-14, yedinci satır): 2.5.7'den önce yanlış fiyatla girilip iptal edilen / silinen alışın fiyatı ürün kartında kalmış (kart 1.000, 20 halı 20.000; doğrusu 100 ve 2.000). Ana oturum 2.5.6 verisiyle gördü: `…/ana/uc/v5-ana.txt`; devirden sonra açılış 2.000 oluyor, KART yine 1.000 kalıyor.
   En basit yol: açılışta bir kez `server/lib/stock-price.mjs` correctedPricesAt (açık dosya + son arşiv; arşivden okuma denendi, `…/isler/son-devir/v5.mjs algila`) → kartta hâlâ yanlış fiyat duran ürünler yöneticiye bir kez, adı ve iki fiyatıyla listelenir; onayladıkları karta elle yazılmış fiyat olarak yazılır. Onaysız hiçbir fiyat değişmez. Faturadan Düzenle ile ÇIKARILMIŞ kalem eski sürümün izinde fiyat taşımadığı için bulunamaz: raporda BİLİNEN SINIR, sürüm notuna "devirden önce Stok Listesi'nde Alış Fiyatı'na bakın". Hücreler: yanlış alarm yok (düzeltilmiş fiyat, hatasız ürün, sonradan elle 1.000 yazılmış ürün), iki kez sorulmaz, devredilmiş dosya, yetkisiz kullanıcı görmez.
3. **13/6-p5.5**: planlı banka işleminin tahmini bankadan çıkacak tutar olsun: masraf + BSMV 105, faiz − stopaj 850, transfer ücreti 5,25 ayrı kalem (`server/lib/bank/vouchers.mjs`). Her hücre Gerçekleştir'in çektiğiyle eşit.
4. **13/1-k1.92 (= ET-49)**: 200'den çok belge seçilince hepsi işlensin (istemci 200'lük parçalar, sıra korunur; sunucu fazlasını 400 ile söyler). Ekranda 205 taslakla denenir: numaralar tarih sırasında, kalan 0, tek sonuç cümlesi.
5. **BEKLER**: 13/3-p2.6 (aynı fiyatlı iki alışın eskisi düzeltilince kart fiyatı; S-258-25) ve 13/3-p2.10 (S-258-26, öneri: hiç silinmemiş gibi, 3.150; neden `server/lib/stock-price.mjs:334` correctedPricesAt ve `:278` latePricesOf geri yüklenen girişi okumuyor; `…/isler/son-ad-stok/plan.md` S6, 12 satırlık deneme). Yanıt "YANITLAR" bölümüne yazılınca, 2'den sonra.

AYNI ANDA ÇALIŞAN KOMŞU: `server/routes/invoices.mjs` (DEVİR-BELGE, KART A) ve `client/assets/hof-invoices.js` (KART A). Siz yalnız toplu işlem yerlerine (bulkIds ve istemcideki toplu düğmeler) ve 5. iş onaylıysa alış fiyatı satırlarına dokunursunuz.
Komşu testlerden adı planlarda geçmeyenler: numara-silinen-244, numara-silinen-tarih-244, numara-tekil-244, iptal-ters-kayit-255, ebelge-244-yerel-iptal, ertelenen-224, hata-kaydi-257 (toplu uçlar) · kapi-uyari-245, kalan-metin-246, e2e banka-210-planli-yaris (planlı işlem).

## YANITLAR (ana oturum doldurdu)
- S-258-42 = A (öneri) · Notlardan çıkan yedi küçük düzeltme: Yedisi de düzelsin. İZİNLİ: 2-p3.184, 1-k1.92, 6-p5.5, 3-p2.8, 4-p1.7, 4-p1.11, T1-23.
- S-258-14 = A (öneri) · Günlük işte yanlış görünenler: Dokuzu da düzelsin. İZİNLİ: ET-59, ET-60, ET-57, 1-İ, ET-14, ET-28, ET-64, ET-10, ET-44.
- S-258-25 = A (öneri) · Eski alış faturası düzeltilince kart fiyatı: 100 kalsın: en son alış fiyatı. Fiyatlar farklıyken program zaten böyle yapıyor.
- S-258-26 = A (öneri) · Aralık'ta silinip Ocak'ta geri yüklenen stok girişi: Hiç silinmemiş gibi: 3.150. Yalnız böyle geri alınan üründe değişir; kilitli yıl değişmez.

## Bitti ölçüsü
Her iş için plandaki yeni test ya da hücreler + komşular; `test/alis-fiyati-257.test.mjs`'nin etiket isteyen üç hücresi etiketli ağaçta koşulur. Devir arşivi: 2.5.7 ile yapılmış yanlış arşivin Devri Yenile ile düzeldiği, kendiliğinden düzelmediği raporda BİLİNEN SINIR olarak yazılır.
Ekran görüntüsü: Vade Takip'te planlı masraf satırı ("(BSMV 5,00 TL Dahil)"), toplu işlem sonucu.
