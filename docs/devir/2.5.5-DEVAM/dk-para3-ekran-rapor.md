YÜKSEK yok · ORTA 1 VAR (makbuz ve kart PDF'i) · DÜŞÜK 3

Ağaç 84b0e6e35; karşılaştırma v2.5.4'ün gerçek kodu. Betikler ve ham çıktı: /root/destek-ortam/dk-para3-ekran/ (e5, s2–s6 .mjs / .txt; resimler ekran/). Bütün koşular CIKIS 0.

## Bulgular
### 1. ORTA — Makbuz ve kart PDF'i (Taksit Ekstresi) Alacak Yaz / alış payını yazmıyor (E2; S-254-KART-KALAN = B "kendi adıyla")
- Şart 2: (1) taksit kartlı müşteri, (2) Alacak Yaz ya da aynı kişiden alış.
- Adım: "Yeni Borç" kartı 900 → Alacak Yaz 50 → alış 110 → karttan 200 → Makbuz / PDF.
- Eski (2.5.4): Toplam borç 900 · Tahsil edilen 200 · Kalan borç 700 (toplam tutuyor, ama Kalan yanlış).
- Yeni: Toplam borç 900 · Tahsil edilen 200 · Kalan borç 540; aradaki 160 hiçbir yerde yazmıyor. Kart PDF'i de aynı; 1. taksit "300 · 200 · 0 · Ödendi". Kalan doğru, kâğıt müşteriye veriliyor ve toplamı tutmuyor.
- Yer: server/lib/plan-report.mjs:100-103 (PDF) ve :217-221 (makbuz) yalnız totals.returned'ı yazıyor; oradaki yorum "Toplam = Tahsil edilen + Kalan + bu tutar" der.
- En küçük düzeltme: aynı iki yere totals.nettedNote ("Alacak Yaz ile kapanan") ve totals.nettedBuy ("Alış ile kapanan") satırı, yalnız varsa.
- Görüntü: ekran/s2-guncel/makbuz.png, kartpdf.png.
### 2. DÜŞÜK (belge, B1) — docs/2.5.5-DEGISIKLIKLER.md:77-78 örneği ekrandan yapılamıyor
- Şart 2: kartın faturayı tamamen kapsaması, aynı kişiden alış. "700'lük kart, 110'luk alış Mahsup Et ile düşülünce Kalan 590": Kalan alış yazıldığı an 590 olur. Alışta Mahsup Et "Bu caride mahsup edilecek açık satış faturası ya da Borç Yaz satırı yok." der, satış faturasında düğme yok (2.5.4'te de).
- Düzeltme: örnekten "Mahsup Et ile düşülünce" çıkar, "alış yazılınca" olur.
### 3. DÜŞÜK — Kalan 0 görünen kartta "+ Tahsilat" ipucu yanlış söz veriyor
- Şart 3: Alacak Yaz / alış, kart Kalan 0'a kadar tahsil edilmiş, ipucunun okunması. Kart 900, Alacak Yaz 100, karttan 800: ipucu "kaydederken onay sorulur"; form 100 önerir, 100 sorusuz kaydolur (200, bakiye −100). 2.5.4: Kalan 100, ipucu yok, kayıt aynı. Kayıt S118 = B'ye uygun; yalnız ipucu yanlış. client/assets/hof-plans.js:498-500 (paidOff görünen Kalan'dan). Öneri: ipucu yalnız ownRemaining 0 iken.
### 4. DÜŞÜK — Yedi kutu + 1101–1130 px pencere + altı / yedi haneli tutar: sayı kutunun sağ çizgisini en çok 6 px aşıyor (şart 3). İstenen genişlik ve ölçeklerde yok.

## İddialar
- E1 TUTTU: yedi kutunun yazı ailesi, punto (20 / 11 px), çerçevesi tek; aynı satırda yükseklik aynı. 1366 ve 1920 (%100, %125, %150 karşılığı) taşma yok. 390'da yalnız yedi haneli Toplam Tutar kutuya sığmıyor (2.5.4'te de).
- E2 KISMEN: bakılan bütün yüzeylerde Kalan aynı (tablo aşağıda); makbuz ve PDF'te açıklama satırı eksik (bulgu 1).
- E3 TUTTU: öneri 300, 850 sorusuz kabul (Kalan 0, bakiye −50), 950'de "Kalanı Aşan Tutar" sorusu 900 / 950 / 50 yazıyor. Form Kalan 800 iken "Kartın kendi tahsilatlarına göre kalanı 900" der.
- E4 TUTTU: bu yıl kapalı kart, taksitli faturanın kapalı kartı ve iki kapalı kart (cümle sırayla ikisini de söyler) yürüdü. Geçen yıl kapalı kart 2. şirkette ekrandan baştan sona yürüdü: 0 · 160 · 180 · 180 · 180, Kalan 700, Gecikmiş 0. Toplu ekranda "mevcut borç" seçeneği zaten yok (hof-accounts.js:2096), yalnız API.
- E5 TUTTU: 12 adım iki sürümde; yolsuz kalan meşru iş görülmedi. İki kapalı kartı tek yeni kartta birleştirmek 2.5.4'te kabul görünüyordu ama yeni kartın taksitleri 0 / 0 / 0'dı; bugün yol iki kartı ayrı ayrı bölmek.
- E6 TUTTU: Kart Düzenle, Taksit ✎, Tahsilat ✎, Alacak Yaz ✎ — altı tabloda fark yok.
- B1 KISMEN: bulgu 2 dışında §5 satırları, sınırlar ve kılavuzun 10. bölümü bakılan davranışla uyumlu.
- T1: senaryo makbuz / PDF'i, Taksitler listesini ve tablodaki kaydı okumuyor (bulgu 1'i geçirirdi). L7'de `every(... 600)` satırın Toplam'ıyla da tutar: ikinci kartın Kalan'ını 300 ya da 0 gösteren ekran geçerdi (kod okunarak; mutantla denenmedi).

## E2 tablosu (900'lük kart, 200 tahsilat, 110 alış, 50 Alacak Yaz; bakiye 540)
| Yer | 2.5.5 | 2.5.4 | Doğru mu |
|---|---|---|---|
| Kart penceresi / taksitlerin toplamı | 540 / 540 | 700 / 540 | evet |
| Taksitler listesi, cari kartındaki satır, Rapor Merkezi Taksit Kartları | 540 | 700 | evet |
| Cari Listesi (bakiye), WhatsApp ekstre metni | 540 | 540 | evet |
| Makbuz, kart PDF'i | 540, 160 açıklamasız | 700 | sayı evet, döküm hayır |
| Tablodaki kayıt, mobil özet ve rapor (ayrı veri: 1.234.567,89) | 665.320,89 | 1.023.345,56 | evet |
| Devirli dosya (900, 200, 100, 50) | 550, kutular 100 ve 50 | bakılmadı | evet |

## Karar çelişkisi
Yok. S118 = B, S129 = A, S151 = B, S158 = A korunuyor; bulgu 1, S151 = B'nin iadede kurduğu "ayrı gösterilir" düzeninin yeni paylara uygulanmamış yeri.
## KULLANICIYA SORULMALI
Yok.
## SONRAKİ SÜRÜME
- + Taksit Planı formu bakiyenin tamamını önerir (1.400), sınır 600 ise ilk kayıt reddedilir; 2.5.4'te L7 sınıfında da öyleydi, artık "Yeni Borç" kartı olan caride de. Cümle doğru tutarı söylüyor.
- Tek kartta alış / Alacak Yaz'dan sonraki faturasız iade kart tutarını iadeden fazla küçültüyor (900 → 640) ve iki yeni kutu kayboluyor; Kalan 440 ve bakiye doğru, 2.5.4 ile aynı. Bilinen sınır yalnız bağsız tahsilatı yazıyor; cümleye "alış / Alacak Yaz" eklenebilir.
## DOĞRULANMADI
Yok.
## DENENMEYEN
Taksitler listesinin PDF'i, rapor PDF / Excel'i, Meta bağlantılı Ödeme Hatırlatma önizlemesi (yalnız elle gönderim verisi okundu: gecikmiş 200, doğru), kayıttan açılan toplu tahsilat penceresi, personel rolüyle ekran, 1. şirkette Devri Yenile, Windows, hız. Satış ve alış faturaları ile stok iadesi E5'te API'den yazıldı, kalan adımlar ekrandan. L hücrelerinden ekranda bakılanlar: L1, L2, L3, L7, L12, L19, L24, L26, L28, L30 (bir kısmı benzer tutarla); kalanlar hesap gözünün.
