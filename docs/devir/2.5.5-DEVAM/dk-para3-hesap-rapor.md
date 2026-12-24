YÜKSEK bulgu YOK, ORTA bulgu VAR (2)

# dk-para3-hesap — dar kontrol: taksit kartının hesabı, 24.12.2026
Ağaç 84b0e6e35; önceki kod t255-birlesim-6; yayın v2.5.4. Betikler ve ham çıktı: /root/destek-ortam/dk-para3-hesap/{betik,cikti}. Bütün koşular gerçek program, `HUKUK_LICENSE_URL=http://127.0.0.1:9`.

## O-1 (ORTA, K1) Müşteriye verilen Taksit Ekstresi ve makbuzda Alacak Yaz / alışla kapanan tutar yazmıyor
- Şart (1): kartta Alacak Yaz ya da alışla kapanmış tutar.
- Örnek (belge.mjs): "Yeni Borç" kartı 900 · Alacak Yaz 100 · aynı kişiden alış 50 · karttan 200.
- Yeni: ekstre "Toplam tutar 900,00 · Tahsil edilen 200,00 · Kalan 550,00", alt toplam satırı aynı; makbuz "Toplam borç 900,00 · Tahsil edilen 200,00 · Kalan borç 550,00". 150 TL'nin nedeni hiçbir yerde yok. Eski: Kalan 700,00 (900 − 200).
- Yer: server/lib/plan-report.mjs:97 (ekstre) ve :221 (makbuz) yalnız `totals.returned` satırını yazar.
- Düzeltme: iki yere, iade satırının yanına `nettedNote` ve `nettedBuy` için aynı biçimde satır.
- Taksit Kartları raporunda (report-center.mjs:2783-2786) Kalan doğru; Toplam − Ödenen ≠ Kalan. İade için de böyleydi: SONRAKİ SÜRÜME.

## O-2 (ORTA; uç durum süzgecine göre BİLİNEN SINIR önerilebilir) Bir Alacak Yaz iki kartta birden sayılıyor
- Şart (4): (1) taksitli fatura; (2) başka faturaya açılmış Mevcut Borç kartı; (3) kartın günü ya da öncesi tarihli, karttan sonra yazılmış Alacak Yaz / alış; (4) taksitli faturadan iade.
- Örnek (s9.json N1): 02.09 taksitli fatura 600 · 06.09 fatura 500 (vade 05.12) · 13.09 Mevcut Borç kartı 500 · 13.09 Alacak Yaz 100 · 15.09 taksitli faturadan iade 100.
- Yeni: iki kartta da "Alacak Yaz ile Kapanan 100" (toplam 200, yazılan 100); Kalan 400 + 400 = 800, bakiye 900. Doğrusu 400 + 500. Yeni kart sınırı 100,00 TL çıkıyor, 100'lük kart açılıyor (s5.json V11); borcun tamamı zaten kartlarda. Eski: Kalan 500 + 500, yeni kart RET.
- Borç, Gecikmiş, taksit satırları eskiyle aynı. "Bir kalem kartlara toplam tutarından fazla sayılmaz" kararına aykırı.
- Yer: server/lib/obligation-queue.mjs:2040-2050 (`trimLeft`): kalemin öbür kartın taksitini kapatmış payı düşülmeden tam tutardan başlıyor.
- Denenen düzeltme (özel kopyada): başlangıç = tutar − kalemin bütün kart taksitlerindeki kapanışı. Örnek 400 + 500 / RET oldu; L28, L29, L31 değişmedi. Yan etkisi: 180 rastgele caride 1 tane ayrıldı (y51, 4. cari); orada kartın Kalan'ı 0 yerine 100 oluyor (taksit kalanı 0). Alınacaksa kendi testiyle.

## DÜŞÜK
- D-1 (K3) "Yeni Borç" kartı + Mevcut Borç kartı olan caride, kart seçilmeden para alındıktan sonra silinen Mevcut Borç kartı hemen geri yüklenmiyor. Şart 4: iki tür kart, bağsız tahsilat, silme, geri yükleme. Örnek (s8.json R2): kart 600, fatura 900, Mevcut Borç 900, bağsız 250, sil, geri yükle → yeni 409 "borç bu arada azaldı (… 650,00 TL, kartın kalanı 900,00 TL)", eski 200. Tek kartta (R1) ve iki Mevcut Borç kartında (R4) 2.5.4 de reddediyor. Çıkış: 650'lik yeni kart. Yer plans.mjs:1163-1166. BİLİNEN SINIR önerisi.
- D-2 (K5) Devirli dosyada, geçen yılın taksitli faturası Ocak'ta iade, taksite sayılmış çek karşılıksız, sonra kalan tahsil: kart "Kalan 0 · fazla 100,00" yazar, ikizde fazla yok (tek.mjs C1, C5). Kalan, sınır, bakiye aynı. Yer plans.mjs:598 (`withHeld` dönen çeki düşmüyor). Eski kodda denenmedi. BİLİNEN SINIR önerisi.
- D-3 (S118 = B) Mobil Tahsilat formu Kalan'ı 0 olan kartı listelemez (client/mobil/yazma.js:64); Alacak Yaz / alışla tamamen kapanan kart da artık listeden düşer, masaüstü kabul eder. Koddan okundu, mobil ekran açılmadı. Aynı sınıf 2.5.0 iş listesi 241'de yazılı.

