YÜKSEK / ORTA VAR (YÜKSEK 0, ORTA 3) — aday t255-aday = yerel aday, 25.12.2026. Defter, KDV, mali tablo, iptal ve devir sayıları elle hesapla tuttu; üç ORTA bulgu aşağıda. (Lisanslı SMMM görüşü yerine geçmez.)

## ORTA 1 — Devirden sonra Vergi Ödemesi geçen yılın KDV borcunu 0 gösteriyor, yıl boyunca KDV borcunu eksik gösteriyor (2.5.4'te de var)
- Ekran: Banka → hesap → + Vergi Ödemesi. Adım: 31.12.2026'da ödenecek KDV'si (360) 790,67 olan şirketi devret; 25.01.2027'de öde.
- Beklenen "KDV (Ödenecek ₺790,67)" (Mizan, Bilanço, Devir Raporu, devredilmemiş ikiz) ↔ görülen "₺0,00" ve "KDV için ödenecek vergi bakiyesi (360) 0,00 TL; ödenen 790,67 TL bu bakiyeyi aşıyor".
- "Yine de Kaydet" sonrası Mart 2027 KDV'si 794,03 iken form 3,36 yazıyor. 2028 devrinde 480,00 yerine yine 0,00. Defter doğru, formun sayısı yanlış. Resim: devirli-vergi-odemesi-0.png
- Sıklık: Aralık'ta KDV çıkan her devredilmiş şirkette her yıl. Öneri: devir açılışındaki 360 tutarı formda KDV borcuna sayılsın.

## ORTA 2 — Alıştan iade alacağı "Karşılığı Girilmemiş Ödeme" sayılıyor; Karşılığını Yaz onu gider yapıyor (bu sürüm getirdi)
- Ekran: Raporlar → Vade Takip → Verilen Avanslar; cari kartı; Devir Ön Denetimi. Adım: 31.12.2026 alış 1.200 (1.000 + 200), aynı gün 1.200 ödeme, 360'lık alıştan iade; Seçilenlerin Karşılığını Yaz → Tümünü Seç.
- Beklenen: ödemenin faturası var, 360 tedarikçiden iade alacağıdır, listeye girmez ↔ görülen: 360 listede, yazılınca gider 360 (KDV'si dahil), tedarikçinin borcu 0. Resim: iade-alacagi-karsiligini-yaz.png, iade-alacagi-gider-oldu.png
- Sürüm belgesi güncellemeden sonra bu listeye bakılmasını istiyor; Ön Denetim de "gider ise Karşılığını Yaz ile kapatın" diyor. Sıklık: ödenmiş alıştan mal iade edilip para alınmadıkça. Öneri: iadeden doğan kısım listeye girmesin ya da "iade alacağı" diye ayrılsın.

## ORTA 3 — Devredilmiş dosyada, KDV payıyla tamamı değersiz yazılmış faturadan iade alınınca KDV iki kez indiriliyor (çok seyrek)
- Adım: Nisan 2026 fatura 1.000 + 200; 480 iade (KDV 80); Eylül'de kalan 720 Değersiz, KDV payı 120 (200'ün tamamı bitti); devir; 12.02.2027 aynı faturadan 5 adet iade.
- Beklenen (devredilmemiş ikiz): iade nedenini yazarak reddediliyor ↔ görülen: kaydediliyor, Şubat KDV indirimi 100 fazla, cari 600 alacaklı.
- 2.5.4 de iadeyi kabul ediyor, ama KDV payı kutusu bu sürümle geldi; iki kez indirim bu sürümde doğuyor. Öneri: arşivdeki Değersiz satırı da aynı denetime girsin.

