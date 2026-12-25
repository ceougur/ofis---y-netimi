# Dar kontrol — mutabakat modeli, çok kartlı iptal (24701bb56; önceki 8a7711c32)
HÜKÜM: YÜKSEK YOK; ORTA 3 (ikisi bu farkla geldi: yalancı kırmızı ve kaçan sıra hatası; üçüncüsü iade yolunda, bu farktan önce de vardı). Programda hata bulunmadı; hepsi test modelinde.

## ORTA-1 — Yalancı kırmızı: cashOf üst sınır DEĞİL (soru 3'ün yanıtı: hayır) · test/mutabakat/motor.mjs:840
Açık Mevcut Borç kartında yalnız min(tutar, tahsilat), iptalle kapanan kartta max(0, tahsilat − tutar) = 0 sayılıyor. Oysa ikisinin parası da avans olarak öbür kartları kapatır.
a) Kart fazlası (dizi1 "fazla-2"): A kartı 1.000, A'ya tahsilat 2.000 (fazlası avans), B kartı 1.500, fatura 700, Alacak Yaz 300; fatura iptal.
   Elle: bakiye 200; A tahsil edilmiş, B'nin 1.000'i avansla kapalı → açık 500, fazlalık 300 → B 1.200. Program 1.200; YENİ model 900 → KIRMIZI (para 1.000 sayıldı, gereken en az 2.000). Eski kural yeşil.
b) İptalle kapanan karta doğrudan tahsilat (dizi1 "s206-dogrudan"): A 1.000, A2 1.000, fatura 500, onu içine alan B 500, B'ye tahsilat 300, Alacak Yaz 800; iptal.
   Elle: B 300'e iner ve kapanır, 300 avans A'ya sayılır; bakiye 900; açık 700 + 1.000, fazlalık 800 → A2 200, A 1.000. Program aynı; YENİ model A 900, A2 0 → KIRMIZI (para 0). Eski kural yeşil.
c) B tam ya da fazla ödenmişse (s206-tam, s206-fazla), "para iadeli fazla"da da kırmızı. Aynı 500 hem B'nin tutarında kalır hem öbür karta sayılır: sınır bunu iki kez saymalı.
Yeşil kalanlar (dizi3): çekle ya da peşin ödenip iade edilen fatura, tahsilat + para iadesi, Kartı Kapat'la kapanmış tahsilatlı kart, kendi kartı fazla ödenmiş ya da iptal edilen taksitli fatura.
Sıklık: 412 rastgele iptalde 6 kırmızı (4 örneği yazdırıldı, dördünde de eski kural yeşil; eski kuralın toplam kırmızısı 2). Uzun koşuda carinin parası çok olduğundan çoğu kez örtülür; koşunun başında ya da kart ağırlıklı caride çıkar.
Öneri: her kart için `max(0, tahsilat)`, açık Mevcut Borç kartında ayrıca `min(tutar, tahsilat)`. Ölçüldü: elle dizilerin hepsi yeşil, 125 rastgele iptalde 0 yalancı kırmızı (tohum 131, 132).

## ORTA-2 — Yalancı yeşil: "en yeni karttan başlanır" paralı caride denetlenmiyor (önceki kuraldan kötü) · motor.mjs:245
Şart (3) yeni kartların tutarını carinin BÜTÜN parasıyla (cash) sınırlıyor; o para eski bir satışı kapatmış olsa da. Para ≥ yeni kartların tutarı ise sıra hatası hep geçer.
Örnek (dizi2 "para 1.000"): açık satış 1.000 ve tahsilatı 1.000; A kartı 1.000 (eski), B kartı 1.000 (yeni), fatura 500, Alacak Yaz 700; iptal → bakiye 1.300. Elle (karar 4): A 1.000, B 300.
Bozuk program (DK_BOZ=i, en ESKİ karttan keser): A 300, B 1.000 → YENİ kural YEŞİL, eski kural KIRMIZI. Para 999 olunca yeni kural da kırmızı. Kartlarda hiç tahsilat görünmediği hâlde geçiyor.
Rastgele (tohum 121, 122, 131, 132): sıra bozuğunun etkili olduğu 24 iptalde eski kural 24, yeni kural 21 yakaladı. Yeni kural yarım kesmeyi (e2) ve 1 kuruş eksik kesmeyi (h) eskisinden ÇOK yakalıyor; kayıp sınıf sıra.
e2'de de yalnız eski kuralın yakaladığı 3 dizi var (bilinen "yarım kesme" gevşekliği, ayrı bulgu sayılmadı).
Öneri: yeni kartlarda (tutar − gösterilen Tahsil Edilen) toplamı ≤ kesilen + gone. Tohum 3 işlem 2908'i sağlar (3.115,55 = 3.115,55); 125 iptalde yalancı kırmızı 0; "para 1.000" kırmızı olur.
Yetmediği yer: "üç kart" dizisi hâlâ yeşil; öneri sıra bozuğunun 12'de 10'unu yakaladı. İptalden ÖNCE okunan Tahsil Edilen + fatura tutarı daha sıkı sınır olabilir (ölçülmedi).

