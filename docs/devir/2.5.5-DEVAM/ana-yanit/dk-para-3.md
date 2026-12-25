<!-- dk-para-3 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T12:21:41 UTC) -->

HÜKÜM: YÜKSEK YOK · ORTA bulgu VAR (3). Taban 89abbb2ad; önceki kod 2bf8999d2 ayrı kopyada; v2.5.4 etiketin gerçek koduyla.

**B1 — ORTA (Y1): düzeltmesiz Devri Yenile, düzeltilmeyen carinin Gecikmiş'ini değiştiriyor.**
- Örnek: 600 TL taksitli satış (3 × 200, ilk vade 10.01) · devir · 08.01 iade 200 · 09.01 iade 50 · 12.01 ilk iade iptal · 13.01 Yenile. Gecikmiş ikizde 200, devirlide 200 → 150; taksit kalanları 200·150·200 → 150·200·200.
- Ocak tahsilatı silinince de (200 → 150), düzeltilince de (100 → 50) aynı. Kart resminde görüldü.
- Önceki kodda AYNI, yayındaki v2.5.4'te YOK: gerileme paketin kendisinden (5b25fecff), bu turdan değil.
- Kök: `server/lib/devir/renew.mjs:509-535`; iadenin kapattığı taksit bugün duran kayıtlarla yeniden kuruluyor, sonradan iptal edilen / silinen kayıt sıraya girmiyor.
- Öneri: oturumda düzeltilmeyen caride bu kayıt hiç yeniden kurulmasın; düzeltilende iadeden sonra kayıt değiştiyse aynen kalsın.

**B2 — ORTA, nadir koşul (Y1): devrin kilit anı kayboluyor.**
- Yenile → `sirketler.json` arşiv kaydı kaybolur ve program onarır → ikinci Yenile: Gecikmiş 290 → 0, Mutabakat Testi 'tamam' diyor. Önceki kodda koşulmadı.
- Kök: `server/routes/devir.mjs:1356` onarılan kaydın `createdAt`'ini (yenileme anı) okuyor. Öneri: önce canlı dosyanın `devir.years` kaydındaki `first`, yoksa `at`.

**B3 — ORTA, BAŞ MİMAR KARARI değerlendirmesi (Y2): yalnız adı / notu değişen kart Yenile'de düzelmiyor, program söylemiyor.**
- 03.01 iade 200, 08.01 iptal, 09.01 kartın adı değişir, iki Yenile: ikiz kart 600 / Gecikmiş 200; devirli kart 400 / Gecikmiş 0 ve Açık Faturalar'da taksitli faturaya 200'lük satır. Ad değişmeyen aynı cari ikizle eşit. Gerileme değil.
- Kök: `renew.mjs` `grownCards` ad ve notu da sayıyor; yazdığı `yeniYildaKalan` listesini hiçbir ekran okumuyor. Öneri: ölçüt yalnız toplam, durum, taksitler olsun; yeni yılda kalan kart sonuçta adıyla yazılsın.

**İddialar**
- Y1 ÇÜRÜTÜLDÜ (B1, B2) · Y2 KISMEN (yalnız B3) · Y4, Y6, Y7, Y8 DOĞRULANDI.
- Y3: iki duran cümle doğru, yazdığı yol sonuç verdi; reddedilen iptalin cümlesi üretilemedi.
- Y5 doğrulandı, Mahsup Et adayları hariç (aşağıda). Y8: 26'şar caride sayı farkı 0.
- Y9: avans işareti ve iade kartı koşuldu; gider karşılığı ve alış fiyatı yalnız koddan okundu.
- Y10: `devir-goz-255` B1'i ve kilit anını yalnız ilk Yenile'de doğru yazan kodu geçirirdi. `devir-gecmis-rastgele-255`te Yenile, iade iptali, kayıt silme / düzenleme, tedarikçi, taksite sayılmış çek yok.
- Kendi üretecim: 11 tohum, 264 cari, tohum başına 2 Yenile. Bilinen sınıflar, B3 ve aşağıdaki çek maddesi dışında sayı farkı çıkmadı.

**KARAR ÇELİŞKİSİ:** B1 ve B3, S-KD3-3 = a ile çelişiyor. Başka çelişki bulunmadı (kimlik / anahtar sözcük aramasıyla).

**KULLANICIYA SORULMALI:** Ayşe Hanım'ın 600 TL'lik kartı iadeyle 400'e inmiş, iade iptal edilmiş, siz kartın adını değiştirmişsiniz; Devri Yenile ne yapsın? A (ÖNERİ): kart 600 olur, ad kalır; yalnız taksitlere dokunulduysa kart kalır ve program yazar. B: kart 400 kalır, program 'yenilenmedi' der.

**SONRAKİ SÜRÜME (v2.5.4'te de aynı)**
- Geçen yıl belirli taksite sayılmış çek yeni yılda dönünce taksit açılmıyor (kart kalanı ikiz 600, devirli 400; o gün Gecikmiş 200 / 0; bakiye doğru). Müşteri etkisi var, öncelik öneririm.
- Mahsup Et, devrin 'Borç / Alacak Toplamı' özet satırını aday gösterip kabul ediyor; Açık Faturalar'ın sayısı değişmedi.

**DOĞRULANMADI:** iptal reddinin cümlesindeki "yeni yılda düzeltip yeniden deneyin" yolu, engel yeni yılda zaten giderilmişse sonuç vermeyebilir.
**DENENMEYEN:** ana şirket (001), PDF / Excel, Silinenler'den geri yükleme, POS / banka tahsilatı, stoklu iade, Mevcut Borç kartı, ikinci yıl devri, Windows, TZ, hız.

Yedek dalı `claude/ajan-255-dk-para-3` ucu 749c36cac: `docs/devir/2.5.5-DEVAM/dk-para-3-rapor.md` + `dk-para-3-betik/`. Ham çıktı ve resimler `/root/destek-ortam/dk-para-3` (resimler `ekran/`). Süren koşum yok.
