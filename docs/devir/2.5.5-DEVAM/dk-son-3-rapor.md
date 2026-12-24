ORTA bulgu VAR (TASLAK; koşular sürüyor)

Kapsam: t255-birlesim-4..t255-birlesim-5 (aeeaff31f). Betikler: dk-son-3-betik/.

B1 (F2) İptal Et'e çift tıklanınca iki pencere üst üste açılıyor; ilki belgeyi iptal ediyor, ikincisi "İptal Edilsin mi?" diye ekranda kalıyor. hof-invoices.js:2908-2913 (f2.mjs adım 6).
B2 (K1) 'Kartı açıp ... eksikse taksit ekleyin' yolu sonuç vermiyor: eklenen 200 TL'lik taksitin Kalan'ı 0, kartın toplamı 400'de kalıyor (600 olmuyor). iletiler.mjs 'kart-yeni-yilda-kaldi' (k1b.mjs D).
B3 (F2) Pencere açıkken gün dönerse yazan gün 05.03, yazılan 06.03 (f2.mjs adım 1).
B4 (F2) Belge bu arada silinmişse İptal Et hiçbir şey söylemiyor (yakalanmamış hata; f2.mjs adım 4) — canlı yenileme açıkken yinelenecek.
B5 (Ş2) Şüpheli müşterinin normal borcu varken 31.12 kilidi şüpheli tutarı geri çıkarıyor (fuzz1 t503: 790 → 910; 2.5.4 de 910, kilitsiz ikizi 790) — en küçük örnek s2.mjs.

SÜREN KOŞU: s2, a2, fuzz2, f1 (düzeltilmiş kâhin), f2b.
