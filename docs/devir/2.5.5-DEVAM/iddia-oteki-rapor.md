# 2.5.5 — İddia sınaması: "oteki" (25.12.2026)

HÜKÜM: 49 DOGRU · 0 YANLIS · 6 YANILTICI · 3 DENENMEDI. Para sayısını bozan iki bulgu (B-1, B-2), ikisi de Stoktan Satış'ta. Program 8499a3f30; karşılaştırma v2.5.4'ün gerçek kodu.
Betikler ve ham çıktılar: `/root/destek-ortam/iddia-255/oteki/` (a1–a7: API, b1–b7: ekran, resim/). Son hâl kendi koşularımdan; var olan testlerin yeşili kanıt sayılmadı.

## Bulgular

**B-1 (ORTA, PROGRAM) — Stoktan Satış: adı 25'ten çok üründe geçen ürün Tab ile bağlanmaz; aynı adlı iki üründe program birini kendisi seçebilir.** b1, b3
- 26 ürün "Alçıpan Vida 01…26" + "Vida" (stok 50, KDV %10). Stoktan Satış, "Vida" + Tab, fiyat 10, kaydet. Beklenen 11,00 TL, stok 49; görülen 12,00 TL (KDV %20), stok 50, uyarı yok. Listede de "Vida" yok, listeden seçilemez.
- 24 benzer + "Vida" (Adet) + "Vida" (Kg): Tab, sormadan Adet olanı bağlar (belge: "listeden seçin").
- Neden: arama ada göre sıralı ilk 25 ürünü verir (`server/routes/invoices.mjs:4471`), `pickByName` yalnız onlara bakar. Çıkış yolu: Stok Kodu ile bağlanır. v2.5.4: Tab hiç bağlamaz, liste sınırı aynı.

**B-2 (ORTA, PROGRAM) — ürün araması yanıtı gelmezse ya da ikinci satırınkinden sonra gelirse satır sessizce stoksuz kaydedilir.** b7
- "Bakır Boru" (KDV %10) 12 × 30 ve "Dirsek" (KDV %1) 15 × 40,25; birincinin yanıtı 9 sn, ikincininki 0,1 sn. Beklenen 1.005,79 TL, boru stoku −12; görülen 1.041,79 TL, boru stoku değişmedi.
- Arama isteği o an kesilirse (ağ sonra gelir): 1 × 30 → 36 TL (33 yerine), stok düşmez, bildirim yok. Eşit gecikmede (1,5 / 2 / 4 sn) sonuç DOĞRU.
- Neden: kaydetme yalnız SON aramayı bekler (`client/assets/hof-invoices.js:2211-2214`), hata sessiz (`pickByName` catch). v2.5.4'te satır her durumda bağlanmaz.

**B-3 (DUSUK, PROGRAM) — Görüşme Notu: yanıt gelmeden başka kayda geçilirse "Vazgeçerseniz yazınız … kutuda durur" doğru değil.** b1 adım 2: iki kişi + yavaş ağ + kayıt değiştirme + Vazgeç. Yazı kaybolur; pencere hangi kaydın notu olduğunu da yazmaz.
**B-4 (DUSUK, PROGRAM) — Silme sorusu:** Dosya No'su ve Kayıt Adı boş kayıtta `"—" kaydı … kaldırılacak` yazar; hangi kayıt olduğu okunmaz. v2.5.4'te kod aynı ilk kalın hücreyi okur. b3
**B-5 (DUSUK, BELGE) — Açılıştan önceki tarih:** tek banka hesabında uyarı yapılacak iş söylemez, kaydın nerede görüneceğini söyler ("Banka › Hesabı Atanmamış Eski Hareketler'de görünür"). b2, resim/g9.png
**B-6 (DUSUK, BELGE) — CHANGELOG "iptal gününde ters kayıt yazılır, kapanmış ay değişmez":** Dönem Kilidi'yle kapatılmış ayın faturası iptal EDİLMEZ (409, kilidi açtırır). Kilitsiz ama KDV mahsubu yapılmış ayda cümle doğru. a3, a5

## İddia tablosu

