YÜKSEK bulgu YOK, ORTA bulgu VAR (2): B1 ve B2 — ikisi de belge / kılavuz cümlesi, program davranışı bu farkta değişmedi. (dk-inceleme-2, yalnız BELGE / K11; fark 8499a3f30 → 1cb3008b8)

Betikler ve günlükler: /root/destek-ortam/dk-inceleme-2/belge/ (b1 … b9, e1-ekran; hepsi çıkış 0). Sayılar TL, programın kendi API'si ve ekranı.

## Bulgular
B1 ORTA — "kilit konduysa kaldırıp yeniden koyun" öbür ürünlerin 31 Aralık değerini Ocak fiyatıyla dondurur.
- Yer: docs/2.5.5-DEGISIKLIKLER.md:171-172 (uyarı hiç yok); kılavuz HTML:486 ("yeni yılın fiyatlarını ondan sonra değiştirin" der, zaten değiştirene yol yok).
- Şart (3): iptal edilen yanlış fiyatlı alış Ocak'ta fark edilir · alış faturası olmayan başka bir ürünün Alış Fiyatı Ocak'ta değişmiştir · yazıldığı gibi kilit kaldırılıp yeniden konur ve devir yapılır.
- V 10 adet × 50 = 500. 03.01'de V 80 yapılır, 04.01'de U düzeltilir, kilit kaldır-koy, devir: V 800, Mizan 153 1.500 yerine 1.800 (b1 F6; kilit hiç yokken de F8). S-D4B1-1 = A'nın ("31.12'deki kart fiyatı") tersi. Uyarı çıkmaz, Mutabakat yeşil.
- Denenen doğru yol: V'yi 50'ye döndür → kilit kaldır-koy → V 80: U 1.000, V 500 (b3 B1x).
- Öneri: "Ocak'ta başka ürünün fiyatını da değiştirdiyseniz kilidi koymadan önce eski fiyatına döndürün, kilitten sonra yeniden yazın." İki belgeye de.

B2 ORTA — "hiç borç kalmadıysa kartı silin" karttan alınmış parayı da siler.
- Yer: docs/2.5.5-DEGISIKLIKLER.md, BİLİNEN SINIRLAR "Borç Yaz ile girilmiş borç taksitlendirildikten sonra…" (cümle bu farkta eklendi).
- Şart (3): Borç Yaz'dan açılmış taksit kartı · karttan nakit tahsilat var · Borç Yaz satırı tahsil edilen kadara indirilir ya da silinir.
- 600'lük kart, 100 nakit tahsil, satır 600 → 100: bakiye 0, Kasa 1.100. Kartı Sil: bakiye 100 borçlu, Gecikmiş 100, Kasa 1.000. Satır tümüyle silinmişse −100 → 0: müşterinin alacağı kaybolur (b5 T1, ekranda e1 B2). Onay penceresi "hareketleri Kasa'dan düşer" der. Banka tahsilatlıda silme 409, yani yol kapalı (b6 U1).
- Denenen doğru yol: Kartı Kapat — bakiye 0 / −100 ve Kasa 1.100 aynı kalır.
- Öneri: "hiç borç kalmadıysa Kartı Kapat'a basın (karttan tahsilat yoksa silebilirsiniz)."

B3 DÜŞÜK — "Bakiye aynıdır; … gidere yazılan tutarı da buna göre değişir" (DEGISIKLIKLER 176-177): Gider Ödemesi'nden sonra bakiye de aynı değildir. 5.000 alındı, 3.000 borç; Ocak'ta 3.000 kutusuz + 4.000 kutulu: devredilmemiş gider 1.000 / bakiye −2.000; Sadece Bakiyeyi Aktar ve 2.5.4 devirli gider 4.000 / bakiye −5.000; 2.5.4 + Devri Yenile 1.000 / −2.000 (b5 T4). Şart 4. Öneri: "Gider Ödemesi'nden sonra bakiye de o kadar ayrışır; 2.5.4 ile devredildiyse önce Devri Yenile."
B4 DÜŞÜK — "Davalık müşteride İADELİ faturaya bağlı çek 31 Aralık kilitlenmeden önce yazıldıysa…" sözüne eklenen "iadeli" yanlış daraltma: iadesiz faturada da, kilit olsa da olmasa da çek 1.000 → 1.200 kabul edilir, şüpheli 500 yerine 300 (b8, b9). Nakit için eklenen "iadeli" ise DOĞRU (b7). Öneri: çek cümlesinden "iadeli" ve kilit şartı çıksın.
B5 DÜŞÜK — kılavuz 408: "Alacak Yaz ve Banka'daki Diğer Gider yalnız Gelir Tablosu'ndadır" eksik; Kasa çıkışı (50) ve Banka Masrafı (8) da Gider Raporu'nda yok, Gelir Tablosu'nda var (b5 T3).
B6 DÜŞÜK — client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf 8499a3f30'dan kalma; yedi yeni kılavuz cümlesi PDF'te yok (ders 42). Aday kapısından önce yeniden üretilmeli.

