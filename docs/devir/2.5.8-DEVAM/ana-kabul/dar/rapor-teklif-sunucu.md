# teklif-sunucu dar kontrol — taslak (bulgu çıktıkça)
B1 (ORTA) — 2.5.7 ile devredilmiş dosyada Devri Geri Al ön bilgisi 2.5.8'de yazılan teklif/siparişi SAYMIYOR ("Devirden sonra girilen kayıt yok"), belgeler kaybolur. b1-devir257.mjs (eski) + b2-gerial.mjs (yeni): 3 teklif + 1 sipariş, sayım 0, geri alınca 0. Kök: server/lib/devir/undo.mjs:169 (eski yedekte trade_docs tablosu yok → continue).
b3-arsivyenile.mjs: 2.5.7 arşivi 2.5.8'de açılıyor (teklif/stok/kalem araması 200), Yenile sonrası teklif/sipariş satırları aynı (oturum adresi betikte yanlıştı, düzeltilip yeniden koşulacak).
B2 (ORTA) — Kabulde seçilen carinin boş alanları teklifteki alıcıdan TEK TEK doluyor: adres cariden, il/ilçe tekliften → "Kızılay Cad. 5 Çankaya Ankara Kadıköy / İstanbul"; Hasan Demir'e Demir Yapı Ltd.'nin vergi no'su. b6-kabul.mjs. offer-input.mjs partyFromAccount; offers.mjs accept.
b4-hesap.mjs: 120 belge, BigInt modelle teklif/hesapla/sipariş/fatura/Excel farkı 0. b5a/b5b: iki şirket, göç yetkileri, eski+yeni yedek geri yükleme, mutabakat iyi. Fatura PDF özetleri eski kodda da aynı.
B2 ek: silinmiş cari Veli Kaya'nın (VKN 1234567890, İzmir) teklifi Selim Ak'a kabul edilince sipariş "Selim Ak, Yeni Cad. 9, İzmir, Vergi No 1234567890".
b7-goc.mjs: yarıda kesilen göç tamamen geri alınıyor, yeniden koşunca tamamlanıyor. b1k/b2k: 2.5.8 ile devredilmişte sayım 4 (B1 yalnız ≤2.5.7 devrinde).
b8-lisans.mjs: salt okunurda yazma uçları 403, okuma/PDF/Excel 200; Silinenler'den geri yükleme açık (/api/admin/ genel izni, eski davranış). b9-gece.mjs: 00:30 TSİ'de tarih/numara 2027, fatura ile aynı gün.
YÜKSEK yok. SON.