| No | İddia | Hüküm | Kanıt |
|---|---|---|---|
| 6.1 | Çek no / banka / vade ekstre, taksit kartı ve fatura ödemesinde yenilenir; elle açıklama değişmez (2) | DOGRU | karta, faturaya bağlı ve faturayla kaydedilen çek; ciro, karşılıksız, tahsil, kilitli ay, devir sonrası |
| 6.2 | Uyarı hesap kutusunun altında ve ne yapacağınızı söyler | YANILTICI | B-5 |
| 6.3 | 500 + 77,25 → Bankadan Çıkan ₺577,25; faiz değişir | DOGRU | ekran; 10.000 → 9.422,75; faiz 70,10 → 570,10 |
| 6.4 | POS geçişinin komisyonu ayrıca çıkış değil | DOGRU | 1.000, %2: transfer 980, çıkış 0 |
| 9.1 | Not: yalnız sunucu yanıtında "kaydedildi"; yeniden gönderme; soru; birlikte; vazgeç; dokunulmayan kutu (5) | DOGRU | üç kişi, 1,5–2,5 sn gecikme, kesinti |
| 9.1b | "… kutuda durur" | YANILTICI | B-3 |
| 9.2 | Ad + Tab bağlar · aynı adda listeden seçilir (2) | YANILTICI | B-1, B-2; düzenlemede ikinci satır, küçük harf, boşluk, ı/İ doğru |
| 9.3 | Görevler: ad, Kayda Git; çok görevli ofis (2) | DOGRU | yöneticinin 620 acil görevi varken kişinin düşük görevi listede |
| 9.4 | Sütun ekle / sil öbür ekranda | DOGRU | 7 sn içinde |
| 9.5 | Yüklenemeyen belgenin adı | DENENMEDI | |
| 9.6 | Silme sorusu Kayıt Adı'nı söyler | YANILTICI | dolu olunca doğru; B-4 |
| 9.7 | Önizle yeni tarayıcıda | DENENMEDI | pencere açılıyor (resim/onizle.png); XSLT'siz tarayıcı denenmedi |
| 9.8 | Küçük ekran | DOGRU | 390 / 820 / 1100 pikselde dört pencere, taşan düğme 0 |
| 9.9 | Mutabakat: müşteri, satır, ne yapmalı | DOGRU | ham bozulmuş satırda cümle okundu; Son Kapalı Gün cümlesi DENENMEDI |
| 9.10 | Yönetim → Sistem okunmadan kaydedilemez | DOGRU | üç düğme pasif, neden yazıyor |
| 9.11 | Şirket Yetkisi Yok; yönetici işaretleyince açılır (2) | DOGRU | 403 → 200 |
| 9.12 | POS Geçişini Onaylama kutusu; 2.5.4'te kapanmış olabilir (2) | DOGRU | 2.5.4 ekranında kaydedilen muhasebe: bank.reconcile kaldırılmış |
| 230–234 | Beş sınır (faiz, satıcı, masraf türü, Kayda Git / not, 001) (6) | DOGRU | masraf: EFT (770) seçili gelir, dokunmadan kaydedilirse 653 → 770 |
| 235–236 | Düzelen altı sınır (6) | DOGRU | v2.5.4 ↔ 2.5.5: [500, 0] ↔ [0, 500]; 100 ↔ 200; 50 ↔ 200; devirli = devirsiz |
| CL | Gider kutusu, Karşılığını Yaz, raporlar, Hesap süzgeci, İndirim, faturadan POS taksit (6) | DOGRU | bakiye 0, 770 = 9.000; 611 = 100; 360 TL × 3, komisyon 12,60 |
| CL | İptal ters kaydı, kapanmış ay | YANILTICI | B-6 |
| CL | İki kişi; vade / not kalır; Kalan; çek; hatırlatma; devirde Gecikmiş; Excel çeki; vergi; kredi faizi (9) | DOGRU | 900 → 960: 300 · 300 · 360; Kalan 800, 690; hatırlatma 0 / 9.000; vergi 120 KDV, 2.000 stopaj |
| CL | Üç "Önemli" (Alış Fiyatı; Devri Yenile; yetki) (3) | DOGRU | 2.5.4 devirli dosyada 500 gider: Devri Yenile'den önce 500, sonra 200 (iade borcu 300) |

## Denenmeyenler
Reddedilen belgenin adı; XSLT'siz tarayıcıda Önizle; kilitli dönem farkında Son Kapalı Gün cümlesi; planlı kredi faizinin Nakit Akış raporu ve zil ekranındaki yazısı (takvim ve Vade Takip verisi okundu: 500).
