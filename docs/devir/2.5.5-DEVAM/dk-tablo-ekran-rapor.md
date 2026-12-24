ORTA bulgu VAR (7). YÜKSEK YOK.

Taban 1a52d95f9; eski kod t255-zemin (822052f80); devir v2.5.4 koduyla. Betikler `/root/destek-ortam/dk-tablo-ekran/*.mjs`, çıktılar `log/*.log`, resimler `resim/`. Son koşular: dosya, e1, e2, e3yeni, e3eski, e4, e5, e6, arsiv — hepsi çıkış 0 (betik çıktı döker, geçti / kaldı saymaz; e4'ün "Muhasebe ekranı" adımı betik hatasıyla yarım kaldı, e6'da yeniden koşuldu).

## Bulgular
1. ORTA — S6: KDV Mahsup Fişi kaydedilince "Kayıtlar değişti" satırı çıkmıyor.
   Adım: Bilanço açık → başka kullanıcı (ya da aynı ekran) Ağustos 2026 mahsubunu yazar → 3 sn beklenir. Ekranda 391 = 24.691.857,90, 360 = 1.000,00, 190 = 1.400,00; sunucuda 391 = 500,00, 360 = 24.690.957,90, 190 yok. Not: yok. Aynı ölçümde Kasa, fatura, banka fişi, şüpheli, stok, çek, taksit ve ayar yazımında not bir kez çıktı (e2, e4).
   Neden: tax.mjs:366, 470, 488 olayı `kind: "ledger"` ile yayımlar; overview.mjs:34 OVERVIEW_KINDS'te "ledger" yok, hof-core.js:744 LEDGER_PATHS'te `/tax` yok. Kural Farkı Düzeltme Fişi ve fişin ters kaydı da (ledger.mjs:953, 1025) "ledger" yayımlar: kod okundu, KOŞULMADI.
   Düzeltme: hof-report-center.js'te ağır rapor `live:workspace.changed` "ledger" olayını da dinlesin; aynı ekran için LEDGER_PATHS'e `/tax/vat-offset`.
2. ORTA — S6: rapor hesaplanırken yazılan kayıt için not çıkmıyor ya da siliniyor.
   Adım: Bilanço'ya basılır, yanıt 5 sn geciktirilir, bu sırada başka oturum Kasa'ya 10 TL yazar. Ekranda 148.196.766,20, sunucuda 148.196.776,20, not yok. Ön İzle sürerken yazılırsa not görünür, eski sonuç gelince silinir.
   Neden: hof-report-center.js:648 showChanged ön izleme yokken döner; :723 `center.changed = false` koşulsuz. Büyük dosyada pencere hesap süresi kadardır.
   Düzeltme: olay hesap sürerken gelirse işaret tutulsun, yanıt yazılınca not gösterilsin.
3. ORTA — S1: PDF'te TOPLAM etiketi kesiliyor, anlamı değişiyor.
   Stok Hareketleri PDF'inde "TOPLAM Satış İadesi 1.000,00" → "TOPLAM Satış 1.000,00"; "TOPLAM Açılış Stoku" → "TOPLAM Açılış"; Çek / Senet Hareketleri'nde "TOPLAM Karşılıksız / İade" → "TOPLAM Karşılıksız /". Ekran ve Excel doğru. Eski kodda bu raporlarda TOPLAM satırı yoktu.
   Neden: report-pdf.mjs:298 alt satır hücresi en çok 2 satır, "…" da konmaz. Resim: resim/pdf-stok-hareketleri--1.png. Düzeltme: alt satırda satır sınırını kaldırmak ya da etiketi satırın başındaki boş hücrelere yaymak.
4. ORTA — S7: çok TOPLAM'lı raporda satırlar üst üste biniyor.
   Stok Hareketleri 1366×768, 7 satır: dört TOPLAM satırının alt kenarı da 691 px; yalnız "TOPLAM Satış İadesi 5 / 1.000,00" okunuyor, kullanıcı onu raporun toplamı sanabilir. Çek / Senet Hareketleri'nde altı satırın altısı da; Portföy'de 1366×600'de 6 px. Tablonun sonuna kaydırınca ayrılıyor.
   Neden: hof-ui.css:9008 `tfoot td` tek tek yapışkan; bütün olarak sabitleme yalnız `.is-kdv` ve `.is-mali`'de. Eski kodda bu üç raporda karışık listede TOPLAM yoktu. Düzeltme: `.is-kdv` kuralı (is-foot-free dahil) birden çok alt satırlı her tabloya.
5. ORTA — S7: 390 pikselde Yevmiye ve Büyük Defter sağdan kesik.
   Hesap seçicisi en uzun seçeneğe göre açılıyor: boş şirkette 390 px (görünen alan 316), uzun banka adıyla 693 px. Açıklama, seçici ve tablo sağda kesiliyor. Eski kodda Yevmiye'de seçici yoktu. (Banka Hareketleri'nde aynı kusur eskiden de var.)
   Düzeltme: `.hof-rc-param` için `min-width: 0`, select için `max-width: 100%`.
6. ORTA — S7: Büyük Defter 1366 ve 1440'ta sağa taşıyor.
   Hesap 120, 1366×768: 145 px taşma; Bakiye kesik, Yön ve "Kayda Git" görünmüyor. 1440×900: 74 px; tek cari ve 20.000 TL'lik tutarlarla da düğme yarım (resim/e1/10-bd-120-deniz.png). 100 hesabı 1366'da 16 px. Üç haneli kod taşıyan Hesap kolonu yaklaşık 170 px, Tarih yaklaşık 150 px yer kaplıyor.
   Düzeltme: Tarih, Hesap ve Yön kolonları yazısı kadar olsun.