## K11 — denenen cümleler (doğru çıkanlar)
- Alış Fiyatı → Dönem Kilidi sırası: Aralık'ta düzelt 1.000; Ocak'ta düzelt → kilit 1.000; kilit → düzelt 10.000; hiç kilit yok 10.000; aynı günü yeniden kaydet 10.000; kaldır-koy 1.000; 30.11 → 31.12 1.000; silinen alış 1.000 (b1). Devirden sonra Devri Yenile'de yalnız fiyat 10.000, fiyat + kilit kaldır-koy 1.000 (b6 U4; belgede yazmıyor).
- Üç yeni sınır: Sadece Bakiyeyi Aktar + son taksit Aralık'ta: Gecikmiş 300 (devredilmemiş 600), bakiye 600 (b3 L1) · Şüpheliden Çıkar 20.11: 15 ve 19.11 tahsilatı 409 "yöneticinize bildirin", 20 ve 25.11 kabul (b4 S1) · stok kartından Tedarikçiye İade 360 uyarısız, faturadan İade 360 uyarılı (b4 S2).
- CHANGELOG, özet, §4: mahsubu yapılmış Şubat'ın KDV'si, Gelir Tablosu ve mizanı iptalde değişmez (hizmet ve stoklu); kilitliyken 409, kilit kaldırılınca işler; Devri Yenile'de iptal 7.200 → 1.200, 360 200; bu yıl iade faturası bakiye 0 (b2).
- §1: Düzelt'ten kutu, sonra para alınmışsa eksik (0 / 7.000 / 10.000; doğrusu 20.000 / 15.000 / 20.000); sil + kutulu yeniden doğru (b5 T2). Satışın tahsilatı önce satışı kapatır: gider 10.000 (b4 S5).
- §2 cari kart cümlesi iki devir seçeneğinde (e1 E) · §6 açılış tarihi uyarısı 1 ve 2 hesapta, iki yön (e1 G9) · §7 Karşılığını Yaz: metindeki bakiye 9.000 → 0 (b6 U2).
- §8: devirli = devredilmemiş (b3 L1); davalıkta fazlası 409, "600,00 TL'ye indirin", bölünce geçer, normal borç varsa kabul (b7); fiyatsız ürün 60, faturalı ürün ortalama 40, hiç fiyat yok 0 (b3 L7).
- Sınırlar: Sadece Bakiyeyi Aktar davalıkta durur, Borç ve Alacakları Aktar ya da bölme ile geçer (b3 L4) · Ocak iadesinin iptali: kart 600 + ayrı 300; Devri Yenile 900 (b3 L6) · taksitli faturada cari / tarih değişince vade ve not silinir (b4 S4) · Otomatik Dağıt 400 → Kalan 300 (b4 S3).
- Kılavuz: Görüşme Notu kutusu yalnız Haciz Takibi açık ofiste (e1 N) · Değersiz sorusu yalnız alacaklı duruma getirende (300 ve 400 sormaz, 500 sorar; b4 S6) · Önceki yıl KDV mahsubu nedeni yalnız Bilanço'da, giderince kalkar (b6 U3).

## Karar çelişkisi
Aranan: S-D4B1-1, S181 = B, "kartı silin" (GECMIS-KARARLAR, 2.* iş listeleri, banka planı, C7B). B1'in yolu S-D4B1-1 = A'ya aykırı sonuç verir; başka çelişki bulunmadı.

## SONRAKİ SÜRÜME
- Kilit yeniden konunca kart fiyatları 31.12'deki değil o günkü fiyatla donar (program davranışı; fark öncesinde de böyle).
- "Satışların Maliyeti Tahminidir yazısı yıl içinde kalır": Ocak'ta, devirden önce 2026 için de durur (b4 S8).

## DENENMEYEN
- Otomatik Ödeme Hatırlatma'nın gerçekten gitmediği (WhatsApp bağlantısı kurulmadı; yalnız gecikmiş 0 okundu).
- §8 "519'u dağıtırken" cümlesi: ikinci devir koşulmadı; yalnız 519 = 0 iken Açılış Eşleştirme'nin kapalı olduğu görüldü.
- Kredi kartı hesabında açılış tarihi uyarısı; Ön Denetim'in birden çok ödemeli cümlesi ekrandan (devir koşuldu, cümle koddan okundu: server/lib/devir/preflight.mjs:551).
- Değişmeyen "Ocak da kilitliyse devir durur" cümlesi benim düzenimde üretilemedi (devir geçti); ayrı araştırılmadı.
