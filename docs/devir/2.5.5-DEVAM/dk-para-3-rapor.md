HÜKÜM: YÜKSEK YOK · ORTA bulgu VAR (3)

Taban 89abbb2ad; önceki kod 2bf8999d2 (ayrı kopya); v2.5.4 gerçek etiket kodu. Betikler: docs/devir/2.5.5-DEVAM/dk-para-3-betik/ (koşulduğu yer /root/destek-ortam/dk-para-3/betik).

## B1 — ORTA — düzeltmesiz Devri Yenile, düzeltilmeyen carinin Gecikmiş'ini değiştiriyor (Y1'e aykırı)
En küçük örnek (kucuk.mjs M1): 10.11.2026 600 TL taksitli satış (3 × 200, ilk vade 10.01) · 05.01 devir · 08.01 iade 200 · 09.01 iade 50 · 12.01 ilk iade iptal · 13.01 düzeltmesiz Yenile.
| | Gecikmiş | taksit kalanları |
|---|---|---|
| ikiz ve Yenile'den önce devirli | 200 | 200 · 150 · 200 |
| Yenile'den sonra devirli | 150 | 150 · 200 · 200 |
Aynı sonuç: M2 (07.01'de taksite 200 tahsilat, 09.01 iade 50, 12.01 tahsilat silindi): Gecikmiş 200 → 150. M6 (tahsilat 200 → 100 düzeltildi): 100 → 50. I1 (sabit1.mjs): 100 → 50. Ekranda da böyle (ekran/yan.png: aynı kart, Geciken 200,00 → 150,00).
Önceki kod (2bf8999d2): AYNI. Yayındaki v2.5.4: YOK (M1, M2, M6'da Yenile'den sonra ikizle fark 0). Yani 2.5.4'e göre gerileme; bu düzeltme turundan değil, paketin kendisinden (5b25fecff) geliyor.
Kök: server/lib/devir/renew.mjs:509-535 rewriteReturnItems iadenin yazıldığı anı BUGÜN duran satırlarla yeniden kuruyor (523); o gün var olan ama sonra iptal edilen / silinen / düzeltilen kayıt sıraya girmiyor. Bu tur yalnız 'taksitler sonradan değişmişse AYNEN kalsın' durumunu kapattı (453).
En küçük düzeltme: oturumda düzeltilmeyen carinin iade kaydı hiç yeniden kurulmasın; düzeltilen caride iadeden sonra silinen / düzeltilen / iptal edilen kayıt varsa AYNEN kalsın.

## B2 — ORTA (nadir koşul) — kayıt defteri onarılmış şirkette ikinci Yenile devrin kilit anını kaybediyor (Y1'e aykırı)
Örnek (bozuk.mjs, cari SAG): 01.11 kart 2 × 300, 05.11 fatura 200, 28.12 çek 300, 12.01 çek karşılıksız, 20.02 tahsilat 10 · Yenile · sirketler.json'daki arşiv kaydı kaybolur, program açılışta onarır (recovered) · ikinci Yenile.
İlk Yenile'den sonra Gecikmiş 290 (doğru); ikinciden sonra 0, ilk taksit kalanı 0 → 290. Mutabakat Testi 'tamam' diyor.
Kök: server/routes/devir.mjs:1356 devirAni = entry.createdAt; onarılan kayıtta createdAt yenileme anıdır (server/lib/devir/archives.mjs:215 facts.mark.createdAt). Dosyadaki devir.years[].first doğruydu (2027-01-05), okunmadı ve silindi.
En küçük düzeltme: devirAni önce canlı dosyanın devir.years kaydından (first, yoksa at) okunsun. Önceki kodda koşulmadı.

## B3 — ORTA — BAŞ MİMAR KARARI değerlendirmesi: yalnız ADI / notu değişen kart Yenile'de hiç düzelmiyor, program da söylemiyor (Y2; S-KD3-3 = a ve S-255-8 ile uyuşmuyor)
Örnek (sabit2.mjs TB): 600 TL taksitli satış · 03.01 iade 200 · 05.01 devir · 08.01 iade iptal · 09.01 yeni yılda kartın adı değişir · 13.01 ve 17.01 Yenile.
İkiz: kart 600, Gecikmiş 200, Açık Faturalar'da satır yok. Devirli: kart 400, Gecikmiş 0, Açık Faturalar'da taksitli faturaya 200'lük satır; ikinci Yenile de değiştirmiyor. Ad değişmeyen aynı caride (T0) hepsi ikizle eşit. Rastgele koşuda da çıktı (R107x3).
Kök: renew.mjs grownCards 'ayni' ölçütü ad / not / grubu da sayıyor; sonuç yeniYildaKalan listesine yazılıyor, o listeyi hiçbir ekran ya da rapor okumuyor. Bakiye doğru (600). Önceki kodda kart hiçbir durumda düzelmiyordu, gerileme değil.
En küçük düzeltme: ölçüt yalnız toplam, durum ve taksit satırları olsun; yeni yıldaki ad / not korunsun. Taksitleri gerçekten değişmiş kart yeni yılda kalıyorsa kartın adı Yenile sonucunda yazılsın.

## İddialar
- Y1: ÇÜRÜTÜLDÜ (B1; nadir koşulda B2). Öbür hücrelerde ve 11 rastgele tohumda (264 cari, tohum başına 2 Yenile) Yenile'nin bozduğu başka sayı yok.
- Y2: KISMEN. Tek / çift iade, iki kart, peşinli, tamamı iade, çek ya da tahsilat bağlı kart, oturumda kart adı / taksit vadesi / yeniden dağıtma / fatura iptali: kart ikizle eşit, sahipsiz taksit bağı 0, Vazgeç satır sayılarını değiştirmedi. İstisna B3.
- Y3: 'iki yerde' ve 'taksite tahsilat bağlı' cümleleri doğru; ad değişikliği ya da iade geri alınınca Bitir tamamlandı (y3.mjs), ekranda okundu. Reddedilen iptalin cümlesi ÜRETİLEMEDİ.
- Y4: DOĞRULANDI (öneri, düğme, kabul / ret, tahsilat silme ve düzenleme). Silinen tahsilatın Silinenler'den geri yüklenmesi denenmedi.
- Y5: Açık Faturalar, Kapatılacak Fatura, Vade Takip, Nakit Akışı DOĞRULANDI (bilinen sınıflar dışında fark yok). Mahsup Et adayları ikizle aynı DEĞİL, 2.5.4'te de öyle (aşağıda).
- Y6: nakit ve çekle Ocak tahsilatları (sabit4.mjs Q1–Q8) DOĞRULANDI; istisna taksite sayılmış eski çekin dönmesi (aşağıda, 2.5.4'te aynı).
- Y7: DOĞRULANDI. Dört bozulma biçiminde uyarı yalnız o dört cariyi yazdı, öbürleri değişmedi, Yenile düzeltti; sağlam dosyalarda uyarı çıkmadı.
- Y8: DOĞRULANDI. 2.5.4 ile yazılmış devirli ve devredilmemiş dosyada (26'şar cari; açılışta ve yeni adımlardan sonra) sayı farkı 0; tek fark öbür paketin 'avans' işareti.
- Y9: avans işareti korunuyor (Y8 koşusunda görüldü); iade kartı birleşimi çalışıyor. Gider karşılığı ve alış fiyatı birleşimi yalnız koddan okundu, koşulmadı.
- Y10: devir-goz-255 şunları geçirirdi: iadeden sonra iptal / silme / düzeltmeyi görmeyen yeniden kuruluş (B1); kilit anını yalnız İLK Yenile'de doğru yazan kod (G1 ikinci Yenile'den sonra okunmuyor); B3'ün sessizliği. devir-gecmis-rastgele-255'te Yenile, iade iptali, kayıt silme / düzenleme, tedarikçi, peşinli fatura ve taksite sayılmış çek yok; Vade Takip, Nakit Akışı ve Mahsup Et karşılaştırılmıyor.

## Karar çelişkisi
B1 ve B3, S-KD3-3 = a ("Açık Faturalar devirli = devirsiz"; görev metnindeki hâli: "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR") ile çelişiyor. Çek maddesi aynı kararla ve GECMIS-KARARLAR:2826 "karşılıksız dönünce kapattığı faturalar yeniden açılır" ile karşılaştırılmalı; o satır "taksitli … bağ yok" diyor, taksit için ayrı karar bulunmadı. Başka çelişki bulunmadı (arama kimlik ve anahtar sözcükle yapıldı, belgeler baştan sona okunmadı).

## KULLANICIYA SORULMALI
Örnek: Ayşe Hanım'ın 600 TL'lik taksit kartı Ocak'taki iadeyle 400'e inmiş, iade sonra iptal edilmiş; siz de kartın adını değiştirmişsiniz. Devri Yenile yapınca ne olsun?
A (ÖNERİ): kart yeniden 600 olur, verdiğiniz ad kalır. Yalnız taksitlere dokunduysanız kart olduğu gibi kalır ve program bunu yazar.
B: ad değişmişse de kart 400 kalır, program 'bu kart yenilenmedi' diye yazar.

## SONRAKİ SÜRÜME (v2.5.4'te de aynı, bulgu sayılmadı)
- Geçen yıl belirli bir taksite sayılmış çek yeni yılda karşılıksız çıkınca taksit yeniden açılmıyor (M5: 3 × 200 kart, 200'lük çek; ikiz kart kalanı 600, Gecikmiş 200; devirli kart kalanı 400, 200 çekin döndüğü günün vadesiyle ayrı borç, o gün Gecikmiş 0). Bakiye doğru. Rastgele tohumlarda bilinenler dışında kalan tek sayı farkı sınıfı buydu; müşteri etkisi olduğu için öncelik verilmeli.
- Mahsup Et, devrin 'Devir — Borç Toplamı' / 'Alacak Toplamı' özet satırını aday gösteriyor ve kabul ediyor (M7: 150 kabul edildi; ikizde aday yok). Açık Faturalar'daki sayı değişmedi.

## DOĞRULANMADI
Reddedilen iade iptali (iletiler.mjs 'iade-iptali') yeni yılda çoktan giderilmiş bir engelden doğarsa "yeni yılda düzeltip yeniden deneyin" yolu sonuç vermeyebilir: kopya devir anındadır. Üretilemedi (iade faturasında çek kabul edilmiyor; banka masrafı yolu denenmedi).

## DENENMEYEN
Ana şirket (001) · PDF / Excel çıktıları · Silinenler'den geri yükleme · POS ve banka tahsilatı · gider karşılığı + devir · stoklu iade · Mevcut Borç kartı · ikinci yıl devri · Windows · TZ değişimi · hız ölçümü. Tekrar: her tohum bir kez.
