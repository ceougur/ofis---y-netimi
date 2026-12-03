# 2.5.2 — BİRLEŞİM (f) ana oturum kanıtı (03.12.2026)

Birleşen işler (sınama ağacı /dev/shm/sa-f; etiketler t252-f-sinama1 = 18b0a947, t252-f-sinama2 = b09f07147):
- f8427f47 — kilit birleşimi (t252-kl-birlesim) + D4b tur 2 (takas, 001 hazırlığı, yeniden denemeli dosya işlemleri; t252-d4b2-uc = 4d82ddf0) + D4c tur 1 (Devri Geri Al, WhatsApp kabul testi, Devri Yenile tasarım notu; t252-d4c1-uc = 98a130ee).
- 2d80fe4b — Mİ-2 (d) Rapor Merkezi'nde gruba göre rapor (t252-mi2d-uc = 5492a149).
- b72d0165 — BKT-1 birleşik küçük tur 1 (tarih elle yazımı, yazı stili / punto; t252-bkt1-uc = 71794e42).
- 18b0a947 — dört yeni ekran senaryosu CI / yayın / npm listelerine.
- b09f0714 — BM-F-1: bankalı rapor testi Mİ-2 grup süzgecini her seçeneğiyle dener (katalog korumasının kırmızısı üzerine; ana oturum).

Koşular (komut + çıkış + sayı: `ADIMLAR.txt`; her koşunun aracı çıktısı `kanit-araci/`, konsolu `konsol/`; betikler `betik/`):
- Yeni kod iki TZ: D4b2 101 / 101, D4c1 45 / 45, Mİ-2 (d) 106 / 106 (UTC ve İstanbul); dört yeni ekran senaryosu iki TZ 8 / 8 koşu (grup raporu 32, BKT-1 cari 36, bildirim 23, tarih elle tarama 30).
- Eski kod kırmızıları (t252-kl-birlesim / t252-d4a2-taban ayrı kopya): hepsi BEKLENEN nedenle (`ders38-eski-kirmizi-nedenleri.txt`).
- Mutasyon: D4b2 dört parça iki TZ, D4c1 iki TZ, Mİ-2 (d) — ham sonuçlar `mut-*`; BM-F-1 testi 5 / 5 YAKALANDI (`f-bmf1-mutasyon.txt`).
- Komşu ekran senaryoları (ders 10, 37): EK2–EK4 bütün parçalar GEÇTİ (mobil-ozet-247 ve mobil-iphone-248 ders 10 taramasıyla eklendi).
- Kâhin ↔ program: cari 29.333 / 29.333, defter 187 / 187.
- Tam npm test dört parça (UTC, 18b0a947): P8a 1.810 / 1.810, P8b 1.586 / 1.586, P8c 1.842 / 1.843 (tek kırmızı: test/raporlar-210-banka.test.mjs katalog koruması "cari-tahsilat: group seçenekleri testte yok" — Mİ-2'nin yeni Grup / Alt Grup seçenekleri bankalı rapor testinde denenmiyordu; ürün hatası değil, test açığı → BM-F-1), P8d 1.582 / 1.582.
- BM-F-1 düzeltmesinden sonra (b09f0714): test/raporlar-210-banka.test.mjs 48 / 48 UTC ve İstanbul; P8c'nin değişen dosyası + komşuları (raporlar-224, mi2d) 120 / 120 (f-tam-P8c-yeniden).
- Ekran yürüyüşü ve tarih süzgeçleri (kullanıcı isteği 03.12 ~03:47 — D BM-TARIH-1): yeni kod 30 / 30 canlı yenilemede bozulmadı; 2.5.1'de 11 / 30 bozuk; F1–F3 BKT-2'ye.
- Soru adayı (dar kontrol BM-DKMB-1): ana oturumun kendi sondası `betik/soru-grup/` iki TZ + eski kod → S-GRT-1 soruldu, A yanıtlandı (BKT-2 + Mİ-2 küçük turunda kodlanır).

Hız kabulü (ders 47, 52, 53 (a); `olcum/`; özel kilit altında, yük her satırda ≤ 2 — geçerli):
- H1 Mİ-2 (100 bin satır, 2.084 cari, 40 grup; ortanca önce → sonra): Cari Bazında Tahsilat 1.714 → 1.560 ms, Geciken Taksitler 663 → 658, Taksit Tahsilatları 174 → 171, Taksit Vade Listesi 489 → 422, Cari Liste 813 → 773, Grup Özeti 905 → 868. KÖTÜLEŞEN YOK. Yeni Grup Bazında Tahsilat ve Gecikme 1.428–1.464 ms (var olan Cari Bazında Tahsilat düzeyinde). 'Olay döngüsü en çok' iki koşu arasında aynı istekte 0 ↔ istek süresi arasında yer değiştiriyor (örnekleyici zamanlaması) — ortanca esas alındı.
- H2 BKT-1 Cari Listesi dönemli yükleme (ekrandan, 3 tekrar ortanca): Bu Ay 1.011 → 1.028 ms (+%1,7, gürültü), Dönem Yok 993 → 903, Tarih Aralığı 1.155 → 1.021. KÖTÜLEŞEN YOK.
- H3 açılış 001 (100 bin): önce 24.680 / 25.266 ve 23.226 / 23.039 ms; sonra 23.696 / 22.631 ve 22.207 / 22.672 ms. KÖTÜLEŞEN YOK.
- H4 takaslı devir (YENİ yol): 002 toplam 7,4 sn, olay döngüsü en çok 28 ms (yeniden açılış hariç); 001 (100 bin) toplam 54,9 sn — olay döngüsü bütçesi (50 ms; BM-D4B2 (7)) AŞILDI: ön izleme 125 ms, başlat 119 ms, kopya 650 ms, yeni yıl 243 ms. Var olan yolun kötüleşmesi değil (yol yeni; devir yayında değil) → D BM-F-HIZ: yapısal hız işine (BAĞIMLILIK 20) yazıldı, birleşimi tutmaz.
- H5 Devri Geri Al (YENİ yol): 002 4,9 sn, 001 31,2 sn; olay döngüsü en çok ≤ 16 ms. Bütçe içinde.

Dar kontroller (prensip §3; ayrı ajanlar, kodu ve kararları okuyarak; ana oturum bulguları yeniden üretti):
- D4b tur 2 + D4c tur 1: YÜKSEK / ORTA YOK; üç DÜŞÜK (D BM-DKF-0).
- Mİ-2 (d) + BKT-1: YÜKSEK / ORTA YOK; soru adayı S-GRT-1 (yeniden üretildi, A yanıtlandı); test açıkları BKT-2 + Mİ-2 küçük turuna (D BM-DKMB-1).
- BM-F-1 test farkının dar kontrolü BKT-2 + Mİ-2 küçük turunun TEK dar kontrolüne girer (D BM-F-1).

DENENMEYEN / BİLİNEN SINIRLAR: Windows bu birleşimde CI ile okunur (dosya işlemleri D4b2 / D4c1 — ders 18, 48: windows.yml × 2); 1 M satırda devir süresi (tahmin 8–9 dk, bütçe 5 dk) ölçülmedi — BM-F-HIZ; ekran görüntüleri (24 MB) not defterinde kaldı, depoya konmadı.
