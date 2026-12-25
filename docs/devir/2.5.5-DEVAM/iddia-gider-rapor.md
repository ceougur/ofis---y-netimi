# İddia sınaması — gider (§1, §7, BİLİNEN SINIRLAR 169–180) · aday 8499a3f30

Sonuç: 49 iddia · 42 DOĞRU · 1 YANLIŞ · 4 YANILTICI · 2 DENENMEDİ. Örnek sayıların hepsi belgede yazdığı gibi çıktı. SÜREN KOŞU: yok.
Betikler ve ham çıktılar: /root/destek-ortam/iddia-255/gider/ (a: §1 sayıları · b, c, g, m: sınırlar, sıralar, çıkış yolları · d, h: devir, Devri Yenile · s, k: ekran, ileti; resimler ekran/). Hepsi çıkış 0.

## Bulgular
1. YANILTICI · ORTA · satır 21 ("sonradan … işaretlemek de aynı sonucu verir"). 30.09 maaş 20.000 kutusuz, 10.10 aynı kişiden Tahsilat 50.000, sonra 30.09 ödemesinin Düzelt'inde kutu → gider 0, bakiye −30.000.
   Baştan işaretli olsa 20.000 / −50.000. Ekrandaki cümle "Bu ödeme açık borcu kapatmış" (o gün açık borç yoktu). Para 8.000 olsa gider 12.000. Çıkış: ödemeyi silip kutulu yeniden girmek (20.000 / −50.000). Koddaki
   açıklama bunu bilinçli kural diye yazıyor. 150 rastgele çiftte: ödemeden sonra kayıt yoksa 100/100 aynı; sonradan kayıt varsa 50'nin 9'unda farklı.
2. YANILTICI · ORTA · satır 107–108 ("ev sahibinize borç hatırlatması gitmez"). Otomatik gönderimde doğru (elendi, 0 ileti). Elle yolda bütün cariler + Yalnız Borçlu Carilere Gönder → ev sahibi işaretli gelir, metin
   "güncel borcunuz ₺9.000,00. Ödemeniz için teşekkür ederiz."
3. YANLIŞ · DÜŞÜK · satır 171. 50.000 alındı (03/2026), 8.000 borç (06/2026), 2027'de kutusuz 8.000 [açık borç, alınmış para]: devredilmemiş 8.000/42.000 · 2.5.5 Borç ve Alacakları Aktar 8.000/42.000 (aynı) ·
   2.5.5 Sadece Bakiyeyi Aktar 0/50.000 · 2.5.4 devri (iki seçenek) 0/50.000. "Bakiye aynıdır" da sonraki 5.000 Gider Ödemesi'nden sonra bozulur: −45.000 (gider 0) ↔ −50.000 (gider 5.000).
4. YANILTICI · DÜŞÜK · satır 18 ("O kişiden aldığınız para bu hesaba girmez"). Satışı da varsa tahsilat önce satışı kapatır: satış 5.000, alış 8.000, tahsilat 5.000, ödeme 10.000 → gider 2.000 (sonuç doğru).
   Sıra alış → tahsilat → satış ise gider 7.000, bakiye −5.000 (altı sıranın yalnız biri).
5. YANILTICI · DÜŞÜK · satır 110. Hazır şablon "Teşekkür" borcu olmayana da "ödemeniz için teşekkür ederiz" yazar.

## İddialar
- §1 DOĞRU: kutu yalnız Tedarikçi / Diğer · 9.000 kira (gider 9.000, bakiye 0, Kasa −9.000) · 3.000 + 12.000 → 9.000 · 2.000 ve 3.000'de kutu görünmez · 5.000 / 8.000 / 10.000 → 3.000 / 7.000 / 0 (12 varyant: vadeli,
  taksitli, iki sıra) · bakiyesi 0 → tamamı (8 varyant) · ortak 50.000 + 20.000 işaretli / işaretsiz · hep işaretli (3 cümle) · avans iki ödeme · Gider Karşılığı · Kira ve Ödemeyi Aç · sil / geri yükle · zil başlığı,
  Verilen Avanslar, iki düğme · nedenler (kilit, çek, fatura) · iade alacağı uyarısı ve Tümünü Seç · telefon · Maaş ve Personel, Finansman Gideri · Gider Raporu sütunları · KDV uyarısı.
- §7 DOĞRU: otomatik hatırlatma ve ekstre iletisi · kartta Gecikmiş 9.000 değişmez · Müşteri türünde hatırlatma gider · gecikme cümlesi · "+49 (0) 1512 3456789" → 4915123456789 (2.5.4: 49015123456789).
- SINIRLAR DOĞRU: gün sonu ölçümü · çek için Alacak Yaz (bakiye 0) · faturaya bağlıda ve telefonda yok · tarih kaydırma 7.000 + 2.000, çözümüyle 12.000 · ters sıra 4.000, çözümüyle 7.000 · aynı gün satışta olmayan
  Gecikmiş (bakiye −2.000, Gecikmiş 2.000) · iade çıkış yolu 0 / 0 · Sadece Bakiyeyi Aktar iade borcu (10.000 gider / −6.000; çıkışla 4.000 / 0).
- 2.5.4 devirli dosyada aynı iade durumu §10'da yazılı; Devri Yenile sonrası 4.000 / 0 (bir düzeltme girilen oturumda).

## Denenmeyenler
- Satır 26–27'nin "önceden zilde Tahsilat alınmadı altında" cümlesi: 2.5.4'te zil penceresi açılmadı (Vade Takip etiketi "Tahsil Edilecek Borç" görüldü).
- Satır 178–179'daki iade / taksit sapması üretilmedi (denenen iki iade ve bir taksit örneğinde sayı doğruydu); yalnız çıkış yolu sınandı.