## Hükümler
- K1 ÇÜRÜTÜLDÜ, dar: O-1, O-2. Ayrıca farktan önce de olan üç sınıf (aşağıda S-1, S-2, S-3). Bunların dışında eşitlik, taksit satırları, dört yer ve yeni kart sınırı tuttu.
- K2 AYAKTA: eski ↔ c4a177cd7 351 rastgele cari, eski ↔ birleşik ağaç 140 cari daha; her adımda bakiye, Gecikmiş, taksit satırları, tahsilat sınırı ve önerisi aynı; sonda mizan aynı. Tek ayrılan cari D-1. İki Mevcut Borç kartı + iadeli carilerde (K4'ün bilerek değiştirdiği yer) yalnız bakiye karşılaştırıldı.
- K3: sınır her koşuda bakiye − kartların Kalan'ı. İki yönde istisna: O-2 (fazla açar), D-1 (geri yüklemeyi reddeder).
- K4 AYAKTA: iki Mevcut Borç kartında iadeden fazla kesinti çıkmadı; tek kartta eskiyle aynı (fazla kesinti yalnız bilinen sınıfta).
- K5: 2.5.5 devrinde 300 rastgele cari; tahsilatın bağlanamadığı cariler dışında yalnız D-2 ailesi (kartın kendi kalanı, 3 cari) ve bir caride kapanış adı (i103 H31) ayrıldı. 2.5.4 ile devredilmiş 90 caride Devri Yenile sonrası bakiye, Kalan ve taksitler ikizle aynı (tahsilatın bağlanamadığı cariler dışında); kapanış adı 4 caride ayrılıyor (S-4 ve DOĞRULANMADI 2).
- K6 AYAKTA: iki devir seçeneğinde satış, alış ve Borç Yaz ile; özet satırı aday değil, istekle 409, açık kalem 200.
- T1: L20 rastgele testi göstergelerin toplamını yazılan Alacak Yaz / alışla karşılaştırmıyor, O-2 ile yeşil kalır. Ekstre ve makbuz hiçbir yeni testte yok. Mutabakat motoru yeni kart sınırını ve iki kartlı kesinti ölçüsünü programın kendi Kalan'ından okuyor (motor.mjs:211, 782): Kalan'ı yanlış ama tutarlı kod oradan geçer.
- Hız: 100 kartlı caride kart, liste, sınır, yazım eskiyle aynı düzeyde (en çok ~0,38 sn); bulgu yok.

## Karar çelişkisi
Farkla çelişen eski karar bulunmadı. 2.5.0 iş listesi 228 ve 792 (S143 = C, BİLİNEN SINIR) Kalan'ın bakiyeden büyük görünmesini 2.5.1'e bırakmıştı; yeni karar onu kapatıyor. O-2, bu paketin kendi kararına aykırı.

## KULLANICIYA SORULMALI
Yok.

## SONRAKİ SÜRÜME (2.5.4'te de aynı)
- S-1 Bir fatura iki Mevcut Borç kartına bölünmüş, iade ilk kartı aşıyor (fatura 500, kartlar 250 + 250, iade 300): ikinci kart Kalan 200, taksitlerinin kalanı 0, vadesi gelmeden Gecikmiş 200. Üç şart ve Gecikmiş yanlış: öncelikli bakılmalı.
- S-2 Taksitli faturadan iade, başka faturanın Mevcut Borç kartının son taksitini de keser (s5.json V7: Kalan 500, taksitler 400).
- S-3 Stoktan iade görmüş faturaya Mevcut Borç kartı açılıp aynı faturaya bağlı tahsilat girilince Kalan düşmüyor (s6.json W1: bakiye 200, Kalan 300, Tahsil Edilen 0).
- S-4 2.5.4 ile devredilmiş dosyada Devri Yenile'den önce yazılan Ocak iadesi Mevcut Borç kartında "Tahsil Edilen 200" görünür (doğrusu İade ile Kapanan 200), Devri Yenile düzeltmez (tek3.mjs M1-M4). Kalan ve bakiye doğru.
- S-5 "Sadece Bakiyeyi Aktar" ile devredilen dosyada geçen yılın Alacak Yaz / alış payı 2.5.5'te de "Tahsil Edilen"de kalır (geçmiş bu seçenekte yazılmıyor, devir-worker.mjs:158). Bilinen sınır cümlesi yalnız 2.5.4 dosyasını ve Devri Yenile'yi anıyor; bu seçenek eklenmeli.
- S-6 Ocak'ta "Kapatılacak Fatura" listesi devirli dosyada, borcu karta girmiş ya da kapanmış geçen yıl faturasını göstermiyor, ikiz gösteriyor.

## DOĞRULANMADI
1. i103 H31'in kök nedeni (kart 500: ikiz Tahsil 450 + İade 50, devirli Tahsil 500; Kalan ve bakiye aynı).
2. 2.5.4 ile devredilmiş dosyada, Devri Yenile'den sonra da "Tahsil Edilen" ile Alacak Yaz / alış payı üç caride ikizden ayrı (e201 H3, H34; e202 H21; ör. H21: ikiz Tahsil 550 + Alacak Yaz 50, yenilenen 350 + 250). Kalan ve bakiye aynı. En küçük örnek bulunamadı: benzer sabit hücreler (M5-M7) Devri Yenile'den sonra ikizle aynı çıktı.

## DENENMEYEN
Ekran; mobil özet; Excel; Taksit Vadeleri / Geciken Taksitler raporları; L16'nın para alınan yarısı, L18, L24, L25, L30 (paketin testlerine bırakıldı); 2.5.4 dosyasında eski mahsup kayıtlarının Devri Yenile'si; kısmi şüphelili ikiz; ikinci yıl devri; TZ=UTC / İstanbul ayrımı; c4a177cd7 ↔ 84b0e6e35 dışındaki paketlerin etkisi.