7. ORTA (sınırda) — S4: Kasa satırlarında "Kayda Git" kaydı göstermiyor.
   Hesap 100, 30.04.2026 "Maaş" → Kayda Git → Kasa "Bu Ay" (Aralık) listesiyle açılır; Maaş listede yok (resim/e2/git-01.png). Kasa açılışı ve Kasa ↔ Banka satırlarında da aynı.
   Neden: hof-report-center.js:666 openCash() kimliksiz. Düzeltme: Kasa satırın günüyle açılsın ya da düğme "Kasa'yı Aç" desin.
8. DÜŞÜK — S3: Hesap Planı Mizanı'nda "Büyük Defter" düğmesi yok (24 satırda 0; report-center.mjs'te o rapora rowLinks verilmemiş). İddianın Mizan yarısı boşa düşüyor; plan §7 metni bunu istemiyor.
9. DÜŞÜK — S3: Büyük Defter'de 120 + cari seçiliyken hesap 100 yapılınca rapor yerine "Cari süzgeci yalnız cari hesaplarında …" çıkıyor; cari kutusu cari kullanılmayan hesapta da duruyor. Cümle anlaşılır, kutu temizlenince düzelir.

## İddialar
S1 ÇÜRÜDÜ (bulgu 3); Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye'de hücre, not ve dipnot üçünde aynı, Excel tutarları sayı, 102.01 metin.
S2 DOĞRU. S3 KISMEN (8, 9). S4 ÇÜRÜDÜ (7); fatura, taksit, cari, çek, stok, banka doğru kaydı açtı; fişlerde düğme yok; çek alış / veriş satırı evrakı değil cariyi açar.
S5 DOĞRU (yalnız bookType değişti). S6 ÇÜRÜDÜ (1, 2); hızlı basma ve sayfadan çıkma sorunsuz, 120. saniyede kendi cümlesi çıktı, yeniden deneme çalıştı.
S7 ÇÜRÜDÜ (4, 5, 6); yeni kutu ve Ön İzle komşularıyla aynı yazı ailesi ve 32 px.
S8 DOĞRU: Muhasebe görür, Personel ve Uzman 403; Banka Raporları kapalıyken seçicide, Bilanço'da ve Hesap kolonunda yalnız 102.01. v2.5.4 ile devredilmiş dosyada 2026 arşivinden −200 / 4.000 ve 46.400 / 4.800; arşiv kipinde soru çıkmadı.
S9 taranan ekranlarda aykırı ad görülmedi; tarama sistematik değil. S10 DOĞRU.

## (e) senaryo-mali-tablo-255'in kaçırdıkları
Yukarıdaki yedi ORTA'nın hepsiyle geçer: Kayda Git'e hiç basmaz, telefonda yalnız Gelir Tablosu'nu açar, notu yalnız Kasa yazımıyla ve hesap bitmişken dener, çok TOPLAM'lı öbür raporları ve PDF'i açmaz.

## Karar çelişkisi
- Kayda Git (GECMIS-KARARLAR 921, AYNEN): "bir gecikme uyarısı verdiğinde Kayda Git deyince sadece ikinci sayfayı açıyor, o kayda gitmiyor". Kullanıcının bu şikâyeti uyarılar içindi; bulgu 7 aynı davranışı Büyük Defter'de kuruyor.
- Üst üste binen TOPLAM (GECMIS-KARARLAR 2506; 2.4.4 iş listesi 373) öbür raporlar için SONRAYA bırakılmıştı; bu fark onu üç yeni rapora taşıyor.
- Başka çelişki bulunmadı (arama anahtar sözcükle yapıldı, belgeler baştan sona okunmadı).

## KULLANICIYA SORULMALI
Büyük Defter'de nisan ayındaki maaş satırında "Kayda Git"e bastınız. A) Kasa o günün hareketleriyle açılsın (öneri). B) Kasa bugünkü gibi Bu Ay ile açılsın, düğmenin adı "Kasa'yı Aç" olsun.

## SONRAKİ SÜRÜME
- Banka Raporları yetkisi olmayan kullanıcı, verilen çek satırının Açıklama'sında banka hesabının adını okuyor (hesap 103). Metin Yevmiye'de eskiden de yazılıyordu (kod okundu, eski ekranda koşulmadı); 2.4.3 C14'e aykırı görünüyor.
- Banka Hareketleri'nin 390 pikseldeki seçici taşması eski kodda da var.
- reports-defter.mjs: hesapBaglami boş nesne döndürüyor, hesapHucresi onu kullanmıyor.

## DOĞRULANMADI
- 100'den çok banka hesabında üç haneli alt hesap kodu Excel'de sayıya döner (typedCell "102.100" biçimini 102100 okur); programın böyle kod verip vermediğine bakılmadı.

## DENENMEYEN
POS satışlı veri (tahsilat oran tarihi yüzünden reddedildi, POS satırı yok) · silinmiş kaydın Kayda Git'i ekrandan · kırmızı "Aktif ile Pasif eşit değil" uyarısı · Kural Farkı fişli tablo · 20.000 satırı aşan PDF · Fatura Ayarları'ndan tür değiştirme · ikinci şirket · Windows.