## KULLANICIYA SORULMALI
1. (ORTA 2) Tedarikçiye 1.200 ödediniz, 360'lık malı geri verdiniz. A (öneri): 360 bu listede hiç çıkmasın. B: çıksın ama yanında "İade alacağı" yazsın, Tümünü Seç onu seçmesin.
2. (ORTA 3) A (öneri): devirden sonra da iade reddedilsin, nedeni yazılsın. B: uç durum böyle kalsın (BİLİNEN SINIR).
3. Müşterinin 500 borcu var; aynı gün 100 ödedi, kalan 400'ü Şüpheli Alacağa aldınız. Program 100'ü şüpheliden düşüyor: şüpheli 300, normal 100 (2.5.4'te de). A: şüpheliye almadan önce yazılmış aynı günkü tahsilat düşmesin (şüpheli 400).
   B (öneri): uç durum böyle kalsın (BİLİNEN SINIR); şüpheliye ertesi günün tarihiyle alınınca 400 kalıyor. Bakiye iki durumda da 400.

## DÜŞÜK
- MEVZUAT, YAYINDAN ÖNCE TEK CÜMLE: kılavuz (Şüpheli Alacaklar 4) ve sürüm belgesi KDV payı için "aciz vesikası"nı yeterli gösteriyor. Özelge özetlerine göre aciz vesikası alacağı değersiz yapmaz, şüpheli alacağa dayanak olur; müşteri buna göre KDV indirirse fazla indirim olur. Ekrandaki cümle doğru.
  Birincil özelge metni okunamadı (DOĞRULANMADI). Öneri: "aciz vesikası" çıkarılsın, "kesin mahkeme kararı ya da kanaat verici vesika" denilsin.
- 002'de Devri Yenile bitince sayfa 001'e dönüyor ve "2026 devri uygulanmamış… devri uygulayın" yazıyor (devir yenilendi; 2.5.4'te de). Resim: devri-yenile-sonrasi-yanlis-sirket.png
- "Sil kapalı" cümlesi "ters kayıt iptal gününe yazılır" diyor; geçen yılın mahsuplu Aralık faturasında İptal Et de reddediliyor (reddin gösterdiği yol çalıştı).
- İkinci yıl devrinde Ön Denetim, iki yıl önceki avans için "Dönem Kilidi'nde kilidi kaldırın" diyor; devredilmiş yılın kilidi kaldırılamıyor.
- Sürüm belgesi "müşaviriniz Açılış Eşleştirme ile kendisi aktardıysa" diyor; 519 sıfırken (olağan durum) 590 → 570 fişi reddediliyor. Kâr payı dağıtımının girileceği yer de bulunamadı (331 listede yok).
- Kesin Değil: "Maliyet Tahminidir" (stoklu) ve "Defter Türü Bilanço Esası değil" yıl içinde giderilemiyor; kılavuz "nedenleri giderin" diyor. Devri Yenile'den sonra eskiyen KDV mahsubu (190 ve 360 320 TL fazla) KDV Özeti'nde yazıyor, Bilanço'da yazmıyor.
- Mevcut borçtan yeni kart formu 1.040 dolu geliyor, sonra "en çok 600" diye geri çeviriyor. Toplu Karşılığını Yaz'da tür hep Diğer Giderler geliyor.
- Gider Ödemesi'nden sonra aynı giderin faturası girilince uyarı yok, gider iki kez yazılıyor; cari Alacaklı görününce anlaşılıyor, ödemede kutuyu kaldırmak düzeltiyor. Kılavuz bunu yazmıyor, başlığı da KDV'li faturası olan elektriği örnek veriyor.
- Devirli dosyada: İade Faturaları raporunda asıl fatura no boş (kartta var); Tahsildeki Çekler'de bankaya veriliş günü 01.01; Fatura ve Banka Hareketleri'nde geçen yılın faturasını kapatan tahsilatlar yok; dönen ciro çeki Alacak Yaşlandırma'da 1–30 gün (toplam aynı).
- Yevmiye ve Büyük Defter'de Madde No yok (mb-1 §1.10). Çek alındı satırında Kayda Git evrakı değil cariyi açıyor. Önceki dönemde veri yokken "0,00" yazıyor. Devir Raporu'nun Listeler bölümünde iç kimlikler görünüyor.

## Tablolar
| ELLE HESAP = PROGRAM | Sonuç |
|---|---|
| Hesap Planı Mizanı, 2026 (13 tarih, 10–29 hesap; iki şirket) | fark 0 (Borç Yaz'ı ben 649'a yazmıştım, program 602 kullanıyor; tasarım, 2.5.4'te de) |
| KDV mahsubu Ocak–Aralık 2026 | on iki ay aynı |
| Gelir Tablosu / Bilanço 20.12.2026 | zarar 105.246,52; Aktif = Pasif 149.255,95; maliyet 2.489,02; ekran = PDF = Excel (PDF'nin son satırları okunmadı) |
| Büyük Defter = Mizan (98 hesap / dönem) | fark 0; 2026 Yevmiye toplamı = Mizan toplamı 907.658,06 |

| DEVİRLİ = DEVİRSİZ | ikiz | devirli | aynı mı |
|---|---|---|---|
| 2027 sonucu (Mart / yıl) | −4.663,43 / −8.259,05 | aynı | evet |
| Bilanço 31.12.2027 | 147.146,42 | 147.146,42 | evet; 580.2026 −104.000,33 ve 591 −8.259,05 ayrı |
| KDV Özeti, Gecikmiş, taksit, stok | — | — | evet (ORTA 3'ün iadesi çıkarılınca) |
| Vergi Ödemesi formu | 794,03 | 3,36 | HAYIR (ORTA 1) |
| Açılış = kapanış (2026, 2027) | Devir Raporu | hesap farkı 0 | evet; Devri Geri Al sonrası 28 hesap elle hesapla aynı |

| KARAR ÖRNEKLERİ | kararın sayısı | ekran |
|---|---|---|
| 5.000 sat / 8.000 al / 10.000 öde | gider 7.000, bakiye 0 | aynı |
| Ortaktan 50.000, 20.000 maaş kutulu | gider 20.000, borç 50.000 | aynı; sonradan işaretli ödeme de aynı |
| Değersiz 10.080, karşılık 6.000 | KDV 1.680, 659 2.400 | aynı; tam karşılıkta fazlası 644'te |
| Şubat faturası Mart'ta iptal | Şubat değişmez | Şubat KDV Özeti birebir aynı |
| Aralık (ve Kasım) faturası Ocak'ta iptal | 31.12; mahsupluysa ret | aynı |

| 2.5.4 → 2.5.5 | Sonuç |
|---|---|
| Cari bakiyesi, KDV Özeti, Mizan (devirli ve devirsiz şirket) | aynı; yalnız ad, TOPLAM satırı ve yeni raporlar farklı |
| 2.5.4 ile devredilmiş dosyada Devri Yenile | tamamlandı; değersiz yazılmış kartta Tahsil Edilen 900 → 300 düzeldi |

## GÖRÜŞ — Bilinen Sınırlar ve müşavir satırları
Yazılanlar doğru ve anlaşılır; eksikler ORTA 1–3 ile yukarıdaki aciz vesikası, 590 → 570 ve "gider faturası sonradan gelirse" cümleleri. Aralık iptalinin 31.12'ye yazılması kullanıcı kararı; KDVK 35 düzeltmeyi "değişikliğin vukubulduğu dönem"e bağlıyor,
"müşavirinize sorun" satırı bu yüzden kalmalı. Kaynak (metin okundu, 25.12.2026): KDVK 29/4, 30/e, 35 https://www.mevzuat.gov.tr/mevzuatmetin/1.5.3065.pdf

## DOĞRULANMADI
Aciz vesikası özelgeleri (yalnız arama özeti: https://www.lexpera.com.tr/mevzuat/ozelgeler/e-93181689-105-16107-sayili-ozelge-1 , https://www.alomaliye.com/2021/03/04/degersiz-alacak/) · değersizden sonra tahsilatta KDV · Aralık faturasının Ocak iptalinde dönem için özelge.

## DENENMEYEN
Telefon ekranı; gerçek e-Belge iptali; döviz; kasiyer ve muhasebe rolleri (yalnız yönetici); senet; Şirket kredi kartıyla Gider Ödemesi; tevkifatlı ve taksitli değersizin devirden sonraki hâli; elle yazılan makbuz PDF'leri (yalnız Taksit Ekstresi okundu);
İşletme Hesabı seçeneği (Bilanço, Serbest Meslek ve seçilmemiş hâl denendi); değersiz alacakta kutu işaretsizken 2.5.4 ile yan yana karşılaştırma (elle hesapla tuttu); KDV'li iki yıl üst üste kâr payı dağıtımı.
Veri girişinin çoğu programın API'siyle yapıldı; form, iptal, mahsup, devir, Devri Yenile ve Geri Al ekrandan yürüdü.

## Okunan dosyalar
Görev metni, MALI-MUSAVIR-AJANI.md, 2.5.5-DEGISIKLIKLER.md, EK-3, mb-1-girdi.md, kılavuz PDF'i; 2.5.4-DEGISIKLIKLER.md'de iki sözcük araması. server/, client/ kaynağı, test/, tools/, docs/kanit/, git geçmişi ve iş listeleri açılmadı. Oturumun otomatik
görev listesi hatırlatmalarında başka incelemelerin bulgu başlıkları göründü ("Vergi Ödemesi devredilmiş dosyada" dahil); ORTA 1'i ondan önce kendim üretip göndermiştim, öbürleri kullanılmadı.
