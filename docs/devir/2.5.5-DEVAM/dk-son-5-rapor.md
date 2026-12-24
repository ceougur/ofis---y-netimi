TASLAK — hüküm sonda yazılacak.

# Dar kontrol son-5 (kod 6adb18b26; A 151fa3e44..46e427aef · B f1c49b805..05b38aaab)

## K1 / K2 — devir hücreleri (betik: devir.mjs, yeni kod, çıkış 0)
"Hesaplanmaz" kuralı payın elle bilindiği şu dosyalarda da susuyor (elle → program, TL; hepsinde aynı müşteride iki şüpheli kayıt, biri devirden önce yazılmış):
- C3 A 6.000 (%20) ve B 5.500 (%10) ayrı kayıtlar; 2026'da ilki tamamen kutulu yazıldı, 2027'de ikincisi: 500 → 0
- C1 iki %20 fatura + yıl içinde ödenmiş %10 fatura: 1.000 → 0
- C5 iki %20 fatura + ödenmiş 500'lük Borç Yaz: 1.000 → 0
- C17 iki %20 fatura + 150,02 + KDV'lik küçük %20 fatura (oran kuruş yuvarlamasıyla 1666 ↔ 1667): 1.000 → 0
- C2 tek alacak, bir kez şüpheliden çıkarılıp yeniden alınmış: 500 → 0
- Z1 iki %20 fatura, ilk yazım 2027'de, kalan 2028'de (iki devir): 1.000 → 0
- Z3 2026'nın iki kaydı kapanmış; 2027'nin yeni faturası 2028'de: 1.000 → 0
Yanlış pay: R1 iki kayıt, ikincisi devirden önce yazılmış, ilki yeni yılda çıkarılıp yeniden alınmış: 1.000 → 583,33.
Doğru çıkanlar: hücre 1, 2, 3; taksitli; sonradan doğan erken vadeli; araya tahsilat; iade; Ocak'ta devirden önce yazılmış; tek kayıt üç yıl.
SÜREN KOŞU: önceki kod (151fa3e44), 2.5.4 dosyası, Devri Yenile; B betikleri; form betiği.

## B — ORTA adayı (uyari.mjs, yeni kod): hücre 7 tutmuyor
Bozuk satır kaydın tutarını da aşıyorsa (alınan 500, satır 600) ya da tahsilattan sonraki günlüyse ipucu müşterinin adını YAZMIYOR, "(S270)" iç kodunu yazıyor ve "cari kartındaki Şüpheli Alacak kaydını açıp düzeltin" diyor (kaydın düzeltme yolu değil; satırı silmek 200 ve yeşil). Neden: lib/integrity.mjs doubtfulRecordsHint `!problems.every(item => item.figure)`; ":outside" sorununda figure yok (lib/bank/doubtful.mjs doubtfulProblems).

## K4 — ORTA adayı (form.mjs, yeni kod, çıkış 0)
F2: kutu işaretlenir, Tarih tuş arası 900 ms ile 20.10.2026 yazılır → 05.01, 05.10, 02.10, 20.10 soruldu; ara günler kayıttan önce → pay 0 → işaret kalktı; Kaydet: 8.000 yazıldı, vat_minor 0 (elle 1.000,00). Onayda KDV cümlesi yok. Neden: HOF.dateEntry bekleme 700 ms (hof-core.js:334) + refresh() typing=false (hof-accounts.js:1882).
Doğru: 180 ms + doğrudan Enter; 1,5 sn yavaş ağda kutu → tutar → tarih → hemen Kaydet (500,00 / 500,00); tutar → tarih → kutu; tutar yavaş + Enter; tarihten hemen tutara; ok tuşları. Takvimden geçersiz gün seçilince kutu nedenini yazarak kapanır, geçerli güne dönünce işaretsiz açılır (önceden de böyle).

## K3 (geri.mjs, yeni kod, çıkış 0)
Hücre 4: 409, yazılan yol çalışıyor (916,67 + 537,88). Hücre 5: 500 / 500. Kutusuz silinen, kutulu silinip kutusuz yazılan, sade, kuruşlu üç satır, cari hareketi: 200. Aynı oranlı iki fatura: 409, yolu çalışıyor (toplam 1.833,33).
G8 (DÜŞÜK): karışık oranlı fatura (%20 + %1) → 5.000 kutulu → silinir → %20'lik kalem iade → geri yükle: 409; cümle "silindikten sonra yazılan Değersiz Alacak satırında alındı" yanlış (öyle satır yok). Yeniden yazmak çalışıyor (49,50). Dört şart.
## K5 kilit yolu
Üç dosyada (tek ay, iki ay ileride, önceki kilit Kasım sonu) yazılan adımlar zorlamasız uygulandı: Mutabakat ok=true.

## Önceki kod (151fa3e44, aynı betik, çıkış 0): GERİLEME
C1, C2, C3, C5, C17, Z1, Z3'te önceki kod DOĞRU payı veriyordu (1.000 / 500 / 500 / 1.000 / 1.000 / 1.000 / 1.000); yeni kod hepsinde 0. T1 (hücre 1) önceki 583,33, yeni nedenli 0. R1 iki kodda da 583,33.
## B — gerçek eski sürüm (eski250.mjs): v2.5.0, v2.4.9, v2.3.0 × 5 sıra: kalanı aşan satır hiçbirinde oluşmadı (400 / 409 ya da yeşil); hücre 7 yalnız dışarıdan yazımla üretildi.