## ORTA-3 — Yalancı kırmızı, İADE yolu (bu farkın DIŞINDA; 8a7711c32'de de aynı) · motor.mjs:1509, 1519
Model iadeden ÖNCE okunan Tahsil Edilen'i ölçü alıyor; iade bir borcu kapatınca oradaki para başka karta kayıyor, program kaymış hâli kullanıyor.
Örnek (iade161): A kartı 400, B kartı 200, cariye ödeme 600, A'ya tahsilat 1.000, stok iadesi 700. Elle: bakiye −500, ama para B'nin 200'ünü de kapatmış → açık yok, kesinti yok, B 200. Program 200 (200 tahsil edilmiş); model 0 → KIRMIZI.
Sıklık: 151 rastgele iadede 5. Motorun KENDİ işlemleriyle (yalnız ağırlıklar yoğunlaştırılmış, 2 müşteri) 8 tohumun 3'ünde düştü: 152 işlem 156, 154 işlem 115, 156 işlem 178; 152 ve 154'te eski kuralla da aynı kırmızı.
154'te elle: iade sonrası açık 9.529,77, bakiye 9.459,96 → kesinti 69,81; program 2.111,07 (69,81 kesmiş), model 2.180,88. Uzun Doğrulama başka bir tohumda bu nedenle düşebilir.

## BAŞ MİMAR YORUMU
"Ölçü küçülmeden önceki hâldir, dışarıdan okunamaz; zorunlu şartlar denetlenir" karar metnine uyuyor. Alt sınır (gösterilen Tahsil Edilen) sınanan hiçbir doğru dizide delinmedi. Sorun üst sınırda (ORTA-1) ve sıra şartında (ORTA-2).

## SINANAN
Gerçek program, HUKUK_LICENSE_URL=http://127.0.0.1:9. Karta tahsilat, fazlası, para iadesi, çek, peşin, taksitli fatura, iade faturası içeren kendi dizilerim: 412 iptal (359 çok kartlı, 95'inde kesinti), tohum 111, 112, 121, 122, 131, 132.
fuz3 (tohum 100, 101): 201 iptal + 102 iade, kırmızı 0 (karta tahsilat, çek, para iadesi üretmediği için bulguları göremiyor). Elle 34 dizi. Yoğun motor: temiz programda 12 tohum (115–600 işlem); iptal kaynaklı kırmızı 0.
Bozuk programlar ikiz caride (aynı dizi, yalnız iptal bozuk): a, b, d, e2, h, i, j (1 kuruş fazla), k (1,5 kat). d (hiç kesmeme) tohum 121 ve 122'de 20 / 20 yakalandı.
Yeniden üretme: ayrı ağaçta `python3 -I boz.py`, `boz2.py`; eski motor `git show 8a7711c32:test/mutabakat/motor.mjs > test/mutabakat/dkm3-eski-motor.mjs`; betikler `test/dkm3-<ad>.mjs` diye kopyalanır.
`node test/dkm3-elle.mjs 1 1 dizi1.json` (ORTA-1) · `node test/dkm3-elle.mjs 1 1 dizi2.json i` (ORTA-2) · `node test/dkm3-ikiz-iade.mjs 161 90 yok` (ORTA-3) · `python3 -I motoryap.py`, sonra `node test/dkm3-yogun.mjs yeni 154 250`.

## DENENMEYEN
Tam npm test, 5.000 / 10.000 işlemlik koşu, e2e, Windows. Sıra bozuğunun gerçek motor koşusunda kaçması (yoğun koşularda sırayı ayırt eden iptal çıkmadı; kanıt aynı model kodunun gerçek programa karşı tek iptalidir).
Sıra bozuğunu başka kalıcı testlerin yakalayıp yakalamadığı. Bozuk c, f, g (iade / şüpheli yolu). Doğrulama aralığı 1'den büyükken art arda iki iptal. Döviz, iki şirket, dönem kilidi.
