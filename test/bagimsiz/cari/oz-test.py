#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cari kâhininin programsız öz denetimi (2.5.0 Ç5 bakımı; KARARLAR.md §13). Program AÇILMAZ.

  python3 -I test/bagimsiz/cari/oz-test.py

1. Elle tablolar: senaryolar/*.json içindeki `elleBeklenen` (elle hesaplanmış beklenenler, kuruş) ↔ 2.5.0 kâhininin çıktısı; `elleCatal`: ÇATAL denetimlerin dalları.
   Bakım 2 (§14): hiçbir denetim SK-4 ÇATAL'ı taşımaz (S68 = A — ikinci dal yok). Bakım 3 (§15): hiçbir denetim SK-5 ÇATAL'ı taşımaz (S69 = A).
2. Mutantlar 200–223 (kâhinin dişi): her biri en az bir elle senaryoda 2.5.0 çıktısını DEĞERLE değiştirmeli (çökme de yakalandı sayılır — kos.mjs düzeni).
   Bakım 3 mutantları 219–223 (S69 B + sınır kaymaları) daha sıkı: çökmeden, bir `elleBeklenen` değerini değiştirerek yakalanmalı (elle tablo kırmızı).
3. Çapraz denetim: tek yükümlülük kuyruğu (C13.4 (2)(3)(4)) "saf" bir zaman çizelgesi simülasyonuyla — yalnız fatura / elle Borç / borçlu Açılış / tahsilat (bağlı ya da bağsız)
   olan carilerde (kart, iade, evrak, kapatıcı, ödeme, şüpheli YOK) — model.py'nin açık / Kalan değerleri bire bir aynı olmalı. Senaryolar: elle /3 dosyaları + uretici.py
   rastgele s1 ve ux18 (tohum 1–3 × 60).
4. 2.4.9 eşitliği: kartsız, vadesiz (vade alanı boş) carilerde 2.5.0 ve 2.4.9 açık / Kalan değerleri aynı olmalı (ANINDA = HAVUZ, tarih sıralı alanda; C13.4 (4)).
5. Bakım 4 (§16; S91 / S92 / S93): `elleBelirsiz` — kâhinin SUSTUĞU (net görünümü tanımsız) carinin `belirsiz` kaydı; mutantlar 224–233 DEĞERLE; iki yönlü tek kuyruğun (C16.2 / C16.3)
   "saf" (model.py'den ayrı yazılmış: tek aşama, gün içinde önce kalemler sonra ödemeler, karşı satırlar vade → belge → yazım) simülasyonuyla çapraz denetimi — yalnız fatura / elle
   kayıt / Açılış / tahsilat / ödeme olan carilerde, modelin okuma birliği bulduğu yerde net kalanlar ve verilen avans satırları bire bir aynı olmalı; karşı yönlü kalemi OLMAYAN caride
   iki yönlü kuyruk = kendi tarafının kuyruğu (§13–§15 değişmedi); gecikmiş için EK-1 §1 (i) 0 ≤ gecikmiş ≤ max(0, bakiye) ve net kuyrukta (ii) Σ açık borç − Σ açık alacak = bakiye.
6. Bakım 5 (§17; S95 / S96 / S97 / S98): saf simülasyon kararların birlikte okunuşuyla (Y5-1: gün içinde önce kalemler, bağsız ödeme önce kendi tarafını kapatır — önceki günlerin
   netleşmesi geri alınır, ödemenin günündeki kesin; verilen avans tek vade sırasında kalemdir); karşı yönlü kalemi olmayan caride iki yönlü kuyruk kendi tarafının kuyruğundan
   yalnız S98 yüzünden ayrışabilir (sayılır); mutantlar 234–240 DEĞERLE; `elleYok` / `elleBelirsiz` Y5-7 susmaları.
7. Bakım 6 (§18; S99 / S101 / S102–S105 + SK-13): saf simülasyon S102 A ile (önceki günlerin netleşmesi en yeniden geri alınır, açılan karşı kalem o gün yeniden uygulanır) ve taksitli
   faturanın taksitleriyle; faturanın belge durumu saf simülasyonun netleşmesiz koşusuyla (S99 A — SK-13); hiçbir senaryoda SK-9 … SK-13 susması kalmaz; mutantlar 241–250 DEĞERLE;
   `elleYok` / `elleBelirsiz` SK-14 … SK-17 susmaları.
8. Bakım 7 (§19; G1 / G2): bütün elle senaryolarda seriden numara alan belgeler (satış faturası — taslak dahil — ve iade) senaryo içinde tarih sırasıyla (Y7-1); elle Mevcut Borç kartının
   reddi (Y7-3) yalnız 2.5.0'da — 2.4.9'da aynı adım kabul; mutantlar 251–255 DEĞERLE; `elleYok` / `elleBelirsiz` SK-18 susması.
9. Bakım 8 (§20; S110): kart açılırken açık borç kart tutarından fazlaysa kart kendi borcunu taşır — d34 elle tablosu; mutantlar 256–260 DEĞERLE; `elleYok` / `elleBelirsiz` SK-19 susması.
10. Bakım 9 (§21; S120): elle kart tek bir elle borca denk gelmiyorsa yalnız elle borçları eskiden yeniye içine alır — d35 elle tablosu (d34 E11–E13 ve d8 A artık değerle); mutantlar 261–264
   DEĞERLE; `elleYok` / `elleBelirsiz` SK-20 … SK-23 susmaları.
11. Bakım 10 (§22; S122 A, S123 / S124 / S125 = C): birden çok elle borcu içine alan karta gelen ödeme elle borçların Kalan'ını içine alma sırasıyla, eskiden yeniye düşürür — d36 elle tablosu
   (d35 H10 / H11 artık değerle); mutantlar 265–269 DEĞERLE; `elleYok` / `elleBelirsiz` Y10-4 (S125 = C) ve SK-20 / SK-22 / SK-23 (BİLİNEN SINIR) susmaları.
12. Bakım 11 (§23; S126 A): bakiye kadar açılan, içine fatura da giren Taksitler kartına gelen ödeme kalemleri fatura dahil içine alma sırasıyla, eskiden yeniye düşürür — d37 elle tablosu
   (d36 J13 artık değerle); mutantlar 270–274 DEĞERLE; `elleYok` / `elleBelirsiz` Y11-8 (S125 = C) ve SK-25 susmaları.
13. Bakım 12 (§24; S128 A): bakiye kadar açılan Taksitler kartının içinde stok veresiye satışı / karşılıksız kalemi de varsa ödeme kalemleri türüne bakılmadan içine alma sırasıyla, eskiden yeniye
   düşürür — d38 elle tablosu (d37 L14 artık değerle); mutantlar 275–279 DEĞERLE; `elleYok` / `elleBelirsiz` Y12-8 (S125 = C) ve SK-18 + SK-26 (başka kartın / taksitli faturanın taksiti) susmaları.
14. Bakım 14 (§25; TOPLU — S130 A, S129 A onay, S131 / S133 / S134 / S135 = C): Şüpheli Alacağa alınmış, Değersiz yazılmamış, tahsil edilmemiş tutar 'Tahsil Edilecek' kalemlerinden tek
   yükümlülük kuyruğunun sırasıyla en eskiden düşer (bakiye / Kalan / fatura açığı değişmez; görünüm toplamı = bakiye − R) — d39 elle tablosu (S129'un iki örneği dahil); SUS alanları ve BİLİNEN
   SINIRLAR d40 (SK-27 / SK-28, S133, S134, S135); d38 M14 / M15 SK-26 susması S131 = C; mutantlar 280–285 DEĞERLE.
15. Bakım 15 (§26; TOPLU — S136 / S139 / S140 / S145 / S151, S148 onay, S137 / S138 / S141 / S143 / S144 / S149 = C): şüpheliye alınan tutar taksitlerden ve verilen avanstan da düşer, şüpheli
   kayıtlı caride gecikmiş görünen kalemlerden (d39 / d40 güncellendi; d41), satış kartı iadeyle kendi satışını taşır ve 'Tahsil Edilen' iadeyi saymaz (d42), şüpheli tarihinden önceye tahsilat
   o tarihte borcu aşırıyorsa RET (d39 N11, d41); BİLİNEN SINIRLAR DEĞER'den SUS'a (d43; d12 F2, d30 KQ1 / KQ3, d34 KE10); mutantlar 286–298 DEĞERLE.
16. Bakım 16 (§27; S155 A, S158 A, S156 / S157 = C, S154 bilgi): Şüpheli Alacak kuralının ölçüsü TOPLAM borç — türü fark etmez, adımdan sonra borç açık şüpheli tutarın altına düşüyorsa RET
   (d44 X1 … X14: kararın iki örneği AYNEN + çek / Alacak Yaz / borç silme / stok iadesi / geri yükleme / tarih değişikliği / bağlı tahsilat; d41 S7 / S8 / S9 artık değerle); SK-35 SUS
   (d44 X12 / X13); 'iade tahsilat değildir' her kartta (d42 T7 — kararın örneği; d44 Y2 / Y4 / Y5); mutantlar 299–302 (293–296 yeni anlamıyla) DEĞERLE.
17. Bakım 17 (§28; S159 A, kart tahsilatı 'Fazlasını Avans Yaz' seçeneği — S118 B sınırı, S154 B; S162 = B / S163 = C susması): açık şüpheli kalmadıysa S155 bağlamaz (d44 X12 artık değerle — kabul,
   bakiye −100; d45 Z2 … Z5); kartın KENDİ kalanını aşan Taksit Tahsilatı seçenekle kabul, seçeneksiz RET, sınır bölgesinde seçeneksiz SUS SK-36 (d45 A1 … A6B; d43 U1 / U2 ve d30 Q1 / Q3 / Q5 seçenekli);
   S162 / S163 BİLİNEN SINIR susmaları (d45 B1 / C1 / C3, d42 T7, d44 Y4; satış kartı SK-37 d42 T6); mutantlar 303–307 DEĞERLE.
18. Bakım 18 (§29; S165 A, S118 B OKUMASI, S166 = B): kart tahsilatının sınırı TEK sayı K — avansla ödenmiş kısım ve para dışı pay küçültmez (SK-36 kalktı; d45 A6 artık değerle — KABUL, bakiye 400;
   d46 A7 / A8 S165'in örneği, Q7 / Q8 / Q9 SK-36 (a) sınıfı, R1 / R2 / R3 S118'in kendi örneği); S154 B para dışı paylı kartta (d46 A8); S166 = B satış kartı kolu BİLİNEN SINIR (d42 T6 metni);
   mutantlar 308 / 309 DEĞERLE.
19. Bakım 19 (§30; S162 = B'nin ölçütü iadenin YAZILDIĞI an — BAŞ MİMAR KARARI; S170 = B; S157 = C kart toplamı; madde 4 türetilmiş toplamlar): d45 B2 karşılaştırma örneği doğru sırayla (değerle),
   B3 iade önce / borç sonra SUS, B4 borcun yazımı önce / tarihi sonra (değerle), B5 başka borcun vadesi ilk taksitten önce (değerle), B6 borç iadeden sonra silindi (değerle); d42 T1 / T2 / T3
   (S170), T4 / T5 / T8 (S157), d30 Q7 (S170) kart toplamı SUS; pencere toplamları S162 / S166 / S149 carilerinde SUS (d42 T6 / T7, d43 U4 / U6, d44 Y4, d45 B1 / B3); mutantlar 310 / 311 / 312 DEĞERLE.
20. Bakım 20 (§31; S168 = B, S181 = B): faturaya bağlı tahsilat / evrak faturanın kuyrukta şüpheli sayılan payı kadar şüpheliden düşer, 120'ye düşen kısım şüpheli dışı borcu aşarsa RET — d47 elle
   tablosu (Z1 / Z3 / Z7 / Z8 değerle KABUL, Z2 / Z6 RET; Z4 SK-38 (d), Z5 SK-38 (c) SUS), d44 X9 artık KABUL; mutantlar 313 / 314 / 315 DEĞERLE, 316 (SUS kuralı) elle tablonun `elleYok` /
   `elleBelirsiz` satırıyla.
21. Bakım 21 (§32; C1 KG-3 = A, C2 geçiş günü, C4 S15, C5 S25): kayıt tahsilatı B 100 / A 336 — d48 elle tablosu (sonradan konan kilit, yeniden açılış, kilit aç-kapa geçiş koymaz; 602 `elleYok`);
   Mevcut Borç kartlı faturanın iptali (bakiye, SUS) ve S25 (b) fazlası 120'ye — d49 elle tablosu; mutantlar 317–322 DEĞERLE.
22. Bakım 21b (§33; C6 S206 = A, kesik girdinin tam metni — C1 B1 kolları, C4 S15 asıl durum, C5 S25 (c)): Mevcut Borç kartının içine aldığı faturanın iptalinde kart kapanır, tahsilatı avans (d50 I1 —
   kararın örneği; d49 A1 artık tanımlı, kapanmış kartın göstergeleri SUS); çok kalemli / tahsilatsız kart SUS (SK-41 (a) / (b) — d50 I2 / I3); faturaya bağlı havale / nakit şüpheliden payı kadar
   (d50 H1 … H3); B1 kolları (d50 G1); taksitli faturanın iptalinde S50 tahsilatı avans (d50 I4); mutantlar 323 / 325 DEĞERLE, 324 (SUS kuralı) `elleYok` / `elleBelirsiz` satırıyla.
23. Bakım 23 (§35; S229 = A, S230 = A, S200 = A): Mevcut Borç kartının içine aldığı faturanın GÖSTERİLEN açığı (kart ve liste) = kendi açığı − kartın aldığı kısım, tamamı alınan 'Taksitte'; S200 sırası
   (önce elle borçlar, eksik kısım faturalardan eskiden yeniye) — d52 elle tablosu (S229'un kendi örneği P1; kısmi / tam / iki kart / kartsız / alış / S110 kendi borcu / iki fatura), d35 H8 artık değerle,
   d36 J14 SK-23; mutantlar 329–333 DEĞERLE (9. madde düzeni — her biri bir elle beklenen değerini değiştirmeli).
24. Bakım 24 (§36; S234 = A, S237 = A, karar (4) 2B-S3 = A, KAPSAM (a)–(f)): Kartı Kapat 'Borçta Kalsın' dil eki ve kart küçülmesi — d53 (kapanmış kart: S234 / S237 örnekleri, iade iptali, Düzenle,
   kendi kartlı fatura, iki kart, Yeniden Aç), d54 (açık kart — aynı senaryolar), d55 (iade iptalinde geri gelen taksit kendi vadesiyle; küçülmenin fazlası avans) elle tabloları; mutantlar 334–340 DEĞERLE.
25. Bakım 25 (§37; S238 / S239 / S240 / S241 / S242 = A, §3): d56 (S238 kapanmış kartta, S239 kısmen kartta faturaya iade — dış önce, S240 çok kalemli kart, §3 seçilmeyen faturanın iadesi / iptali; SK-45 / SK-46 SUS)
   ve d57 (Düzenle — S241 fazlası avans açık / kapanmış / kendi kartı, S242 artış kartı değiştirmez) elle tabloları; mutantlar 341–347 (344 yok — bağdaştırıcı mutantı kos.mjs'te) DEĞERLE.
26. Bakım 26 (§38; S246 = B, S235 = B, §2 SUS (SK-48), S243 = A, S244 / S245 / S247 / S248 = C): d56 N1 / N2 (S243 = A — en eski fatura kartta; SK-45 SUS kalktı), d57 K3 (SK-48 SUS) / P1 (S246 = B — kendi kartı yeni tutarla)
   ve d58 (kendi kartında Düzenle: R1 ödemeli artış — okuma Y26-3, R2 S235 = B kararın örneği, R3 / R4 SK-49 SUS, T1 / T2 SK-48 SUS, T3 açık tahsilatsız azaltma §36 KAPSAM (b) + (e); N3 S243 elle borçlu kolu) elle tabloları;
   mutantlar 348–354 DEĞERLE (351 / 353 / 354 SUS kuralı — `elleYok` / `elleBelirsiz` ile); 347 kaldırıldı; V1 / V2 S245 = C SUS.
27. Bakım 27 (§39; S249 = A, S251 = A, S250 = C): d57 K3 (S249 = A kararın örneği — kart 3 × 100, fazla 300 avans), d58 T1 / T2 / T3 (S249 (a) / (b) / (c) — kart Düzenle'nin planıyla yeniden kurulur) ve R4 (S251 = A — Düzenle
   ret, sayılar değişmez), yeni d59 (U1 / U2 / U4 S249 kolları, U3 SK-51 SUS, U5 / U6 S251 Mevcut Borç kartlı / kartsız, U7 iade iptalinden sonra olağan kural) elle tabloları; mutantlar 351 (S249 B) ve 354 (S251 B) yeni
   anlamıyla DEĞERLE (SUS kuralı DEĞİL artık), 355 / 356 DEĞERLE, 357 (SK-51 SUS kuralı) `elleYok` / `elleBelirsiz` ile.
28. Bakım 28 (§40; S255 = A, S254 = C): yeni d60 (V1 … V12 — Mevcut Borç kartının içine aldığı faturaya bağlı ödeme önce gösterilen açığı, fazlası tek kuyruğa; bağsız karşılaştırma, tamamı kartta, iade / iade iptalinden
   sonra, sil / geri yükle, kart öncesi bağlı ödeme bugünkü kural; Q1 / Q2 S254 SUS) elle tablosu; mutantlar 358 (S255 B) / 359 (fazlası en son taksite) / 360 (S255 yok — bakım 27) DEĞERLE, 361 (S254 SUS kuralı) `elleYok` /
   `elleBelirsiz` ile.
29. Bakım 29 (§41; S266 = A, S265 = C): yeni d61 (U1 KS8 carisinde S104'ün örneği — Alacak açık, verilen avans yok; U2 KS8 alacak yönlü kalemsiz — iade geri ödemesi önce, fazlası avansı kapatır; U3 şüpheli / değersiz
   kayıtlı cari; U4 SK-54 SUS; U5 Alacak'ın vadesi avanstan önce; U7 S265 SUS; U8 S265 bileşimsiz — DENETLENİR) elle tablosu; mutantlar 362 (S266 yok) / 363 (S104 B) / 365 (S265 susması taşar) DEĞERLE, 364 (SK-54 SUS yok) /
   366 (S265 SUS yok) SUS kuralı `elleYok` / `elleBelirsiz` ile.
30. Bakım 34 (§46; S-M2T2-1 / S-M2T2-2 / S-DKM2T3-1 / S-KSEML-1 = A, S-T4-1-K-İ = A, SK-63 = C): §12 (b) saf TYK kilit ZİNCİRİYLE (saf zincir senaryo adımlarından — model.py'den ayrı);
   §12 (e) İLERİ kilit değişmezi (kilidi bütün bağlardan sonraya ileri almak hiçbir denetimi değiştirmez — Y34-6 (ç)); §13 S-DKM2-2 saf denetimi bütün ret türlerinde (iptal, iade, Düzenle, elle Borç
   silme / azaltma, kart silme; adımın bakiye etkisi Δ şüphelisiz / Değersiz'siz dünyadan) ve SK-64 SUS; §14 Mahsup Et sınırı SAF (satış açığı saf TYK, alış açığı saf borç tarafı) — kabul ⇔ tutar ≤ iki açık;
   mutantlar 413 / 414 (yeniden) ve 417–425 (420 / 425 SUS kuralı).
31. Bakım 39 (§51; KS38-1 = A, KS38-2 = B, KS38-3 = A): d85 (SUS'lar kalktı — değerle), d88 / d89 (bağsız POS iadesi ayrı kalem, 08.01 / 20.01), d90 / d91 (taksit kartlı POS), d92 / d93 / d94
   (kilit kaldırılır / araya alınır / geri alınıp yeniden ileri — sonuncusu SUS KS39-1), d81 / d86 / d87 / d95 (kilitsiz iadede 'bağlar önce' — kart küçülmez); mutantlar 455–457 DEĞERLE, 458 SUS kuralı.
32. Bakım 41 (§53; S-DKUD4586E-1 → A, S-FARK251-1 → A, S-D82-1 = A, KS39-1 = A; DİL EKİ kart_tahsilat {fatura} + kart_tahsilat_sil): k40-22 / k40-23 (SUS kalktı — değerle), k40-24 (1.6 ADAYI etiketi kalktı),
   d82 (SIP avans — 0; SIR KS41-1 SUS; TFP Toplam 1.6 SUS), d94 (kalem döner — değerle), k40-02 … k40-04 (IAB3 avans — 0; FAB2 / FAB3 Toplam 1.6 SUS), k40-05 … k40-08 (ILB3 KS41-1 SUS), k41-01 … k41-08 (iki iade + kilit kaldır / koy; kart tahsilatı
   silinir; kilit geri al / ileri al; E6-D kilitli ↔ kilitsiz + K8; KS39-1 = A; kilit kalkınca küçülme kayıttan); §15 Y40-3 değişmezinde yalnız 'değer ↔ SUS (1.6)' Toplam'ı kabul; '1.6 ADAYI' satırı 0; mutantlar 470–478, 481 DEĞERLE, 479 / 480 SUS kuralı; 458 / 468 KALKTI.
33. Bakım 42 (§54; KS41-1 = B, KS41-2 = B, KS41-3 = A, KS41-4 = A, KS41-5 = A): k42-01 (kilitli iadenin artanı avans — kilit kalkınca / yeniden konunca aynı; avans sırası), k42-02 (kapsayan Mevcut Borç
   kartı küçülmez, sınır görünen Kalan; sınır kenarı), k42-03 (KS42-1 / KS42-2 / KS42-3 SUS), k42-04 (ödenmiş taksit kartta kalır — Toplam değerle), k42-05 (kendi kartına 'Fazlasını Avans Yaz'), k42-06
   (kapalı kendi kartına ret; Düzenle görmüş kartta sınır düzenlenmiş tutar); k40-02 … k40-08, k40-16 / k40-17, d82 elle tabloları SUS → değer; §15 Y40-3 değişmezinde yalnız 'değer ↔ değer (1.3 ↔ Y41-1 (d))'
   Toplam'ı kabul; mutantlar 482–484, 486–490 DEĞERLE; 479 / 480 KALKTI.
34. Bakım 43 (§55; KS42-1 = A, KS42-2 = A, KS42-3 = A, KS42-4 = A): k42-03 SUS → değer (görünen Kalan sınırı; fazla = tutar − görünen Kalan avans; Yeniden Aç görmüş kart açık), k43-01 (kart dışı paylı
   sınıfta görünen Kalan — eşit / arası / bir kuruş fazlası), k43-02 (avansın sırası; kart dışı paylı hâlde fazla), k43-03 (Kartı Kapat → RET → Yeniden Aç → KABUL; Kapat → Düzenle açık kurulur),
   k43-04 (KS43-2 SUS); §15 Y40-3 değişmezinin 'değer ↔ değer (1.3 ↔ Y41-1 (d))' kabulü KS42-4 = A ile tutarlı; mutantlar 491–493 (+ 486) DEĞERLE.
35. Bakım 44 (§56; KS43-1 = A, KS43-2 = A): k42-03 M5 / k43-02 KA1 / KA2 'Tahsil Edilen' SUS → değer (karttan alınan paranın tamamı); k43-04 (kilit kalkınca bölünme değişmez — SUS → değer),
   k44-01 (iade İPTALİ + başka açık borç — yazıldığı andaki bölünme; 'Tahsil Edilen' KS44-1 SUS); mutantlar 494–495 DEĞERLE.
36. Bakım 45 (§57; KS44-1 = A): k44-01 'Tahsil Edilen' SUS → değer (sınıfı bitmiş, yeniden açık kart — karttan alınan paranın tamamı), k45-01 (iade İPTALİ + kart seçilmeden alınan para;
   avans kartın kendi taksitine döner — 'Tahsil Edilen' 700); mutant 496 DEĞERLE.
37. Bakım 46 (§58; iki kullanıcı kararının çelişkisi = A — S-K32-TEYIT = A önce gelir): geri almada kalan eski kilit gününe kalıcı eşik; d78 k2 TF2 408,00 / Borç 1.117,40 / gecikmiş 408,00,
   k46-01 (geri alma → yeniden İLERİ alma; içteki bağ olağan, dıştaki bağ geri alınmış güne göre kırpılır); mutantlar 497–498 (+ 424, 441) DEĞERLE.
38. Bakım 47 (§59; KULLANICI 22.12.2026 — KS41-3 = A geri alındı): kart seçilmeden alınmış parayla kapanmış taksit iadeden sonra kartta kalmaz — d82, k40-02 … k40-04, k40-09 … k40-14, k42-01, k42-04 kendi kart
   Toplam'ı; k47-01 (ödeme sonradan silinir / çek karşılıksız, kilitsiz ve kilidi kalkmış; karttan alınmış para kartta kalır); §15 Y40-3 değişmezinin kendi kart Toplam'ı istisnası KALKTI (33. ve 34.
   maddedeki kabul geçersiz); mutantlar 499–501 (+ 487, 475, 476, 483) DEĞERLE.
39. Bakım 48 (§60; S-DKKS413-1 = A, S-MSUX-1 = A, S-P1-IKIKEZ = A, S-KS47-1 = A): k48-01 … k48-11 elle tabloları (yeni yıl tarihli kilitsiz iade, şüpheliye alınmış faturanın belge açığı, kısmi
   kart tahsilatının yerleşimi, kilit kalkınca kartın iade başına BİR KEZ küçülmesi — iki kart ve iki iade dahil); mutantlar 502–506 DEĞERLE.
40. Bakım 49 (§61; KULLANICI 1.1 A, 1.2 A / S-255-19 = A, 1.4 A, 1.8 A, 1.9 A; girdi 1.5): k49-01 … k49-18 ve gp04 … gp07 elle tabloları (karşı kalemin kart Kalan'ını düşürmesi, faturanın
    açığını aşan bağlı tahsilatın şüpheliden düşmesi, karşılığı yazılmamış ödemenin hatırlatma dışı kalması, düzenlenen faturanın sırası, Gider Ödemesi'nin kalan dört durumu);
    mutant 507–514; d19, d27, d34, d43, d47, gp03 ve k48-06'nın elle tablosu §61'e göre güncellendi.
41. Bakım 50 (§62; KULLANICI S-255-31 = A — S-255-19 / S-255-29 geri alındı; girdi §C1 – §C4): k50-01 (şüpheli müşteride seçilen fatura ve fatura seçilmeden tahsilat), k50-02 … k50-04 (kart Kalan'ı,
    yeni kartın sınırı = bakiye − kartların gösterilen Kalan'ı, devir eşi kurguları), k50-05 / k50-06 (SUS alanları) elle tabloları; mutantlar 515–518 DEĞERLE, 519–521 SUS kuralı;
    d30 (QS), d47 (Z6) ve k49-04 … k49-07'nin (SE, SG) elle tablosu §62'ye göre güncellendi.
42. Bakım 51 (§63; KULLANICI S-255-33 = A — Dönem Kilidi yürürlükteyken faturanın açığından fazla bağlı tahsilat): k51-01 … k51-05 elle tabloları; mutantlar 522–528 ve 519 (yeni anlamıyla) DEĞERLE,
    529 SUS kuralı; k49-04 / k49-05 (SA, SD), k50-02 … k50-04 (BJ) ve k50-05'in (XA) elle tablosu §63'e göre güncellendi.
43. Bakım 52 (§64; KULLANICI S-255-37 = A + S-PG-3 = A — Gider Ödemesi önce açık borcu, en son alınan parayı kapatır): gp08 … gp14 elle tabloları; saf_net işaretli ödemenin sırasını
    ayrıca kurar; mutantlar 530–534 DEĞERLE.
44. Bakım 53 (§65; Gider Ödemesi: açık borç, o gün AÇIK duran kalemlerdir): gp09 (DEĞİŞTİ), gp15 … gp19 elle tabloları; ölçü ayrıca modelden bağımsız kurulur (saf_gider_olcu — önceki durum + saf_net);
    mutantlar 535–539 DEĞERLE.
45. Bakım 54 (§66; KULLANICI S-258-10 = A, S-258-11 = A, S-258-14 = A, S-258-42 = A): k54-01 … k54-04 (kısmen bölünmüş kartlar, dört ayrı günde), k54-05 (aynı gün ödeme ve şüpheli) elle tabloları;
    d62, d70, d73'ün elle tablosu §66'ya göre güncellendi; rastgele `--tur k54` tohum 1–5: kart kart Kalan, taksit / bölünmemiş Ödenen, gecikmiş ve Kalan toplamı modelden AYRI yazılmış simülasyonla
    (saf_kart54) aynı; mutantlar 540–547 DEĞERLE.
46. Bakım 55 (§67; KULLANICI S-258-59 = A, S-258-62 = A, S-258-12 = A, S-258-14 = A, S-258-37 = A): k55-01 … k55-03 (faturaya bağlı aynı gün ödemesi), k55-04 … k55-07 (iki işli müşteride iade / silme),
    k55-08 … k55-10 (silinip geri yüklenen kart ve borç) elle tabloları; d62, d69, k50-02 … k50-04 (BJ), k54-01 … k54-04 (NB) §67'ye göre güncellendi; rastgele `--tur k55` tohum 1–5: modelden AYRI
    yazılmış simülasyonla (saf_kart55) ve İKİZİYLE (geri alınan silme / iade adımları hiç yokken) aynı; mutantlar 548–554 DEĞERLE.
47. Bakım 56 (§68): k56-01 … k56-18 (33 dosya) elle tabloları; var olan senaryolarda değişen elle değerin eskisi `eskiBeklenen`de (anahtar → eski değer, karar). Rastgele `--tur k56` tohum 1–5: modelden
    AYRI yazılmış saf hesapla (uretici.saf56 — silinen kayıt orada hiç yoktur) aynı; mutantlar 555–565, 567 DEĞERLE, 568 ve 569 susmayla.
Çıktı: TAP benzeri sayılar + son satır "N/M denetim geçti". Çıkış 0 yalnız hepsi geçerse.
"""
import importlib.util
import json
import os
import subprocess
import sys
from collections import defaultdict

BURASI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("kahin_cari_model_oz", os.path.join(BURASI, "model.py"))
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)
_spec_u = importlib.util.spec_from_file_location("kahin_cari_uretici_oz", os.path.join(BURASI, "uretici.py"))
U = importlib.util.module_from_spec(_spec_u)  # bakım 56: yalnız saf56 / ayir56 (modelin işlevini kullanmaz)
_spec_u.loader.exec_module(U)


def yukle(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def calistir(sen, mut=0, kural="2.5.0"):
    m = M.Model(sen, mut, kural)
    sonuc = m.kos()
    m.son_belirsiz = sonuc["belirsiz"]
    return m, sonuc["denetimler"]


def saf_zincir(adimlar):
    """Bakım 34 (§46 Y34-6 (a); model.py'den ayrı yazıldı): senaryonun `donem_kilitle` adımlarından kilit zinciri — boş tarih boşaltır, ilk kilit / geri alma yeniden başlatır, ileri alma ekler.
    Bakım 46 (§58 Y46-1): geri almada zincirde kalan eski gün (§47 Y35-12) kalıcı eşikle (e(z) ≥ son geri alma günü g, g zincirde) hiçbir bağın sınırı OLMAZ — tarihi ≤ e(z) bağda eşik, > e(z)
    bağda g daha yakın gün. Bu yüzden 'geri alma yeniden başlatır' okuması L_b için Y35-12 + Y46-1 ile AYNI sonucu verir (model.py'nin eşikli biçiminden AYRI formül — saf denetim)."""
    z = []
    for a in adimlar:
        if a["islem"] != "donem_kilitle":
            continue
        t = a.get("tarih") or ""
        if not t:
            z = []
        elif not z or t < z[-1]:
            z = [t]
        elif t > z[-1]:
            z = z + [t]
    return z


def saf_tyk(m, cari, kesim=None, zincir=None):
    """C13.4'ün saf okuması (model.py'den bağımsız yazıldı): olay listesi tarih → (borç kalemleri önce) → yazım sırası; bağlı tahsilat önce kendi faturasını kapatır,
    fazlası kendi tarihinde bağsız; bağsız para o anda açık kalemlere vade → belge → yazım sırasıyla; artan avans sonra doğan kaleme. Dönüş {kalem: kalan}.
    Bakım 32 (§44 Y32-4; model.py'den ayrı yazıldı): dönem kilidi L varken tarihi > L bağ, tarihi ≤ L faturanın L itibarıyla açık kısmını (yalnız ≤ L kayıtlarla aynı saf hesap — kesim) aşmaz;
    fazlası kendi tarihinde bağsız.
    Bakım 34 (§46 Y34-6 (b); model.py'den ayrı): `zincir` verilmişse bağın sınırı L_b = zincirin bağın tarihinden önceki son halkası; L_b itibarıyla açık kısım yalnız ≤ L_b kayıtlarla ve alt halkalarla
    (aynı saf hesap — kesim) kurulur. zincir yoksa güncel kilit tek halka (bakım 32)."""
    if kesim:
        Z = [z for z in (zincir or []) if z < kesim]
    else:
        Z = list(zincir) if zincir is not None else ([getattr(m, "kilit", "")] if getattr(m, "kilit", "") else [])

    def lb(d):
        c = [z for z in Z if z < d]
        return c[-1] if c else None
    sinirler = {}

    def sinir_al(L):
        if L not in sinirler:
            sinirler[L] = saf_tyk(m, cari, kesim=L, zincir=Z)
        return sinirler[L]
    kalem = {}
    for ad, f in m.faturalar.items():
        if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "satis":
            kalem[ad] = [f["tarih"], f["tarih"], f["seq"], f["tutar"]]
    for hn, h in m.hareketler.items():
        if h["cari"] == cari and h["aktif"] and (h["tur"] == "borc" or (h["tur"] == "acilis" and h["yon"] == "borc")):
            kalem[hn] = [h["tarih"], h.get("vade") or h["tarih"], h["seq"], h["tutar"]]
    for en, e in m.evraklar.items():
        # bakım 2 C14.3 (S66 A + S1 A): carisiz evrakın karşılıksızında seçilen carinin ayrı borç kalemi — belge günü = vade = karşılıksız günü
        if e["durum"] == "karsiliksiz" and e.get("karsiliksizCari") == cari:
            kalem["kars:" + en] = [e["karsiliksizTarih"], e["karsiliksizTarih"], e["karsiliksizSeq"], e["tutar"]]
    if kesim:
        kalem = {ad: v for ad, v in kalem.items() if v[0] <= kesim}
    para = []
    bagli = defaultdict(list)
    for tn, t in m.tahsilatlar.items():
        if t["cari"] != cari or not t["aktif"] or (kesim and t["tarih"] > kesim):
            continue
        if t["fatura"] and t["fatura"] in kalem:
            bagli[t["fatura"]].append((t["tarih"], t["seq"], t["tutar"]))
        else:
            para.append((t["tarih"], t["seq"], t["tutar"]))
    for e in m.evraklar.values():
        if e["cari"] != cari or e["durum"] in ("silindi", "karsiliksiz") or (kesim and e["tarih"] > kesim):
            continue  # karşılıksız evrak kapatıcı değil (S8 / B2.2)
        if e["fatura"] and e["fatura"] in kalem:
            bagli[e["fatura"]].append((e["tarih"], e["seq"], e["tutar"]))
        else:
            para.append((e["tarih"], e["seq"], e["tutar"]))
    for f, liste in bagli.items():
        for tarih, seq, tutar in sorted(liste):
            x = min(kalem[f][3], tutar)
            Lb = lb(tarih)
            if Lb and kalem[f][0] <= Lb:
                sn = sinir_al(Lb)
                x = min(x, sn.get(f, 0))
                sn[f] = sn.get(f, 0) - x
            kalem[f][3] -= x
            if tutar > x:
                para.append((tarih, seq, tutar - x))
    olaylar = sorted([(v[0], 0, v[2], ad) for ad, v in kalem.items()] + [(p[0], 1, p[1], i) for i, p in enumerate(para)])
    acik, avans = [], 0
    for tarih, sinif, _seq, ref in olaylar:
        if sinif == 0:
            acik.append(ref)
        else:
            avans += para[ref][2]
        for ad in sorted(acik, key=lambda a: (kalem[a][1], kalem[a][0], kalem[a][2])):
            x = min(kalem[ad][3], avans)
            kalem[ad][3] -= x
            avans -= x
    return {ad: v[3] for ad, v in kalem.items()}


def saf_borc(m, cari):
    """Bakım 34 (§46 Y34-4 — §14 için; model.py'den ayrı yazıldı): alış faturalarının saf açığı — Ödeme (faturaya bağlı önce kendi faturasını kapatır, fazlası kendi gününde bağsız; bağsız o gün
    açık alış faturalarına belge tarihi → yazım sırasıyla; artan verilen avans sonra doğan alışa). Dönüş ({alış: kalan}, artan avans). Kilit kuralı YOK (yalnız kilitsiz alanda kullanılır)."""
    kalem = {ad: [f["tarih"], f["seq"], f["tutar"]] for ad, f in m.faturalar.items() if f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] == "alis"}
    para = []
    for o in m.odemeler.values():
        if o["cari"] != cari or not o["aktif"]:
            continue
        if o.get("fatura") in kalem:
            x = min(kalem[o["fatura"]][2], o["tutar"])
            kalem[o["fatura"]][2] -= x
            if o["tutar"] > x:
                para.append((o["tarih"], o["seq"], o["tutar"] - x))
        else:
            para.append((o["tarih"], o["seq"], o["tutar"]))
    olaylar = sorted([(v[0], 0, v[1], ad) for ad, v in kalem.items()] + [(p_[0], 1, p_[1], i) for i, p_ in enumerate(para)])
    acik, avans = [], 0
    for _t, sinif, _s, ref in olaylar:
        if sinif == 0:
            acik.append(ref)
        else:
            avans += para[ref][2]
        for ad in sorted(acik, key=lambda a_: (kalem[a_][0], kalem[a_][1])):
            x = min(kalem[ad][2], avans)
            kalem[ad][2] -= x
            avans -= x
    return {ad: v[2] for ad, v in kalem.items()}, avans


def _ay_sonra(iso, n):
    """Bakım 6 saf yardımcı (model.py'den ayrı): iso tarihin n ay sonrası, gün ay sonuna kırpılır."""
    y, a, g = (int(x) for x in iso.split("-"))
    a0 = a - 1 + n
    y, a = y + a0 // 12, a0 % 12 + 1
    son = [31, 29 if (y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)) else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][a - 1]
    return "%04d-%02d-%02d" % (y, a, min(g, son))


def isaretli_say(m, cari):
    """Bakım 56 (§68 Y56-31): carinin duran işaretli ödemeleri — tamamı gider yazılmış (borca giden kısmı 0) olan da sayılır."""
    return sum(1 for o in m.odemeler.values() if o["cari"] == cari and o.get("gider") and (o["aktif"] or not o["tutar"]))


def saf_net(m, cari, netles=True, kesim=None, zincir=None, alinan_son=None):
    """C16.2 / C16.3 + bakım 5 (§17 Y5-1) + bakım 6 (§18 Y6-1 / Y6-2 / Y6-3)'ün saf okuması (model.py'den bağımsız yazıldı). Bakım 6: S102 A — ödeme önceki GÜNLERİN netleşmesini
    en yeniden başlayarak geri alır, aynı günün netleşmesi kalır; açılan karşı kalem ödeme bitince o gün açık karşı satırlara uygulanır (bakım 5'in K1 "en sonda yeniden kur" okuması
    S102 B'dir — kaldırıldı); S103 A — verilen avansın kalemle kapanışı kesin (geri alınan yalnız iki kalemin netleşmesi); S104 A — tek vade sırası; S99 A — taksitli faturanın
    taksitleri borç yönlü kalem (vade = taksit tarihi; eşit tutar, artık sonda, ilk vadeden ayda bir). netles=False: iki yükümlülük kalemi netleşmez (faturanın belge görünümü — (5)).
    Satırlar TEK listede, iki yönde: yükümlülük kalemleri (satış / alış faturası, taksit, elle Borç / Alacak, Açılış, stok veresiye) ve ödeme satırları (tahsilat, Ödeme). Bağlı tahsilat /
    ödeme önce kendi faturasını kapatır (zamandan bağımsız), artanı kendi gününde bağsız. Olaylar gün → (önce o günün kalemleri, sonra ödemeleri — S97) → yazım sırası; gelen satır o anda
    açık KARŞI yönlü satırlara vade → belge günü → yazım sırasıyla (ödeme satırında vade = gün; S98) uygulanır. Dönüş ({kalem: kalan}, [(gün, kalan)] açık borç yönlü ödeme satırları,
    Σ açık borç yönlü − Σ açık alacak yönlü, {fatura: belge açığı (taksitli: taksitlerinin toplamı)})."""
    S = []  # [yön (+1 cari borçlanır / −1 alacaklanır), kalem mi, gün, vade, yazım sırası, kalan, ad, bağ hedefi, taksitin faturası]
    for ad, f in m.faturalar.items():
        if not (f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] in ("satis", "alis")):
            continue
        if f["tur"] == "satis" and f["taksitli"]:
            plan = f.get("taksit") or {}
            n, ilk = int(plan.get("sayi", 1)), plan.get("ilkVade") or f["tarih"]
            taksitli_ = f["tutar"] - f.get("p54kes", 0)  # bakım 54 (§66 Y54-7): son taksitleri silinen kartta taksitler baştan bu toplama kadar; kalanı faturanın gününde
            for i in range(n):
                tutar = f["tutar"] // n + (f["tutar"] - (f["tutar"] // n) * n if i == n - 1 else 0)
                tutar = min(tutar, taksitli_)
                taksitli_ -= tutar
                S.append([1, True, f["tarih"], _ay_sonra(ilk, i), (f["seq"], i + 1), tutar, "%s#%d" % (ad, i + 1), None, ad])
            if f.get("p54kes"):
                S.append([1, True, f["tarih"], f["tarih"], (f["seq"], n + 1), f["p54kes"], "%s#%d" % (ad, n + 1), None, ad])
            continue
        S.append([1 if f["tur"] == "satis" else -1, True, f["tarih"], f["tarih"], (f["seq"], 0), f["tutar"], ad, None, None])
    for hn, h in m.hareketler.items():
        if h["cari"] == cari and h["aktif"] and h["tur"] in ("borc", "alacak", "acilis"):
            S.append([1 if h["yon"] == "borc" else -1, True, h["tarih"], h.get("vade") or h["tarih"], (h["seq"], 0), h["tutar"], hn, None, None])
    for xn, x in m.kapaticilar.items():
        if x["cari"] == cari and x["aktif"] and x["tur"] == "stok_satis":
            S.append([1, True, x["tarih"], x["tarih"], (x["seq"], 0), x["tutar"], xn, None, None])  # stok veresiye (KS7.1): borç yönlü yükümlülük kalemi
    for tn, t in m.tahsilatlar.items():
        if t["cari"] == cari and t["aktif"]:
            S.append([-1, False, t["tarih"], t["tarih"], (t["seq"], 0), t["tutar"], tn, t["fatura"], None])
    for on, o in m.odemeler.items():
        if o["cari"] == cari and o["aktif"]:
            S.append([1, False, o["tarih"], o["tarih"], (o["seq"], 0), o["tutar"], on, o["fatura"], None])
    if kesim:
        S = [x for x in S if x[2] <= kesim]  # bakım 32 (§44 Y32-4): L itibarıyla açık kısmın saf hesabı — yalnız ≤ L satırlar
    # bakım 46 (§58 Y46-1; saf_tyk'nin zincir düzeni): `zincir` verilmişse bağın sınırı L_b = zincirin bağın tarihinden önceki son halkası, L_b itibarıyla açık kısım alt halkalarla (kesim);
    # zincir yoksa güncel kilit tek halka (bakım 32 — eski davranış bayt bayt)
    if zincir is None:
        Z = [] if kesim else ([getattr(m, "kilit", "")] if getattr(m, "kilit", "") else [])
    else:
        Z = [z for z in zincir if not kesim or z < kesim]
    sinirler = {}

    def sinir_al(Lb):
        if Lb not in sinirler:
            sinirler[Lb] = saf_net(m, cari, netles=False, kesim=Lb, zincir=(Z if zincir is not None else None))[3]  # L_b itibarıyla açık kısım: kalemler netleşmeden (belge görünümü)
        return sinirler[Lb]
    kalem = {s[6]: s for s in S if s[1]}
    for s in sorted((x for x in S if (m.tahsilatlar.get(x[6]) or {}).get("fkart")), key=lambda x: (x[2], x[4])):
        for h_ in sorted((x for x in S if x[8] == s[7]), key=lambda x: (x[3], x[4])):  # taksitli faturanın kendi kartından tahsilat önce kendi taksitlerini kapatır
            x = min(h_[5], s[5])
            h_[5] -= x
            s[5] -= x
    for s in sorted((x for x in S if not x[1] and x[7] in kalem), key=lambda x: (x[2], x[4])):
        hedef = kalem[s[7]]
        if hedef[0] == s[0] or s[7] not in m.faturalar:
            continue  # bağ yalnız karşı yönlü (taksitsiz) faturaya (tahsilat → satış, ödeme → alış)
        x = min(hedef[5], s[5])
        Lb = ([z for z in Z if z < s[2]] or [None])[-1]
        if Lb and hedef[2] <= Lb:
            sinir = sinir_al(Lb)
            x = min(x, sinir.get(s[7], 0))  # bakım 32 (§44 Y32-4): > L bağ ≤ L faturanın L itibarıyla açık kısmını aşmaz; fazlası kendi gününde bağsız
            sinir[s[7]] = sinir.get(s[7], 0) - x
        hedef[5] -= x
        s[5] -= x
    sira = sorted(range(len(S)), key=lambda i: (S[i][2], 0 if S[i][1] else 1, S[i][4]))
    r = {i: S[i][5] for i in range(len(S))}
    gelen, defter = [], []  # defter: [i, j, tutar, gün, iki kalem mi]

    def anahtar(j):
        return (S[j][3] if S[j][1] else S[j][2], S[j][2], S[j][4])

    # bakım 52 (§64 Y52-1) [KULLANICI S-PG-3 = A + S-255-37 = A]: işaretli ödeme (Gider Ödemesi) önce açık borçları, cariden alınan parayı (tahsilat satırı) EN SON kapatır; işaretsizde S104 A
    isaretli = {on for on, o in m.odemeler.items() if o.get("gider")}
    if alinan_son is None:  # bakım 56 (§68 Y56-31): en az iki işaretli ödemede alınan para, sonradan gelen mal alışından da SONRA kapanır
        alinan_son = isaretli_say(m, cari) >= 2

    def uygula(i, gun):
        # bakım 56 (§68 Y56-27, S-258-122 = A): gelen satış önce alınmış parayla (kapora / avans), sonra karşı kalemle kapanır
        for j in sorted((j for j in gelen if S[j][0] != S[i][0] and r[j] > 0), key=lambda j: (S[i][1] and S[i][0] == 1 and S[j][1],) + anahtar(j)):
            if r[i] <= 0:
                return
            iki = S[i][1] and S[j][1]
            if iki and not netles:
                continue
            x = min(r[i], r[j])
            r[i] -= x
            r[j] -= x
            defter.append([i, j, x, gun, iki])

    for i in sira:
        if r[i] <= 0:
            gelen.append(i)
            continue
        gun = S[i][2]
        if S[i][1]:
            uygula(i, gun)
            gelen.append(i)
            continue
        acilan = []
        for j in sorted((j for j in gelen if S[j][0] != S[i][0]), key=lambda j: (S[i][6] in isaretli and not S[j][1],) + anahtar(j)):
            if r[i] <= 0:
                break
            if alinan_son and not S[j][1] and {S[i][6], S[j][6]} & isaretli:
                continue  # işaretli ödeme ↔ alınan para: en sonda
            geri = [e for e in defter if j in (e[0], e[1]) and e[4] and e[3] <= gun and e[2] > 0]  # S95; bakım 56 (§68 Y56-28, S-258-133 = A): AYNI günün iki kalem netleşmesi de (S97 = A ve S102 = A'nın "aynı gün kalır"ı kalktı)
            al = min(r[i], r[j] + sum(e[2] for e in geri))
            if al <= 0:
                continue
            acik_kisim = min(al, r[j])
            r[j] -= acik_kisim
            kalan_al = al - acik_kisim
            for e in reversed(geri):  # en yeni netleşme önce geri alınır (S102: önceki günün karşı kalemi açılır)
                if kalan_al <= 0:
                    break
                u = min(kalan_al, e[2])
                e[2] -= u
                kalan_al -= u
                karsi = e[1] if e[0] == j else e[0]
                r[karsi] += u
                acilan.append(karsi)
            r[i] -= al
        gelen.append(i)
        for k in sorted(set(acilan), key=lambda k: (S[k][2], S[k][4])):
            if r[k] > 0:
                uygula(k, gun)
    for i in sira if alinan_son else ():
        for j in sira if S[i][6] in isaretli else ():
            if not S[j][1] and S[j][0] != S[i][0]:
                x = min(r[i], r[j])
                r[i] -= x
                r[j] -= x
    belge = {}
    for i in range(len(S)):
        if S[i][1] and (S[i][6] in m.faturalar or S[i][8]):
            f = S[i][8] or S[i][6]
            belge[f] = belge.get(f, 0) + r[i]
    return ({S[i][6]: r[i] for i in range(len(S)) if S[i][1]}, sorted((S[i][2], r[i]) for i in range(len(S)) if not S[i][1] and S[i][0] == 1 and r[i] > 0),
            sum(S[i][0] * r[i] for i in range(len(S))), belge)


def yalin_saf(m, cari):
    """saf_net'in alanı: yalnız fatura (satış — bakım 6: taksitli dahil — / alış), elle kayıt, Açılış, stok veresiye, tahsilat, ödeme — kart, evrak, iade / değersiz kapatıcı, şüpheli, tablo bağı YOK."""
    if m.cariler[cari].get("kayit") is not None or any(kt["cari"] == cari for kt in m.kartlar.values()):
        return False
    if any(h["cari"] == cari and h["aktif"] and h.get("indirim") for h in m.hareketler.values()):
        return False  # bakım 56 (§68): karta bağlı indirim
    if any(f["cari"] == cari and (f.get("planTutar") is not None or f.get("artis") or f.get("duzFazla")) for f in m.faturalar.values()):
        return False  # bakım 25 (§37): Düzenle görmüş fatura saf simülasyonun alanı dışında (artış / fazla avans / plan tutarı — 2.5.1'e)
    if any(f["cari"] == cari and f["durum"] == "kesildi" and f["tur"] not in ("satis", "alis") for f in m.faturalar.values()):
        return False
    if any(e["cari"] == cari or e.get("ciroCari") == cari or e.get("karsiliksizCari") == cari for e in m.evraklar.values()):
        return False
    if any(x["cari"] == cari and x["tur"] != "stok_satis" for x in m.kapaticilar.values()) or any(sp["cari"] == cari for sp in m.supheliler.values()):
        return False
    return True


def saf_gider_olcu(sen, denetle_, ad):
    """Bakım 53 (§65 Y53-1 / Y53-3; model.py'nin _gider_yer'inden AYRI): işaretli ödemenin borca giden kısmı A = en çok P, ödeme YOKKEN saf_net'te açık duran alacak yönlü kalemlerin toplamı; ayrıca açık
    borç + alınan para = alacaklı bakiye. Yalnız yalin_saf caride, ödemeden sonraki tarihli kayıt yokken (o gün = bugünkü durum) ve SUS yokken. Dönüş denetlenen adım sayısı."""
    say_ = 0
    A = sen["adimlar"]
    for i, a in enumerate(A):
        if not (a.get("gider") is True and a["islem"] in ("odeme", "odeme_duzenle")) or set(a) & {"tarih"} and a["islem"] == "odeme_duzenle":
            continue
        hn = a["odeme"] if a["islem"] == "odeme_duzenle" else a["id"]
        m1, o1 = calistir(dict(sen, adimlar=A[:i + 1]))
        o = m1.odemeler.get(hn)
        if (o1.get("adim:%s:durum" % a["id"]) or {}).get("b") != "ok" or not o or not o.get("gider"):
            continue
        cari, t, P = o["cari"], o["tarih"], o["brut"]
        m0, _ = calistir(dict(sen, adimlar=[x for x in A[:i] if x["id"] != hn]))
        kayit = [r for k_ in (m0.faturalar, m0.hareketler, m0.odemeler, m0.tahsilatlar, m0.kapaticilar) for r in k_.values() if r["cari"] == cari]
        if not yalin_saf(m0, cari) or any((r.get("tarih") or "") > t or (r in list(m0.odemeler.values()) and r["tarih"] == t) for r in kayit):
            continue
        kalan, _av, bak, _b = saf_net(m0, cari, alinan_son=True if isaretli_say(m1, cari) >= 2 else None)
        borc_ = sum(v for k_, v in kalan.items() if (k_ in m0.faturalar and m0.faturalar[k_]["tur"] == "alis") or (k_ in m0.hareketler and m0.hareketler[k_]["yon"] == "alacak"))
        say_ += 1
        denetle_("%s adım %s: A = o gün açık duran ödenecekler (saf)" % (ad, a["id"]), o["acik"] == min(P, borc_), "model %d · saf %d (P %d)" % (o["acik"], borc_, P))
        denetle_("%s adım %s: açık borç alacaklı bakiyeyi aşmaz" % (ad, a["id"]), borc_ <= max(0, -bak), "açık borç %d · bakiye %d" % (borc_, bak))
    return say_


def basit(m, cari):
    if any(kt["cari"] == cari for kt in m.kartlar.values()):
        return False
    if any(f["cari"] == cari and f["durum"] == "kesildi" and (f["tur"] != "satis" or f["taksitli"]) for f in m.faturalar.values()):
        return False
    if any(e.get("ciroCari") == cari for e in m.evraklar.values()):
        return False
    if any(x["cari"] == cari for x in m.kapaticilar.values()) or any(sp["cari"] == cari for sp in m.supheliler.values()):
        return False
    if any(o["cari"] == cari for o in m.odemeler.values()):
        return False
    if any(h["cari"] == cari and h["aktif"] and (h["tur"] == "alacak" or (h["tur"] == "acilis" and h["yon"] == "alacak")) for h in m.hareketler.values()):
        return False
    return True


def m2_degismez(m):
    """Bakım 30 (§42 Y30-3) S270 değişmezinin SAF hesabı (model.py'nin `_m2_zaman` / `_m2_sinir`'inden ayrı yazıldı; yalnız modelin DURUMUNU okur): kayıt → sondaki kalan.
    Olaylar gün → sınıf (şüpheliye alma, Değersiz, alacak satırı) → yazım sırasıyla; alacak satırı kayıt tarihinden sonra (aynı gün dahil) en eski kayıttan, kaydın o anki kalanıyla
    sınırlı düşer: bağsız tahsilat / evrak / elle Alacak / iade faturası / stok iadesi tutarıyla, faturaya bağlı tahsilat / evrak şüpheli payı (s168) kadar."""
    kalan = {}
    for n in sorted({sp["cari"] for sp in m.supheliler.values()}):
        olay = []
        for ad, sp in m.supheliler.items():
            if sp["cari"] == n:
                olay.append((sp["tarih"], 0, sp["seq"], "al", ad, sp["tutar"]))
        once55 = {}  # bakım 54 / 55 (§66 Y54-1, §67 Y55-1): cariden alınan para (faturaya bağlı olsa da) aynı gün kendisinden SONRA yazılmış kayda düşmez — olayın yazım sırası → (gün, sıra)
        for x in m.kapaticilar.values():
            if x["aktif"] and x["cari"] == n and x["tur"] == "degersiz":
                olay.append((x["tarih"], 1, x["seq"], "deg", x["supheli"], x["tutar"]))
            elif x["aktif"] and x["cari"] == n and x["tur"] == "stok_iade":
                olay.append((x["tarih"], 2, x["seq"], "ala", "", x["tutar"]))
        for t in m.tahsilatlar.values():
            if t["aktif"] and t["cari"] == n:
                tutar = (t.get("s168") or 0) if t["fatura"] else t["tutar"]
                olay.append((t["tarih"], 2, t["seq"], "ala", "", tutar))
                if t["kart"] is None and not t.get("fkart") and not t.get("mahsup"):
                    once55[t["seq"]] = t["tarih"]
        for e in m.evraklar.values():
            if e["cari"] == n and e["durum"] not in ("silindi", "karsiliksiz"):
                olay.append((e["tarih"], 2, e["seq"], "ala", "", e["s168"] if "s168" in e else e["tutar"]))
        for h in m.hareketler.values():
            if h["cari"] == n and h["aktif"] and h["tur"] == "alacak":
                olay.append((h["tarih"], 2, h["seq"], "ala", "", h["tutar"]))
        for f in m.faturalar.values():
            if f["cari"] == n and f["durum"] == "kesildi" and f["tur"] == "iade":
                olay.append((f["tarih"], 2, f["seq"], "ala", "", f["tutar"]))
        acik = []
        for _t, _s, _q, tur, ad, x in sorted(olay):
            if tur == "al":
                kalan[ad] = x
                acik.append(ad)
            elif tur == "deg":
                kalan[ad] -= x
            else:
                for a_ in acik:
                    if once55.get(_q) == m.supheliler[a_]["tarih"] and _q < m.supheliler[a_]["seq"]:
                        continue
                    d_ = min(max(0, kalan[a_]), x)
                    kalan[a_] -= d_
                    x -= d_
    return kalan


def iadeli_mi(sen, son, cari):
    """Bakım 56 (§68 Y56-21): müşterinin ilk `son` adımında iadesi (iptal edilmiş olsa da) var mı."""
    fat = {a["ad"] for a in sen["adimlar"] if a["islem"] == "fatura" and a["cari"] == cari}
    return any(a["islem"] == "stok_iade" and a["cari"] == cari or a["islem"] == "iade" and a["fatura"] in fat for a in sen["adimlar"][:son])


def saf_kart55(sen, son):
    """Bakım 55 (§67): iki / üç işli müşterinin SAF hesabı — yalnız senaryo adımlarından, model.py'nin hiçbir işlevi kullanılmaz (kuruş çevirme dışında). Geçerli kayıtlar yazım sırasıyla yeniden
    yürütülür: silinip geri yüklenen kayıt hiç silinmemiş, iptal edilen iade ve silinmiş kart hiç yazılmamış; borç silme kendi yerinde bir olaydır. Dönüş {cari: {bakiye, gecikmis, kalan, tutar, alinan, dar}}."""
    para, cariler = M.kurus, {}
    for sira, a in enumerate(sen["adimlar"][:son]):
        i = a["islem"]
        if i == "cari_ac":
            cariler[a["ad"]] = []
        elif i in ("fatura", "borc", "tahsilat", "kart_ac"):
            cariler[a["cari"]].append([sira, i, a])
        elif i in ("iade", "kart_tahsilat"):
            anahtar = a["fatura"] if i == "iade" else a["kayit"]
            next(l_ for l_ in cariler.values() if any(x[2].get("ad") == anahtar for x in l_)).append([sira, i, a])
        elif i == "fatura_iptal":
            for l_ in cariler.values():
                l_[:] = [x for x in l_ if x[2].get("ad") != a["fatura"]]
        elif i == "hareket_sil":
            for l_ in cariler.values():
                if any(x[2]["id"] == a["hareket"] for x in l_):
                    l_.append([sira, i, a])
        elif i == "hareket_geri_yukle":
            for l_ in cariler.values():
                l_[:] = [x for x in l_ if not (x[1] == "hareket_sil" and x[2]["hareket"] == a["hareket"])]
        elif i in ("kart_sil", "kart_geri_yukle"):
            for l_ in cariler.values():
                for x in l_:
                    if x[1] in ("kart_ac", "kart_yok") and x[2]["ad"] == a["kart"]:
                        x[1] = "kart_yok" if i == "kart_sil" else "kart_ac"
    out = {}
    for c, olaylar in cariler.items():
        dilim, isler, giren, bagli = [], {}, [], defaultdict(int)  # dilim: [iş, kart, vade, (belge, sıra), doğum, tutar]; giren: [an, tutar]
        cikan = defaultdict(int)

        def dagit():
            """Kart parası kartın dilimlerine (zamandan bağımsız), öbür para geldiği anda doğmuş açık dilimlere — vadesi önce gelenden; artan sonra doğan dilime."""
            acik = {j: d[5] for j, d in enumerate(dilim)}
            sirali = sorted(acik, key=lambda j: (dilim[j][2], dilim[j][3]))
            havuz = []
            for no, x in bagli.items():
                for j in sirali:
                    if dilim[j][1] == no:
                        y = min(x, acik[j])
                        acik[j] -= y
                        x -= y
                if x:
                    havuz.append([bagli_an[no], x])
            anlar = sorted({d[4] for d in dilim} | {g[0] for g in giren} | {h[0] for h in havuz})
            bekleyen = 0
            for an in anlar:
                bekleyen += sum(x for g_, x in giren + havuz if g_ == an)
                for j in sirali:
                    if dilim[j][4] <= an:
                        y = min(bekleyen, acik[j])
                        acik[j] -= y
                        bekleyen -= y
            return acik
        bagli_an = {}
        for sira, i, a in sorted(olaylar, key=lambda x: x[0]):
            if i in ("fatura", "borc"):
                kim = a.get("ad") or a["id"]
                isler[kim] = {"T": para(a["tutar"]), "adet": a.get("adet"), "kart": None, "sil": False, "vade": a.get("vade") or a["tarih"], "tarih": a["tarih"], "sira": sira, "son": kim}
                son_is = kim
                dilim.append([kim, None, isler[kim]["vade"], (a["tarih"], sira, 0), sira, para(a["tutar"])])
            elif i == "tahsilat":
                giren.append([sira, para(a["tutar"])])
            elif i == "kart_ac":
                T, bol = para(a["tutar"]), para(a.get("taksitli") or a["tutar"])
                acik = dagit()
                j0 = next(j for j, d in enumerate(dilim) if d[0] == son_is and d[1] is None)
                assert acik[j0] == T, "kart işin açığı kadar açılmadı"
                dilim[j0][5] -= T
                n = a["taksit"]
                parca = [bol // n] * (n - 1) + [bol - bol // n * (n - 1)]
                if bol < T:
                    dilim.append([son_is, a["ad"], isler[son_is]["vade"], (a["tarih"], sira, 0), sira, T - bol])
                for q, x in enumerate(parca):
                    dilim.append([son_is, a["ad"], _ay_sonra(a["ilkVade"], q), (a["tarih"], sira, q + 1), sira, x])
                isler[son_is]["kart"] = a["ad"]
            elif i == "kart_tahsilat":
                bagli[a["kayit"]] += para(a["tutar"])
                bagli_an[a["kayit"]] = sira
            elif i in ("iade", "hareket_sil"):
                kim = a["fatura"] if i == "iade" else a["hareket"]
                acik = dagit()
                bizim = sorted((j for j, d in enumerate(dilim) if d[0] == kim), key=lambda j: (dilim[j][1] is not None, dilim[j][2], dilim[j][3]))
                kes = isler[kim]["T"] * a["adet"] // isler[kim]["adet"] if i == "iade" else sum(dilim[j][5] for j in bizim)
                isler[kim]["kesilen"] = isler[kim].get("kesilen", 0) + (kes if i == "iade" else 0)
                isler[kim]["sil"] = isler[kim]["sil"] or i == "hareket_sil"
                for j in bizim:
                    y = min(kes, acik[j])
                    dilim[j][5] -= y
                    kes -= y
                if i == "hareket_sil":
                    kes = sum(dilim[j][5] for j in bizim) - sum(cikan[j] for j in bizim)
                if kes and i == "iade" and not any(x for j, x in acik.items() if dilim[j][0] != kim):
                    isler[kim]["avans"] = True
                if kes:
                    giren.append([sira, kes])
                    for j in bizim:
                        y = min(kes, dilim[j][5] - cikan[j])
                        cikan[j] += y
                        kes -= y
        acik = dagit()
        borc = sum(0 if x["sil"] else x["T"] - x.get("kesilen", 0) for x in isler.values())
        alinan = sum(para(a["tutar"]) for _s, i, a in olaylar if i in ("tahsilat", "kart_tahsilat"))
        r = out[c] = {"bakiye": borc - alinan, "gecikmis": sum(x for j, x in acik.items() if dilim[j][2] < sen["bugun"]), "kalan": {}, "tutar": {}, "dar": set()}
        for kim, x in isler.items():
            if x["kart"]:
                js = [j for j, d in enumerate(dilim) if d[1] == x["kart"]]
                r["kalan"][x["kart"]] = sum(acik[j] for j in js)
                r["tutar"][x["kart"]] = None if x["sil"] or x.get("avans") or any(d[0] == kim and d[1] is None and d[5] for d in dilim) else sum(dilim[j][5] - cikan[j] for j in js)
    return out


def ikiz55(sen):
    """Bakım 55 (§67 Y55-10) İKİZ: geri alınan işlem (silinip geri yüklenen borç / kart, iptal edilen iade) hiç yazılmamış eş senaryo."""
    A = sen["adimlar"]
    geri = {("hareket_geri_yukle", a["hareket"]) for a in A if a["islem"] == "hareket_geri_yukle"} | {("kart_geri_yukle", a["kart"]) for a in A if a["islem"] == "kart_geri_yukle"}
    iptal = {a["fatura"] for a in A if a["islem"] == "fatura_iptal"}
    out, silik = [], {}
    for j, a in enumerate(A):
        hedef = ("hareket_geri_yukle", a.get("hareket")) if a["islem"] in ("hareket_sil", "hareket_geri_yukle") else ("kart_geri_yukle", a.get("kart")) if a["islem"] in ("kart_sil", "kart_geri_yukle") else None
        if a["islem"] == "kontrol" and a["id"] != "k4" or a["islem"] == "fatura_iptal" or (a["islem"] == "iade" and a["ad"] in iptal):
            continue
        if hedef in geri:
            # aynı kayıt birden çok kez silinmiş olabilir: yalnız SON silme geri yüklenmemişse kalır
            son = max(q for q, x in enumerate(A) if x["islem"] in ("hareket_sil", "kart_sil") and (x.get("hareket") or x.get("kart")) == hedef[1])
            yuk = max(q for q, x in enumerate(A) if x["islem"] == hedef[0] and (x.get("hareket") or x.get("kart")) == hedef[1])
            if not (j == son and yuk < son):
                continue
        out.append(a)
    return dict(sen, adimlar=out)


def saf_kart54(sen, son):
    """Bakım 54 (§66 Y54-6): kısmen bölünmüş kartların SAF hesabı — yalnız senaryo adımlarından, model.py'nin hiçbir işlevi kullanılmaz (kuruş çevirme dışında). Bölünmemiş kısım, kartın taşıdığı
    borcun gününde tek taksittir. Her cari için (son adıma kadar): {"kalan": {kart: kuruş}, "odenen": {kart: [bölünmemiş, taksitler]}, "gecikmis", "stok": faturasız iade var mı, "bakiye"}."""
    cariler, kart_carisi, fatura = {}, {}, {}

    def dagit(c):
        """Kart kalemlerinin kalanı: önce karttan alınan para kendi kartına, sonra cariden alınan (ve kartını aşan) para bütün kartlara; ikisi de vadesi ilk gelenden."""
        kalan = {(no, i): t for no, k in c["kart"].items() for i, (_v, t) in enumerate(k["kalem"])}
        havuz = c["para"]
        for no, k in c["kart"].items():
            p = k["para"]
            for i in sorted(range(len(k["kalem"])), key=lambda i_: (k["kalem"][i_][0], i_)):
                x = min(p, kalan[(no, i)])
                kalan[(no, i)] -= x
                p -= x
            havuz += p
        for no, i in sorted(kalan, key=lambda a: (c["kart"][a[0]]["kalem"][a[1]][0], c["kart"][a[0]]["sira"], a[1])):
            x = min(havuz, kalan[(no, i)])
            kalan[(no, i)] -= x
            havuz -= x
        return kalan

    for a in sen["adimlar"][:son]:
        i, t = a["islem"], M.kurus(a["tutar"]) if "tutar" in a else 0
        if i == "cari_ac":
            cariler[a["ad"]] = {"kart": {}, "para": 0, "is": None, "bakiye": 0, "stok": False}
            continue
        c = cariler.get(a.get("cari"))
        if i in ("fatura", "borc"):
            c["is"], c["bakiye"] = (a.get("ad"), a["tarih"]), c["bakiye"] + t
            if i == "fatura":
                fatura[a["ad"]] = {"cari": a["cari"], "birim": t // a["adet"], "kart": None}
        elif i == "kart_ac":
            bol = M.kurus(a["taksitli"]) if "taksitli" in a else t
            n = a["taksit"]
            pay = [bol // n] * (n - 1) + [bol - bol // n * (n - 1)] if bol else []
            kalem = [(c["is"][1], t - bol)] + [(_ay_sonra(a["ilkVade"], j), x) for j, x in enumerate(pay)]
            c["kart"][a["ad"]] = {"kalem": kalem, "para": 0, "sira": len(c["kart"]), "p": bol < t}
            kart_carisi[a["ad"]] = c
            if c["is"][0]:
                fatura[c["is"][0]]["kart"] = a["ad"]
        elif i == "kart_tahsilat":
            c = kart_carisi[a["kayit"]]
            c["kart"][a["kayit"]]["para"] += t
            c["bakiye"] -= t
        elif i == "tahsilat":
            c["para"] += t
            c["bakiye"] -= t
            c["sonPara"] = (a["id"], t)
        elif i == "hareket_sil":
            c = next(x for x in cariler.values() if x.get("sonPara", ("",))[0] == a["hareket"])
            c["para"] -= c["sonPara"][1]
            c["bakiye"] += c["sonPara"][1]
        elif i == "stok_iade":
            c["stok"], c["bakiye"] = True, c["bakiye"] - t
        elif i == "iade":
            f = fatura[a["fatura"]]
            c, kes = cariler[f["cari"]], f["birim"] * a["adet"]
            c["bakiye"] -= kes
            kalan, k = dagit(c), c["kart"][f["kart"]]
            for j in sorted(range(len(k["kalem"])), key=lambda j_: (k["kalem"][j_][0], j_)):
                x = min(kes, kalan[(f["kart"], j)])
                k["kalem"][j] = (k["kalem"][j][0], k["kalem"][j][1] - x)
                kes -= x
    for c in cariler.values():
        kalan = dagit(c)
        c["kalan"] = {no: sum(kalan[(no, i)] for i in range(len(k["kalem"]))) for no, k in c["kart"].items()}
        c["odenen"] = {no: [k["kalem"][i][1] - kalan[(no, i)] for i in range(len(k["kalem"]))] for no, k in c["kart"].items()}
        c["sifir"] = {no: any(x[1] == 0 for x in k["kalem"][0 if k["p"] else 1:]) for no, k in c["kart"].items()}
        c["gecikmis"] = sum(x for (no, i), x in kalan.items() if c["kart"][no]["kalem"][i][0] < sen["bugun"])
    return cariler


def main():
    gecen, kalan, satirlar = 0, 0, []

    def denetle(ad, ok, ayrinti=""):
        nonlocal gecen, kalan
        if ok:
            gecen += 1
        else:
            kalan += 1
            satirlar.append("  ✗ %s %s" % (ad, ayrinti))

    d = os.path.join(BURASI, "senaryolar")
    elle = [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.endswith(".json")]
    v3 = [p for p in elle if yukle(p).get("dil") == M.DIL]
    # 1. elle tablolar
    tabanlar = {}
    for p in v3:
        sen = yukle(p)
        ad = os.path.basename(p)
        try:
            _m, out = calistir(sen)
        except SystemExit as e:
            denetle("%s çalıştı" % ad, False, str(e))
            continue
        tabanlar[p] = out
        for k, b in (sen.get("elleBeklenen") or {}).items():
            g = out.get(k, {}).get("b", "ANAHTAR YOK")
            denetle("%s %s" % (ad, k), g == b, "elle %s · kâhin %s" % (json.dumps(b, ensure_ascii=False), json.dumps(g, ensure_ascii=False)))
        for k in sen.get("elleYok") or []:
            denetle("%s %s yok (tanımsız — kâhin kurmaz)" % (ad, k), k not in out, json.dumps(out.get(k), ensure_ascii=False))
        for parca in sen.get("elleBelirsiz") or []:
            # bakım 4: kâhinin sustuğu durum `belirsiz`'e yazılmış olmalı (sessizce atlanmaz) — parça listesinin HEPSİ aynı kayıtta geçer
            parcalar = parca if isinstance(parca, list) else [parca]
            denetle("%s belirsiz: %s" % (ad, " + ".join(parcalar)), any(all(x in b for x in parcalar) for b in _m.son_belirsiz), json.dumps(_m.son_belirsiz, ensure_ascii=False)[:300])
        for k, alanlar in (sen.get("elleCatal") or {}).items():
            g = out.get(k, {}).get("b")
            dallar = g.get("catal") if isinstance(g, dict) else None
            ok = isinstance(dallar, list) and len(dallar) >= 2
            if ok:
                for alan, beklenen in alanlar.items():
                    degerler = [x.get(alan) for x in dallar]
                    ok = ok and (sorted(degerler) == sorted(beklenen) if isinstance(beklenen, list) else all(x == beklenen for x in degerler))
            denetle("%s %s ÇATAL" % (ad, k), ok, json.dumps(g, ensure_ascii=False)[:300])
        sk4 = [k for k, v in out.items() if "ÇATAL SK-4" in v.get("k", "")]
        denetle("%s SK-4 ÇATAL yok (S68 = A)" % ad, not sk4, ",".join(sk4[:5]))
        sk5 = [k for k, v in out.items() if "ÇATAL SK-5" in v.get("k", "")]
        denetle("%s SK-5 ÇATAL yok (S69 = A)" % ad, not sk5, ",".join(sk5[:5]))
        # bakım 6 (§18 Y6-1): S102–S105 = A — SK-9 … SK-12 okuma ayrışması ve SK-13 belge susması kalmadı (yalnız SK-14 … SK-17 ve Y5-7 / tanım alanı)
        eski_sk = [b for b in _m.son_belirsiz if "SK-9 … SK-12" in b or "(SK-13;" in b]
        denetle("%s SK-9 … SK-13 susması yok (S102–S105 A, S99 A)" % ad, not eski_sk, json.dumps(eski_sk[:2], ensure_ascii=False))
    # 2. mutantlar 200–223 (… bakım 20: 313–316)
    SUSMA_MUTANTLARI = {316, 324, 353, 357, 361, 364, 366, 375, 406, 410, 415, 420, 425, 445, 446, 447, 520, 521, 529, 568, 569}  # bakım 56 (§68): 568 (S-258-123 = C) ve 569 (S-258-78 = A) SUS kuralı  # bakım 51 (§63): 529 SUS kuralı, 519 artık DEĞERLE  # bakım 50 (§62): 519–521 SUS kuralı  # bakım 42 (§54): 479 / 480 KALKTI (KS41-3 = A, KS41-1 = B ile kural oldu)  # bakım 41 (§53): 479 (Y41-6 — 1.6 kendi kart Toplam) ve 480 (Y41-4 — KS41-1) SUS kuralı; 458 KALKTI (KS39-1 = A ile kural oldu — mutant 477 DEĞERLE), 468 KALKTI (S-DKUD4586E-1 → A ile kural oldu — mutant 470 DEĞERLE) · bakım 40 (§52): 468 (Y40-6 — S-DKUD4586E-1 sınıfı) SUS kuralı; 444 KALKTI (Y35-13 (b) SUS KS35-1 = A + S-UD4586-3 = A ile kural oldu) · bakım 39 (§51): 458 (Y39-2 (c) — KS39-1) SUS kuralı; 454 KALKTI (Y38-1 (b) SUS KS38-2 = B ile kural oldu) · bakım 38 (§50): 454 (Y38-1 (b)) SUS kuralıydı · bakım 35 (§47): 444 (S-KLDK-2 (b)), 445 (SK-63 aktar özeti), 446 (Y35-9), 447 (Y35-10 (c)) SUS kuralı · bakım 34 (§46): 413 / 414 artık DEĞERLE (S-M2T2-1 / S-M2T2-2 B), 420 (SK-64) ve 425 (SK-65) SUS kuralı · bakım 33 (§45): 410 (S-DKM2-3), 413 (SK-62), 414 (SK-61), 415 (SK-63) SUS kuralı · bakım 32 (§44 Y32-1): 395 artık DEĞERLE (SK-56 B) · bakım 31 (§43 — SK-56): 395 SUS kuralıydı · bakım 30 (§42 — SK-55): 375 da SUS kuralı · bakım 29 (§41 — SK-54 / S265): 364 / 366 da SUS kuralı · bakım 20 (§31 C10x) / bakım 21b (§33 C10z) / bakım 26 (§38 — SK-47; 347 KALDIRILDI — S243 = A ile kural oldu) / bakım 27 (§39 — SK-51; 351 / 354 S249 / S251 ile DEĞERLE) / bakım 28 (§40 — S254): SUS kuralını değere çeviren mutant — `elleYok` / `elleBelirsiz` ile yakalanır
    for n, ad in M.MUTASYONLAR.items():
        if n < 200:
            continue
        if n >= 219:
            # bakım 3: değerle — çökmeden, elle hesaplanmış bir beklenen kırmızıya döner
            degerle = []
            for p in v3:
                sen = yukle(p)
                if p not in tabanlar or not sen.get("elleBeklenen"):
                    continue
                try:
                    _m, out = calistir(sen, n)
                except Exception as e:  # noqa: BLE001 — çökme değerle yakalama sayılmaz
                    denetle("mutasyon %d çökmedi (%s)" % (n, os.path.basename(p)), False, repr(e)[:200])
                    continue
                kirmizi = [k for k, b in sen["elleBeklenen"].items() if out.get(k, {}).get("b", "ANAHTAR YOK") != b]
                if n in SUSMA_MUTANTLARI:
                    # bakım 20 (§31 C10x): SUS kuralının mutantı değeri yazar — elle tablonun `elleYok` / `elleBelirsiz` satırı kırmızıya döner (elle tablo yine kırmızı)
                    kirmizi += [k for k in (sen.get("elleYok") or []) if k in out]
                    kirmizi += ["belirsiz:" + "+".join(x if isinstance(x, list) else [x]) for x in (sen.get("elleBelirsiz") or [])
                                if not any(all(y in bb for y in (x if isinstance(x, list) else [x])) for bb in _m.son_belirsiz)]
                if kirmizi:
                    degerle.append("%s:%s" % (os.path.basename(p), kirmizi[0]))
            denetle("mutasyon %d DEĞERLE yakalandı (elle tablo)" % n, bool(degerle), ad)
            print("  mutasyon %d (%s): %s" % (n, ad, ("DEĞERLE YAKALANDI (%d elle senaryo; ilk: %s)" % (len(degerle), degerle[0])) if degerle else "YAKALANMADI"))
            continue
        yakalayan = []
        for p in v3:
            if p not in tabanlar:
                continue
            try:
                _m, out = calistir(yukle(p), n)
                fark = {k: v["b"] for k, v in out.items()} != {k: v["b"] for k, v in tabanlar[p].items()}
            except Exception:
                fark = True
            if fark:
                yakalayan.append(os.path.basename(p))
            if len(yakalayan) >= 3:
                break
        denetle("mutasyon %d yakalandı" % n, bool(yakalayan), ad)
        print("  mutasyon %d (%s): %s" % (n, ad, ("YAKALANDI (%s)" % ", ".join(yakalayan)) if yakalayan else "YAKALANMADI"))
    # 3. + 4. çapraz denetim (saf simülasyon) ve tarih sıralı alanda 2.4.9 eşitliği
    rastgele = []
    for tur in ("s1", "ux18"):
        for t in (1, 2, 3):
            r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", tur, "--tohum", str(t), "--islem", "60"], capture_output=True, check=True)
            rastgele.append(("rastgele-%s-%d" % (tur, t), json.loads(r.stdout)))
    capraz, esit249 = 0, 0
    for ad, sen in [(os.path.basename(p), yukle(p)) for p in v3] + rastgele:
        if sen.get("dil") != M.DIL and not ad.startswith("rastgele-ux18"):
            continue
        try:
            m, _ = calistir(sen)
            m249, _ = calistir(sen, 0, "2.4.9")
        except SystemExit:
            continue
        for cari, c in m.cariler.items():
            if c.get("silindi") or not basit(m, cari):
                continue
            beklenen = saf_tyk(m, cari, zincir=saf_zincir(sen["adimlar"]) if getattr(m, "kilit", "") else None)  # bakım 46: kilit zinciri (k46-01 — ilk basit zincirli cari)
            model_acik = dict(m.aciklar(cari))
            model_acik.update(m.kalanlar(cari))
            model_acik.update({k_: v_ for k_, v_ in m.tyk250(cari)["kuyruk"].items() if k_.startswith("kars:")})  # bakım 2 C14.3 kalemi
            for kad, v in beklenen.items():
                capraz += 1
                denetle("%s %s %s saf TYK" % (ad, cari, kad), model_acik.get(kad) == v, "saf %s · model %s" % (v, model_acik.get(kad)))
            vadesiz = not any(h["cari"] == cari and h.get("vade") for h in m.hareketler.values()) \
                and not any(e.get("karsiliksizCari") == cari for e in m.evraklar.values())  # C14.3 yalnız 2.5.0'da (2.4.9'da yok)
            if vadesiz:
                a249 = dict(m249.aciklar(cari))
                a249.update(m249.kalanlar(cari))
                for kad, v in beklenen.items():
                    esit249 += 1
                    denetle("%s %s %s 2.4.9 = 2.5.0 (vadesiz)" % (ad, cari, kad), a249.get(kad) == model_acik.get(kad),
                            "2.4.9 %s · 2.5.0 %s" % (a249.get(kad), model_acik.get(kad)))
    print("  çapraz denetim (saf TYK): %d kalem · tarih sıralı alanda 2.4.9 = 2.5.0: %d kalem" % (capraz, esit249))
    # 5. bakım 4 (§16): iki yönlü tek kuyruk — saf simülasyon ↔ model (net250), tek yönde = kendi tarafının kuyruğu, gecikmiş değişmezleri
    rastgele4 = list(rastgele)
    for t in (4, 5, 6, 7, 8):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "s1", "--tohum", str(t), "--islem", "60"], capture_output=True, check=True)
        rastgele4.append(("rastgele-s1-%d" % t, json.loads(r.stdout)))
    say = {"net": 0, "tek": 0, "avans": 0, "gecikmis": 0, "ii": 0, "ayrisan": 0, "disarida": 0, "s98": 0, "taksit": 0, "belge": 0}
    for ad, sen in [(os.path.basename(p), yukle(p)) for p in v3] + rastgele4:
        if sen.get("dil") != M.DIL:
            continue
        # son durum + her kontrol anı: kontrol adımlarında modelin o andaki durumu denetlenir (zaman içinde değişen kuyruk)
        adimlar = sen["adimlar"]
        kesimler = [i + 1 for i, a in enumerate(adimlar) if a["islem"] == "kontrol"][-3:] or [len(adimlar)]
        for kesim in kesimler:
            try:
                m, _ = calistir(dict(sen, adimlar=adimlar[:kesim]))
            except SystemExit:
                continue
            for cari, c in m.cariler.items():
                if c.get("silindi"):
                    continue
                nd = m.net_durum(cari)
                yalin = m._net_uygun(cari)[0]
                if nd[0] == "tanimsiz":
                    say["ayrisan" if yalin else "disarida"] += 1
                if yalin:
                    N = m.net250(cari)
                    if N["birlik"]:
                        # (ii) net kuyrukta Σ açık borç yönlü − Σ açık alacak yönlü = bakiye; iki yön birlikte açık kalmaz
                        b_acik = sum(r["kalan"] for r in N["satirlar"] if r["yon"] == "B")
                        a_acik = sum(r["kalan"] for r in N["satirlar"] if r["yon"] == "A")
                        say["ii"] += 1
                        denetle("%s@%d %s net kuyruk (ii) Σ açık = bakiye, tek yön açık" % (ad, kesim, cari), b_acik - a_acik == m.bakiye(cari) and min(b_acik, a_acik) == 0,
                                "borç yönlü %s · alacak yönlü %s · bakiye %s" % (b_acik, a_acik, m.bakiye(cari)))
                    if N["birlik"] and yalin_saf(m, cari):
                        saf_kalan, saf_avans, saf_bakiye, _b = saf_net(m, cari, zincir=saf_zincir(adimlar[:kesim]) if getattr(m, "kilit", "") else None)  # bakım 46: kilit zinciri
                        denetle("%s@%d %s saf net bakiye" % (ad, kesim, cari), saf_bakiye == m.bakiye(cari), "saf %s · model %s" % (saf_bakiye, m.bakiye(cari)))
                        for kad, v in saf_kalan.items():
                            say["net" if nd[0] == "net" else "tek"] += 1
                            say["taksit"] += "#" in kad
                            denetle("%s@%d %s %s saf net (iki yönlü tek kuyruk)" % (ad, kesim, cari, kad), N["kalan"].get(kad) == v, "saf %s · model %s" % (v, N["kalan"].get(kad)))
                        say["avans"] += 1
                        denetle("%s@%d %s saf net verilen avans satırları" % (ad, kesim, cari), N["avans"] == saf_avans, "saf %s · model %s" % (saf_avans, N["avans"]))
                        if not m.belge_tanimsiz(cari):
                            # bakım 6 Y6-2 / Y6-3 [S99 A; SK-13]: faturanın belge durumu = verilen avansı kalem sayan tek kuyruk, iki kalem netleşmeden (taksitli: taksitlerinin toplamı)
                            _k, _a, _t, saf_belge = saf_net(m, cari, netles=False)
                            mb = m.belge250(cari)
                            for f, v in saf_belge.items():
                                say["belge"] += 1
                                denetle("%s@%d %s %s saf belge durumu (S99 A)" % (ad, kesim, cari, f), mb.get(f) == v, "saf %s · model %s" % (v, mb.get(f)))
                    if N["birlik"] and nd[0] == "net" and nd[1].get("kaynak") == "S98":
                        say["s98"] += 1  # bakım 5: karşı yönlü kalemsiz yalın caride S98 (verilen avans kalem) kendi tarafının kuyruğundan ayrıştı
                    if N["birlik"] and nd[0] == "tek":
                        # karşı yönlü kalemi olmayan yalın caride iki yönlü kuyruk = kendi tarafının kuyruğu (§13–§15 değişmedi)
                        taraf = dict(m.kuyruk(cari))
                        taraf.update(m.kuyruk_borc(cari))
                        taraf.update({k_: v_ for k_, v_ in m.tyk250(cari)["kuyruk"].items() if k_.startswith("kars:")})
                        # bakım 6 (S99 A): taksitli faturanın taksitleri kendi tarafının kuyruğunda da "<fatura>#<n>" adıyla
                        taraf.update({k_: v_ for k_, v_ in m.tyk250(cari)["kuyruk"].items() if k_.split("#")[0] in m.faturalar})
                        taraf.update({k_: v_ for k_, v_ in m.tyk250(cari)["kuyruk"].items() if k_.startswith("artis:")})  # bakım 25 (§37 Y25-6): taksitli faturanın Düzenle artışı
                        for kad, v in N["kalan"].items():
                            say["tek"] += 1
                            denetle("%s@%d %s %s tek yönde net = kendi tarafı" % (ad, kesim, cari, kad), taraf.get(kad) == v, "kendi tarafı %s · net %s" % (taraf.get(kad), v))
                if not m.tyk250(cari)["neden"] and not any(sp["cari"] == cari for sp in m.supheliler.values()):
                    g = m.gecikmis250(cari)
                    if g is not None:
                        say["gecikmis"] += 1
                        denetle("%s@%d %s gecikmiş (i) 0 ≤ gecikmiş ≤ max(0, bakiye)" % (ad, kesim, cari), 0 <= g <= max(0, m.bakiye(cari)), "gecikmiş %s · bakiye %s" % (g, m.bakiye(cari)))
    print("  bakım 4 + 5 + 6 çapraz denetim: saf net %d kalem (karşı yönlü kalemli caride) + %d kalem (tek yönde; %d taksit) · saf belge durumu %d fatura · avans %d cari · (ii) %d cari ·"
          " gecikmiş (i) %d cari · susulan: okuma ayrışan (SK-17) %d, tanım alanı dışı %d · S98 ile kendi tarafından ayrışan %d cari"
          % (say["net"], say["tek"], say["taksit"], say["belge"], say["avans"], say["ii"], say["gecikmis"], say["ayrisan"], say["disarida"], say["s98"]))
    denetle("bakım 4 çapraz denetim boş değil (karşı yönlü kalemli caride saf net kalemi var)", say["net"] > 0 and say["tek"] > 0 and say["gecikmis"] > 0, json.dumps(say))
    # 8. bakım 7 (§19 Y7-1, G1): elle senaryolarda seriden numara alan belgeler (satış faturası — taslak dahil — ve iade) senaryo içinde tarih sırasıyla (eşit / artan); tarih yoksa `bugun`
    seri_say = 0
    for p in elle:
        sen = yukle(p)
        en_buyuk, ihlal = None, []
        for a in sen["adimlar"]:
            if a["islem"] == "iade" or (a["islem"] == "fatura" and a.get("tur", "satis") != "alis"):
                t = a.get("tarih") or sen["bugun"]
                seri_say += 1
                if en_buyuk is not None and t < en_buyuk:
                    ihlal.append("%s %s < %s" % (a["id"], t, en_buyuk))
                en_buyuk = t if en_buyuk is None or t > en_buyuk else en_buyuk
        denetle("%s G1 seriden numara alan belgeler tarih sırasıyla" % os.path.basename(p), not ihlal, "; ".join(ihlal))
    print("  G1 (bakım 7): %d elle senaryo, %d seriden numara alan belge adımı tarih sırasıyla denetlendi" % (len(elle), seri_say))
    # 9. bakım 7 (§19 Y7-3): elle Mevcut Borç kartının reddi yalnız 2.5.0'da; 2.4.9'da aynı senaryo kartı kabul eder (≤ 2.4.9 AYNEN)
    for p in v3:
        sen = yukle(p)
        ret250 = [k for k, v in tabanlar.get(p, {}).items() if k.startswith("adim:") and k.endswith(":durum") and v["b"] == "ret" and v["e"] == "BAŞ MİMAR" and "C19 Y7-3" in v["k"]]
        if ret250:
            _m249, out249 = calistir(sen, 0, "2.4.9")
            denetle("%s Y7-3 reddi yalnız 2.5.0'da (2.4.9 kabul)" % os.path.basename(p), all(out249.get(k, {}).get("b") == "ok" for k in ret250), ",".join(ret250))
    # 10. bakım 30 (§42 Y30-3; girdi §3 madde 13): rastgele M2 dizileri (tohum 1–3 × 120) — HER adımdan sonra S270 değişmezi saf hesapla (model.py'nin sınır işlevinden ayrı):
    #     her şüpheli kaydın sondaki kalanı ≥ 0 (Σ Değersiz ≤ alınan − kayda düşen tahsilat); kabul edilen her Değersiz'den sonra carinin bakiyesi ≥ 0.
    m2_say = 0
    for t in (1, 2, 3):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "m2", "--tohum", str(t), "--islem", "120"], capture_output=True, check=True)
        sen = json.loads(r.stdout)
        adim = [a for a in sen["adimlar"] if a["islem"] != "kontrol"]
        for i in range(len(adim)):
            if adim[i]["islem"] == "cari_ac":
                continue
            m, out = calistir(dict(sen, adimlar=adim[:i + 1]))
            for n, v in m2_degismez(m).items():
                m2_say += 1
                denetle("rastgele-m2-%d adım %s kayıt %s Σ Değersiz ≤ alınan − düşen" % (t, adim[i]["id"], n), v >= 0, "sondaki kalan %d" % v)
            if adim[i]["islem"] == "degersiz" and out.get("adim:%s:durum" % adim[i]["id"], {}).get("b") == "ok":
                c = m.supheliler[adim[i]["supheli"]]["cari"]
                m2_say += 1
                denetle("rastgele-m2-%d adım %s Değersiz bakiyeyi eksiye düşürmez" % (t, adim[i]["id"]), m.bakiye(c) >= 0, "bakiye %d" % m.bakiye(c))
    print("  M2 (bakım 30): rastgele m2 tohum 1–3 × 120 — %d değişmez denetimi" % m2_say)
    # 11. bakım 31 (§43 Y31-1 … Y31-12; girdi §3 değişmezleri): hatırlatma kontrolü olan her senaryoda (elle d63–d65 + rastgele c5c tohum 1–5 × 120) — elenmeyen her alıcıda {{4}} = Gecikmiş Borç > 0,
    #     {{4}} ≤ net borç, {{3}} < bugün, tedarikçi hiçbir yoldan alıcı değil, şüpheli kaydı açık / söz süren cari yalnız elle eklenince alıcı (SAF denetim: kayıt kalanları ve açık sözlü kalemler model.py'nin
    #     hatırlatma işlevinden ayrı okunur), silinmiş cari "Cari Silinmiş", önizleme sayıları kişi sayısıyla tutarlı.
    c5c_say = 0
    c5c_sen = [(os.path.basename(p), yukle(p)) for p in v3 if any(a.get("hatirlatma") is not None for a in yukle(p)["adimlar"])]
    for t in (1, 2, 3, 4, 5):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "c5c", "--tohum", str(t), "--islem", "120"], capture_output=True, check=True)
        c5c_sen.append(("rastgele-c5c-%d" % t, json.loads(r.stdout)))
    for ad, sen in c5c_sen:
        adimlar = sen["adimlar"]
        for i, a in enumerate(adimlar):
            if a["islem"] != "kontrol" or a.get("hatirlatma") is None:
                continue
            m, out = calistir(dict(sen, adimlar=adimlar[:i + 1]))
            k, h = a["id"], a["hatirlatma"]
            kisiler = list(dict.fromkeys(list(h.get("secim") or []) + list(h.get("elle") or [])))
            elle = set(h.get("elle") or ())
            g_say, yazilan = 0, 0
            for c in kisiler:
                gk = "%s:hatirlatma:%s:gider" % (k, c)
                if gk not in out:
                    continue
                yazilan += 1
                gider = out[gk]["b"]
                cc = m.cariler[c]
                c5c_say += 1
                denetle("%s %s %s tedarikçi alıcı değil" % (ad, k, c), not (gider and cc.get("tur") == "tedarikci"), "")
                if cc.get("silindi"):
                    c5c_say += 1
                    denetle("%s %s %s silinmiş → Cari Silinmiş" % (ad, k, c), out.get("%s:hatirlatma:%s:neden" % (k, c), {}).get("b") == "Cari Silinmiş", "")
                if not gider:
                    continue
                g_say += 1
                tut = out.get("%s:hatirlatma:%s:tutar" % (k, c), {}).get("b")
                gec = out.get("%s:cari:%s:gecikmis" % (k, c), {}).get("b")
                vade = out.get("%s:hatirlatma:%s:vade" % (k, c), {}).get("b")
                c5c_say += 4
                # bakım 49 (§61 Y49-4) [KULLANICI 1.4 A]: Diğer türünde karşılığı yazılmamış ödeme çıkar — fark en çok carinin etkin ödemeleri kadar (SAF); ödemesi yoksa ve Müşteri'de TAM eşitlik
                pay = (sum(o["tutar"] for o in m.odemeler.values() if o["aktif"] and o["cari"] == c) + sum(e["tutar"] for e in m.evraklar.values() if e["durum"] == "ciro" and e["ciroCari"] == c)
                       if cc.get("tur") == "diger" else 0)
                denetle("%s %s %s {{4}} = Gecikmiş Borç > 0 (Diğer'de ödemesi çıkmış)" % (ad, k, c), tut is not None and gec is not None and 0 < tut <= gec <= tut + pay, "tutar %s · gecikmiş %s · ödeme %s" % (tut, gec, pay))
                denetle("%s %s %s {{4}} ≤ net borç" % (ad, k, c), tut is not None and tut <= max(0, m.bakiye(c)), "tutar %s · bakiye %s" % (tut, m.bakiye(c)))
                denetle("%s %s %s {{3}} < bugün" % (ad, k, c), isinstance(vade, str) and vade < m.bugun, str(vade))
                # SAF: şüpheli kaydı açık (kayıt kalanı > 0) ya da açık borç yönlü kalemde süren söz (Beklenen ≥ bugün) → yalnız elle eklenince alıcı
                supheli = any(v > 0 for v in m.supheli_durum(c).values())
                kal = m.kalanlar(c)
                soz = any(hh["cari"] == c and hh["aktif"] and hh["tur"] in ("borc", "acilis") and hh.get("yon", "borc") == "borc" and (hh.get("beklenen") or "") >= m.bugun
                          and kal.get(hn, hh["tutar"]) > 0 for hn, hh in m.hareketler.items())
                denetle("%s %s %s şüpheli / söz süren yalnız elle" % (ad, k, c), c in elle or not (supheli or soz), "şüpheli %s · söz %s" % (supheli, soz))
            gk = "%s:hatirlatma:giden" % k
            if gk in out:
                c5c_say += 2
                toplam_el = sum(v["b"] for x, v in out.items() if x.startswith("%s:hatirlatma:elenen:" % k))
                denetle("%s %s sayılar: giden + elenen = kişi" % (ad, k), out[gk]["b"] + toplam_el == len(kisiler) and yazilan == len(kisiler) and out[gk]["b"] == g_say,
                        "giden %s · elenen %s · kişi %d · yazılan %d" % (out[gk]["b"], toplam_el, len(kisiler), yazilan))
                denetle("%s %s bilgi satırları ≤ giden" % (ad, k), out["%s:hatirlatma:bilgi:vadesiz" % k]["b"] <= out[gk]["b"] and out["%s:hatirlatma:bilgi:yeni" % k]["b"] <= out[gk]["b"], "")
    print("  C5C (bakım 31): %d senaryo (elle + rastgele c5c tohum 1–5 × 120) — %d değişmez denetimi" % (len(c5c_sen), c5c_say))
    denetle("bakım 31 değişmez denetimi boş değil", c5c_say > 100, str(c5c_say))
    # 12. bakım 32 (§44 Y32-4 (c); girdi §4 değişmezleri): kilit + kilitten sonraki bağ — elle d66 + rastgele m28 tohum 1–5 × 120. (a) kilitli dönemdeki her kalemin L itibarıyla kalanı
    #     kilitten SONRAKİ adımlardan bağımsız: tam senaryonun L günü sonu görüntüsü (model, k1 anında) = senaryonun yalnız kilit adımına kadarki kısmının son kuyruğu (model); (b) SAF çapraz denetim
    #     (saf_tyk — model.py'den ayrı, kilit sınırlı) basit carilerde k1 / k2 / k3 anında; (c) kalemler toplamı = bakiye (yazıldıysa `acikEsitBakiye` doğru); (d) kilit yeniden konunca (k3) k1 ile aynı.
    m28_say = 0
    m28_sen = [(os.path.basename(p), yukle(p)) for p in v3 if any(a["islem"] == "donem_kilitle" and a.get("tarih") for a in yukle(p)["adimlar"])
               and any(a.get("id") == "k1" for a in yukle(p)["adimlar"]) and ("m28" in os.path.basename(p) or "mahsup" in os.path.basename(p) or "kilit-ileri" in os.path.basename(p))]  # bakım 33: d71 (Mahsup Et + kilit) · bakım 34: d75 (kilit zinciri)
    for t in (1, 2, 3, 4, 5):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "m28", "--tohum", str(t), "--islem", "120"], capture_output=True, check=True)
        m28_sen.append(("rastgele-m28-%d" % t, json.loads(r.stdout)))
    for ad, sen in m28_sen:
        A = sen["adimlar"]
        i_k = next(i for i, a in enumerate(A) if a["islem"] == "donem_kilitle" and a.get("tarih"))
        i_1 = next(i for i, a in enumerate(A) if a.get("id") == "k1")
        # kilit anı: kilit adımına kadarki adımlar, tarihi > L olanlar HARİÇ (kilitten önce yazılmış > L bağ — d66 H — kilit anında "sonraki bağ"dır)
        mo, _ = calistir(dict(sen, adimlar=[a for a in A[:i_k + 1] if not (a.get("tarih") or "") > A[i_k]["tarih"]]))
        mt, out1 = calistir(dict(sen, adimlar=A[:i_1 + 1]))
        for c in mt.cariler:
            if mt.cariler[c].get("silindi"):
                continue
            mo._onbellek, mt._onbellek = {}, {}
            to, tt = mo.tyk250(c), mt.tyk250(c)
            if to["neden"] or tt["neden"] or tt.get("kesim") is None or any(x[1] == c and x[2].startswith("Y35") for x in mt.sus_dkm):
                continue  # bakım 35: Y35-9 / Y35-10 (c) iki dünya SUS'u olan cari de (ör. kilitli dönemdeki POS tahsilatının > L iadesi)
            # > L bağların hedefleri ve tutarları (modelin durumundan, kuralından değil): faturaya bağlı tahsilat / evrak, iade (asıl fatura), kart tahsilatı (kartın bütün taksitleri)
            Lk = A[i_k]["tarih"]
            hedef_bag = defaultdict(int)
            for t_ in mt.tahsilatlar.values():
                if t_["cari"] == c and t_["aktif"] and t_["tarih"] > Lk:
                    if t_.get("kart"):
                        hedef_bag["kart:%s#" % t_["kart"]] += t_["tutar"]
                    elif t_.get("fatura"):
                        hedef_bag[t_["fatura"]] += t_["tutar"]
            for e_ in mt.evraklar.values():
                if e_["cari"] == c and e_.get("fatura") and e_["tarih"] > Lk and e_["durum"] not in ("silindi", "karsiliksiz"):
                    hedef_bag[e_["fatura"]] += e_["tutar"]
            for f_ in mt.faturalar.values():
                if f_["cari"] == c and f_["tur"] == "iade" and f_["durum"] == "kesildi" and f_["tarih"] > Lk and f_.get("asil"):
                    hedef_bag[f_["asil"]] += f_["tutar"]
                    p_ = f_.get("s234")
                    if isinstance(p_, dict) and p_.get("tur") == "kart":
                        # bakım 33 (§45 Y33-6 (b)): > L iadenin S234 küçülmesi kartın taksit tutarını düşürür (2B-S3 = A — bağ değil, kartın kendisi küçülür) — o kadar azalma beklenir
                        hedef_bag["kart:%s#" % p_["no"]] += p_["kucul"]
            for kad, v in tt["kesim"].items():
                o_ = to["kuyruk"].get(kad)
                bag_ = hedef_bag.get(kad, 0) + sum(x for h_, x in hedef_bag.items() if h_.endswith("#") and kad.startswith(h_))
                m28_say += 1
                if bag_ == 0:
                    # > L bağın hedefi olmayan kilitli dönem kalemi: L günü sonundaki kalanı kilitten sonraki adımlarla AYNI (bağ, bağsız kapanışı kaydırmaz)
                    denetle("%s %s %s L itibarıyla kalan kilitten sonraki adımlardan bağımsız" % (ad, c, kad), o_ == v, "kilit anı %s · tam senaryonun L günü %s" % (o_, v))
                else:
                    # > L bağın hedefi: tam senaryodaki L günü kalanı = kilit anı kalanı − bağın (zamandan bağımsız, öne alınmış) payı; pay ≤ bağların tutarı, kalan ≥ 0
                    denetle("%s %s %s hedefin L itibarıyla açığı yalnız > L bağ kadar azalır" % (ad, c, kad), o_ is not None and 0 <= v <= o_ and o_ - v <= bag_,
                            "kilit anı %s · tam senaryonun L günü %s · > L bağ %d" % (o_, v, bag_))
        for kk in [x for x in ("k1", "k2", "k3") if any(a.get("id") == x for a in A)]:
            i_k_ = next(i for i, a in enumerate(A) if a.get("id") == kk)
            m_, o_ = calistir(dict(sen, adimlar=A[:i_k_ + 1]))
            for c in m_.cariler:
                x_ = o_.get("%s:cari:%s:acikEsitBakiye" % (kk, c))
                if x_ is not None:
                    m28_say += 1
                    denetle("%s %s %s kalemler toplamı = bakiye" % (ad, kk, c), x_["b"] is True, json.dumps(x_["b"]))
                if c in m_.cariler and not m_.cariler[c].get("silindi") and basit(m_, c) and not m_.tyk250(c)["neden"]:
                    bek = saf_tyk(m_, c, zincir=saf_zincir(A[:i_k_ + 1]))  # bakım 34: saf zincir (adımlardan)
                    ma = dict(m_.aciklar(c))
                    ma.update(m_.kalanlar(c))
                    for kad, v in bek.items():
                        m28_say += 1
                        denetle("%s %s %s %s saf TYK (kilit sınırlı)" % (ad, kk, c, kad), ma.get(kad) == v, "saf %s · model %s" % (v, ma.get(kad)))
            if kk == "k3" and saf_zincir(A[:i_k_ + 1]) == saf_zincir(A[:i_1 + 1]):  # bakım 34: (d) yalnız aynı kilit yeniden konunca (d75'te k3 GERİ alınmış kilit)
                o1 = {x.split(":", 1)[1]: v["b"] for x, v in out1.items() if x.startswith("k1:") and ":hatirlatma:" not in x}
                o3 = {x.split(":", 1)[1]: v["b"] for x, v in o_.items() if x.startswith("k3:")}
                ortak = set(o1) & set(o3)
                m28_say += 1
                denetle("%s k3 (kilit yeniden) = k1" % ad, all(o1[x] == o3[x] for x in ortak) and len(ortak) > 0, ",".join(sorted(x for x in ortak if o1[x] != o3[x])[:5]))
        # (e) bakım 34 (§46 Y34-6 (ç)) İLERİ kilit değişmezi: kilit varken her kontrolün önüne kilidi bütün adımlardan sonraya (senaryonun bugünü) İLERİ alan adım konunca o kontrolün iki dünyada
        #     yazılan her denetimi aynı ("kilidi ileri almak gevşetmemeli"); bakım 33'ün kâhininde (S-T4-1-K-İ B) bağ ≤ yeni kilit olur ve madde 24'e döner
        for kk in [x for x in ("k1", "k3") if any(a.get("id") == x for a in A)]:
            i_k_ = next(i for i, a in enumerate(A) if a.get("id") == kk)
            Zk = saf_zincir(A[:i_k_])
            D = sen["bugun"]
            if not Zk or D <= Zk[-1] or any((a.get("tarih") or "") > D for a in A[:i_k_]):
                continue
            _m0, o0 = calistir(dict(sen, adimlar=A[:i_k_ + 1]))
            kx = dict(A[i_k_], id="kx")
            _m1, o1_ = calistir(dict(sen, adimlar=A[:i_k_] + [{"id": "kilitx", "islem": "donem_kilitle", "tarih": D}, kx]))
            a0 = {x.split(":", 1)[1]: v["b"] for x, v in o0.items() if x.startswith(kk + ":")}
            a1 = {x.split(":", 1)[1]: v["b"] for x, v in o1_.items() if x.startswith("kx:")}
            ortak = set(a0) & set(a1)
            m28_say += 1
            denetle("%s %s + kilit İLERİ (%s) = %s (Y34-6 (ç))" % (ad, kk, D, kk), len(ortak) > 0 and all(a0[x] == a1[x] for x in ortak),
                    ",".join(sorted(x for x in ortak if a0[x] != a1[x])[:5]))
    print("  M28 (bakım 32): %d senaryo (elle d66 + rastgele m28 tohum 1–5 × 120) — %d değişmez denetimi" % (len(m28_sen), m28_say))
    denetle("bakım 32 değişmez denetimi boş değil", m28_say > 100, str(m28_say))
    # 13. bakım 33 (§45 Y33-2) + bakım 34 (§46 Y34-1 … Y34-3): Değersiz Alacak satırı olan caride bakiyeyi düşüren DEĞİŞİKLİK — SAF denetim (model.py'nin `_dkm2_2`'sinden ayrı): her v3 elle
    #     senaryoda, ilgili her adımdan sonra (önek koşusu): adımın bakiye etkisi Δ = şüpheli / Değersiz adımları çıkarılmış dünyada adımdan sonraki − önceki bakiye (şüpheli bakiyeyi değiştirmez; Değersiz
    #     adımın kendi etkisini değiştirmez); koşul K = ΣD > 0 ∧ Δ < 0 ∧ B0 + Δ < 0. (a) ret türü (iptal, iade, Düzenle, elle Borç silme / Düzenle, kart silme): kabul ⇒ ¬K; S-DKM2-2 reddi ⇒ K ve bakiye
    #     aynı; (b) SK-64 türü (Ödeme silme, Alacak Düzenle): K ⇒ durum yazılmamış ve SUS kaydı var; ¬K ⇒ bakım 33 düzeni (kural yok).
    dkm_say = 0
    SAF_DISI = ("supheli_al", "degersiz", "degersiz_sil", "supheli_sil")
    for p in v3:
        sen = yukle(p)
        A = sen["adimlar"]
        if not any(a["islem"] == "degersiz" for a in A):
            continue
        for i, a in enumerate(A):
            if a["islem"] not in ("fatura_iptal", "iade", "fatura_duzenle", "hareket_sil", "hareket_duzenle", "kart_sil"):
                continue
            m0, o0 = calistir(dict(sen, adimlar=A[:i]))
            if a["islem"] in ("fatura_iptal", "iade", "fatura_duzenle"):
                f0 = m0.faturalar.get(a.get("fatura"))
                c, tur = (f0["cari"], "ret") if f0 else (None, None)
            elif a["islem"] == "kart_sil":
                k0 = m0.kartlar.get(a.get("kart"))
                c, tur = (k0["cari"], "ret") if k0 else (None, None)
            else:
                h0 = m0.hareketler.get(a.get("hareket"))
                tur = None if not h0 else ("ret" if h0["tur"] == "borc" else "sk64" if (h0["tur"], a["islem"]) in (("odeme", "hareket_sil"), ("alacak", "hareket_duzenle")) else None)
                c = h0["cari"] if h0 else None
            if c is None or tur is None:
                continue
            SD = sum(x["tutar"] for x in m0.kapaticilar.values() if x["aktif"] and x["cari"] == c and x["tur"] == "degersiz")
            if SD <= 0:
                continue
            B0 = m0.bakiye(c)
            sil_ = [x for x in A[:i] if x["islem"] in SAF_DISI or (o0.get("adim:%s:durum" % x["id"]) or {}).get("b") == "ret"]  # gerçek dünyada reddedilen adımlar saf dünyada da yok
            z0, _ = calistir(dict(sen, adimlar=[x for x in A[:i] if x not in sil_]))
            z1, _ = calistir(dict(sen, adimlar=[x for x in A[:i + 1] if x not in sil_]))
            Dl = z1.bakiye(c) - z0.bakiye(c)
            K = Dl < 0 and B0 + Dl < 0
            m1, o1 = calistir(dict(sen, adimlar=A[:i + 1]))
            dur = (o1.get("adim:%s:durum" % a["id"]) or {}).get("b")
            ned = (o1.get("adim:%s:neden" % a["id"]) or {}).get("b")
            B1 = m1.bakiye(c)
            dkm_say += 1
            nm = "%s adım %s (%s)" % (os.path.basename(p), a["id"], a["islem"])
            if tur == "ret":
                if dur == "ok":
                    denetle("%s kabul — saf koşul tutmuyor" % nm, not K, "önce %d · Δ %d · ΣD %d" % (B0, Dl, SD))
                elif dur == "ret" and ned == "S-DKM2-2":
                    # bakım 56 (§68 Y56-24; S-258-27, S-258-99 = A): eksiye düşmese de, değişiklik borcun Değersiz yazılmamış kısmını aşıyorsa — borcun tutarı − (yeni tutarı ya da iadeleri) saf okunur
                    if a["islem"] in ("hareket_sil", "hareket_duzenle"):
                        T_, yeni_ = h0["tutar"], M.kurus(a["tutar"]) if "tutar" in a else 0
                        hedef_ = a["hareket"]
                    else:
                        T_, hedef_ = f0["tutar"] if f0 else 0, a.get("fatura")
                        yeni_ = 0 if a["islem"] == "fatura_iptal" else T_ - sum(x["tutar"] for x in m0.faturalar.values() if x["tur"] == "iade" and x["durum"] == "kesildi" and x["asil"] == hedef_) - T_ * int(a.get("adet", 1)) // f0.get("adet", 1)
                    K2 = yeni_ < sum((x.get("hedef68") or {}).get(hedef_, 0) for x in m0.kapaticilar.values() if x["aktif"] and x["tur"] == "degersiz")
                    denetle("%s S-DKM2-2 reddi — saf koşul tutuyor, bakiye aynı" % nm, (K or K2) and B1 == B0, "önce %d · sonra %d · Δ %d · ΣD %d" % (B0, B1, Dl, SD))
                else:
                    denetle("%s başka kuralla ret ya da SUS — S-DKM2-2 değil" % nm, ned != "S-DKM2-2", "durum %r neden %r" % (dur, ned))
            else:
                if K:
                    denetle("%s SK-64 SUS — durum yazılmamış, SUS kaydı var" % nm, dur is None and any(("adım %s:" % a["id"]) in b and "SK-64" in b for b in m1.son_belirsiz), "durum %r" % (dur,))
                else:
                    denetle("%s SK-64 alanı dışı — S-DKM2-2 reddi yok" % nm, ned != "S-DKM2-2", "durum %r" % (dur,))
    print("  S-DKM2-2 (bakım 33 + 34): %d değişiklik adımı saf denetlendi" % dkm_say)
    denetle("bakım 33 S-DKM2-2 denetimi boş değil", dkm_say >= 20, str(dkm_say))
    # 14. bakım 34 (§46 Y34-4; S-KSEML-1 = A): Mahsup Et sınırı — SAF denetim (model.py'nin `mahsup`'undan ayrı): kilitsiz (ya da kilidin alış tarafına dokunmadığı), kartsız / evraksız / şüphelisiz /
    #     kapatıcısız / iadesiz carilerde adımdan önceki saf satış açığı (saf_tyk, zincir adımlardan) ve saf alış açığı (saf_borc; verilen avans yoksa); kabul ⇔ tutar ≤ ikisi; ret ise neden S-KSEML-1.
    ks_say = 0
    for p in v3:
        sen = yukle(p)
        A = sen["adimlar"]
        for i, a in enumerate(A):
            if a["islem"] != "mahsup":
                continue
            m0, _ = calistir(dict(sen, adimlar=A[:i]))
            F0, K0 = m0.faturalar.get(a["fatura"]), m0.faturalar.get(a["karsi"])
            if not F0 or not K0:
                continue
            Sd, Ad = (a["fatura"], a["karsi"]) if F0["tur"] == "satis" else (a["karsi"], a["fatura"])
            c = F0["cari"]
            if (any(kt["cari"] == c for kt in m0.kartlar.values()) or any(e["cari"] == c for e in m0.evraklar.values()) or any(sp["cari"] == c for sp in m0.supheliler.values())
                    or any(x["cari"] == c for x in m0.kapaticilar.values()) or any(f["cari"] == c and f["tur"] == "iade" for f in m0.faturalar.values())
                    or any(h["cari"] == c and h["aktif"] and h["tur"] == "alacak" for h in m0.hareketler.values())):
                continue
            Z0 = saf_zincir(A[:i])
            if Z0 and m0.faturalar[Ad]["tarih"] <= Z0[-1]:
                continue
            aS = saf_tyk(m0, c, zincir=Z0).get(Sd, 0)
            ab, avans = saf_borc(m0, c)
            if avans:
                continue
            aA = ab.get(Ad, 0)
            _m1, o1 = calistir(dict(sen, adimlar=A[:i + 1]))
            dur = (o1.get("adim:%s:durum" % a["id"]) or {}).get("b")
            ned = (o1.get("adim:%s:neden" % a["id"]) or {}).get("b")
            x = M.kurus(a["tutar"])
            ks_say += 1
            beklenen = "ok" if x <= min(aS, aA) else "ret"
            denetle("%s adım %s Mahsup Et sınırı (saf satış %d · saf alış %d · tutar %d)" % (os.path.basename(p), a["id"], aS, aA, x),
                    dur == beklenen and (beklenen == "ok" or ned == "S-KSEML-1"), "durum %r neden %r" % (dur, ned))
    print("  S-KSEML-1 (bakım 34): %d Mahsup Et adımı saf denetlendi" % ks_say)
    denetle("bakım 34 S-KSEML-1 denetimi boş değil", ks_say >= 8, str(ks_say))
    # 15. bakım 40 (§52 Y40-9; girdi §3): rastgele k40 (tohum 1–20 × 60) — kilit ↔ taksitli faturanın kendi kartına (ve kapsayan Mevcut Borç kartına) iade. SAF değişmezler (model.py'nin
    #     kural işlevlerinden ayrı; karşılaştırma iki model koşusunun ÇIKTISIYLA): (a) çökmez; (b) bakiye kilitten bağımsız: her kontrolde kilit adımları çıkarılmış KOPYA ile aynı; (c) k1 (kilitli):
    #     kilitten SONRA yazılmış iadenin taksitli faturasının kendi kartı küçülmez (Toplam = fatura tutarı — S-KS35-2 = A); (d) k2'de kilit faturayı kapsamıyorsa carinin bütün anahtarları
    #     kilitsiz KOPYA ile aynı ("iade hiç kilitli olmamış gibi" — Y40-3); (e) k3 (aynı kilit yeniden): iptalsiz caride k1 ile aynı (Y40-4), iadesi kilit kalkıkken iptal edilen caride iade +
    #     iptal çıkarılmış KOPYA'nın k3'ü ile aynı ("iadesiz carideki gibi"); (f) 1.6'nın sınıfı (S-DKUD4586E-1) kurulmaz → BİLİNEN SINIF satırı 0; "1.6 ADAYI" satırları SAYILIR ve yazılır.
    k40_say, k40_aday, k47_top = 0, [], 0
    k41_yol = [0, 0, 0]
    def _sahip(sen_):
        s_ = {}
        for a in sen_["adimlar"]:
            if a["islem"] in ("fatura", "kart_ac") and a.get("ad"):
                s_[a["ad"]] = a.get("cari")
        for a in sen_["adimlar"]:
            if a["islem"] == "iade" and a.get("ad"):
                s_[a["ad"]] = s_.get(a.get("fatura"))
        return s_
    def _cari_anahtar(out_, sahip_, kontrol_, c_):
        r_ = {}
        for k_, v_ in out_.items():
            p_ = k_.split(":")
            if p_[0] != kontrol_ or len(p_) < 4:
                continue
            o_ = p_[2] if p_[1] == "cari" else sahip_.get(p_[3]) if (p_[1] == "kart" and p_[2] == "fatura") else sahip_.get(p_[2]) if p_[1] in ("fatura", "kart") else None
            if o_ == c_:
                r_[":".join(p_[1:])] = v_["b"]
        return r_
    for t in range(1, 21):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "k40", "--tohum", str(t), "--islem", "60"], capture_output=True, check=True)
        sen = json.loads(r.stdout)
        A = sen["adimlar"]
        try:
            m_, out = calistir(sen)
        except BaseException as e:  # noqa: BLE001
            denetle("k40 tohum %d çöktü" % t, False, repr(e)[:200])
            continue
        sahip = _sahip(sen)
        cariler = [a["ad"] for a in A if a["islem"] == "cari_ac"]
        i_kilit = next(i for i, a in enumerate(A) if a["islem"] == "donem_kilitle")
        X = next(a for a in A[i_kilit + 1:] if a["islem"] == "donem_kilitle")["tarih"] or ""
        _mk, out_k = calistir(dict(sen, adimlar=[a for a in A if a["islem"] != "donem_kilitle"]))
        iptal_c = {sahip.get(a["fatura"]) for a in A if a["islem"] == "fatura_iptal"}
        iptal_iade = {a["fatura"] for a in A if a["islem"] == "fatura_iptal"}
        _mi, out_i = calistir(dict(sen, adimlar=[a for a in A if not (a["islem"] == "fatura_iptal" or (a["islem"] == "iade" and a["ad"] in iptal_iade))]))
        bel = m_.son_belirsiz
        denetle("k40 tohum %d: S-DKUD4586E-1 BİLİNEN SINIF satırı yok (bakım 41: sınıf kural oldu)" % t, not any("BİLİNEN SINIF" in b and "S-DKUD4586E-1" in b for b in bel), "")
        # bakım 41 (§53; girdi §3): kendi karta Taksit Tahsilatı, silinmesi, aynı faturaya ikinci iade — bu yolları taşıyan cariler (ek41)
        kt41 = {a["id"]: a for a in A if a["islem"] == "kart_tahsilat" and a.get("fatura")}
        sil41 = [a for a in A if a["islem"] == "kart_tahsilat_sil"]
        iade_say = defaultdict(int)
        for a in A:
            if a["islem"] == "iade":
                iade_say[a["fatura"]] += 1
        ek41 = {sahip.get(a["fatura"]) for a in kt41.values()} | {sahip.get(f_) for f_, n_ in iade_say.items() if n_ >= 2}
        k41_yol[0] += len(kt41); k41_yol[1] += len(sil41); k41_yol[2] += sum(1 for n_ in iade_say.values() if n_ >= 2)
        for id_ in kt41:
            denetle("k40 tohum %d %s: kendi karta Taksit Tahsilatı K8 sınırının içinde → kabul (§53 Y41-2 (c))" % (t, id_), out.get("adim:%s:durum" % id_, {}).get("b") == "ok", str(out.get("adim:%s:durum" % id_)))
        i_k2, i_k2b = next(i for i, a in enumerate(A) if a.get("id") == "k2"), next(i for i, a in enumerate(A) if a.get("id") == "k2b")
        sil_kasa = sum(M.kurus(kt41[a["tahsilat"]]["tutar"]) for a in A[i_k2:i_k2b] if a["islem"] == "kart_tahsilat_sil")
        denetle("k40 tohum %d: Taksit Tahsilatı silinince Kasa silinen tutar kadar düşer (k2 → k2b)" % t,
                out.get("k2b:kasa", {}).get("b") == (out.get("k2:kasa", {}).get("b") or 0) - sil_kasa, "%s → %s (silinen %d)" % (out.get("k2:kasa", {}).get("b"), out.get("k2b:kasa", {}).get("b"), sil_kasa))
        k40_aday += ["tohum %d: %s" % (t, b) for b in bel if "1.6 ADAYI" in b]
        faturalar = {a["ad"]: a for a in A if a["islem"] == "fatura"}
        for c in cariler:
            for kn in ("k1", "k2", "k2b", "k3"):
                k40_say += 1
                denetle("k40 tohum %d %s cari %s bakiye kilitten bağımsız" % (t, kn, c), out.get("%s:cari:%s:bakiye" % (kn, c), {}).get("b") == out_k.get("%s:cari:%s:bakiye" % (kn, c), {}).get("b"),
                        "%s ↔ %s" % (out.get("%s:cari:%s:bakiye" % (kn, c), {}).get("b"), out_k.get("%s:cari:%s:bakiye" % (kn, c), {}).get("b")))
            F = next((f for f in faturalar.values() if f.get("cari") == c and f["ad"].startswith("KF")), None)
            iadeler = [(i, a) for i, a in enumerate(A) if a["islem"] == "iade" and sahip.get(a["ad"]) == c]
            if F and F.get("taksit") and iadeler and iadeler[0][0] > i_kilit and ("k1:kart:fatura:%s:toplam" % F["ad"]) in out:
                k40_say += 1
                denetle("k40 tohum %d k1 %s: kilitten sonraki iade taksitli faturanın kendi kartını küçültmez (S-KS35-2 = A)" % (t, F["ad"]), out["k1:kart:fatura:%s:toplam" % F["ad"]]["b"] == M.kurus(F["tutar"]),
                        "%s ↔ %s" % (out["k1:kart:fatura:%s:toplam" % F["ad"]]["b"], M.kurus(F["tutar"])))
            if F and (not X or X < F["tarih"]):
                k40_say += 1
                a_, b_ = _cari_anahtar(out, sahip, "k2", c), _cari_anahtar(out_k, sahip, "k2", c)
                # bakım 47 (§59 Y47-3; KS41-3 = A geri alındı): bakım 41 / 42 / 43'ün kendi kart Toplam'ı istisnası ('değer ↔ SUS (1.6)', sonra 'değer ↔ değer (1.3 ↔ Y41-1 (d))') KALKTI — kilitsiz yazılmış
                # iade ile kilidi sonradan kalkmış iade BÜTÜN anahtarlarda aynı
                fark = sorted(k for k in set(a_) | set(b_) if a_.get(k, "YOK") != b_.get(k, "YOK") and not (k.endswith(":kalan") and ":taksit" in k and (k in a_) != (k in b_)))  # bakım 56: taksit kalanı yalnız yeniden yürütülen caride yazılır
                if ("kart:fatura:%s:toplam" % F["ad"]) in a_:
                    k47_top += 1
                denetle("k40 tohum %d k2 cari %s: kilit faturayı kapsamıyor → kilitsiz kopya ile aynı (Y40-3)" % (t, c), not fark, "; ".join("%s %s ↔ %s" % (k, a_.get(k, "YOK"), b_.get(k, "YOK")) for k in fark[:4]))
            k40_say += 1
            if c in ek41:
                # bakım 41: kayıt TEK kaynak (Y41-1) — 'iadesiz kopya' ile anahtar eşitliği artık BEKLENMEZ (kalan iadenin kaydı iptal edilen iadeye göre kurulmuştur); SAF bakiye farkı:
                # k3 − k1 = kilit kalkıkken silinen Taksit Tahsilatları + kilit kalkıkken iptal edilen iadeler (kilit değişiklikleri bakiyeyi değiştirmez)
                fark_b = sum(M.kurus(kt41[a["tahsilat"]]["tutar"]) for a in A[i_k2:i_k2b] if a["islem"] == "kart_tahsilat_sil" and kt41[a["tahsilat"]]["cari"] == c)
                for a in A[i_k2:i_k2b]:
                    if a["islem"] == "fatura_iptal" and sahip.get(a["fatura"]) == c:
                        ia_ = next(x for x in A if x["islem"] == "iade" and x["ad"] == a["fatura"])
                        f_ = faturalar[ia_["fatura"]]
                        fark_b += M.kurus(f_["tutar"]) * ia_["adet"] // f_["adet"]
                b1, b3 = out.get("k1:cari:%s:bakiye" % c, {}).get("b"), out.get("k3:cari:%s:bakiye" % c, {}).get("b")
                denetle("k40 tohum %d k3 cari %s: bakım 41 yolu — bakiye k1 + silinen + iptal edilen iade (%d)" % (t, c, fark_b), b1 is not None and b3 == b1 + fark_b, "%s → %s" % (b1, b3))
                continue
            if c in iptal_c:
                a_, b_ = _cari_anahtar(out, sahip, "k3", c), _cari_anahtar(out_i, sahip, "k3", c)
                # yalnız iki koşuda da yazılan anahtarlar (iptal edilen iade belgesinin kendi satırı ve iadenin görünür kıldığı kendi kart satırları kopyada yok — değer karşılaştırması değil)
                ortak_ = set(a_) & set(b_)
                a_, b_ = {k: a_[k] for k in ortak_}, {k: b_[k] for k in ortak_}
                ne_ = "iadesi kilit kalkıkken iptal → iade + iptal çıkarılmış kopyanın k3'ü ile aynı (Y40-4; ortak anahtarlar)"
            else:
                a_ = _cari_anahtar(out, sahip, "k3", c)
                b_ = _cari_anahtar(out, sahip, "k1", c)
                ne_ = "aynı kilit yeniden → k1 ile aynı (Y40-4)"
            fark = sorted(k for k in set(a_) | set(b_) if a_.get(k, "YOK") != b_.get(k, "YOK"))
            denetle("k40 tohum %d k3 cari %s: %s" % (t, c, ne_), not fark, "; ".join("%s %s ↔ %s" % (k, a_.get(k, "YOK"), b_.get(k, "YOK")) for k in fark[:4]))
    print("  K40 (bakım 40): rastgele k40 tohum 1–20 × 60 — %d değişmez denetimi; 1.6 ADAYI satırı %d; Y40-3'te istisnasız karşılaştırılan kendi kart Toplam'ı %d (§59 Y47-3)" % (k40_say, len(k40_aday), k47_top))
    denetle("bakım 47 (§59 Y47-3): Y40-3'te kendi kart Toplam'ı istisnasız karşılaştırıldı (> 0)", k47_top > 0, str(k47_top))
    print("  K41 (bakım 41): kendi karta Taksit Tahsilatı %d, silinen %d, iki iadeli fatura %d" % tuple(k41_yol))
    denetle("bakım 41 K41 yolları kuruldu (her biri > 0)", all(x > 0 for x in k41_yol), str(k41_yol))
    for b in k40_aday:
        print("    1.6 ADAYI · " + b[:600])
    denetle("bakım 41 (§53 Y41-2 (b)): '1.6 ADAYI' etiketi kalktı — rastgele k40'ta satır yok", not k40_aday, "; ".join(k40_aday[:2])[:300])
    denetle("bakım 40 K40 denetimi boş değil", k40_say >= 200, str(k40_say))
    # 16. bakım 53 (§65): Gider Ödemesi'nin ölçüsü — SAF denetim (saf_gider_olcu)
    go_say = sum(saf_gider_olcu(yukle(p), denetle, os.path.basename(p)) for p in v3 if p in tabanlar and any(a.get("gider") is True for a in yukle(p)["adimlar"]))
    print("  Gider Ödemesi ölçüsü (bakım 53): %d işaretli ödeme saf denetlendi" % go_say)
    denetle("bakım 53 ölçü denetimi boş değil", go_say >= 20, str(go_say))
    # 17. bakım 54 (§66): kısmen bölünmüş kartlar — SAF simülasyon ↔ model, rastgele k54
    say54 = defaultdict(int)
    for t in (1, 2, 3, 4, 5):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "k54", "--tohum", str(t), "--islem", "60"], capture_output=True, check=True)
        sen = json.loads(r.stdout)
        _m, out = calistir(sen)
        denetle("k54 tohum %d: bütün adımlar kabul" % t, not [k for k, v in out.items() if v["b"] == "ret"], "")
        for i_, a in enumerate(sen["adimlar"]):
            if a["islem"] != "kontrol":
                continue
            for cari, c in saf_kart54(sen, i_).items():
                bek = {"cari:%s:bakiye" % cari: c["bakiye"]}
                if any(k["p"] for k in c["kart"].values()):
                    bek["cari:%s:kartKalanToplam" % cari] = c["bakiye"]
                if c["stok"]:
                    say54["stok"] += 1  # S254 = C / S162 = B: kart kart Kalan ve gecikmiş eski kararla SUS — yalnız bakiye ve toplam
                else:
                    say54["cari"] += 1
                    bek["cari:%s:gecikmis" % cari] = c["gecikmis"]
                    for no, k in c["kart"].items():
                        bek["kart:%s:kalan" % no] = c["kalan"][no]
                        if not c["sifir"][no]:
                            for j, x in enumerate(c["odenen"][no]):
                                if j or k["p"]:
                                    bek["kart:%s:%s:odenen" % (no, "taksit%d" % j if j else "bolunmemis")] = x
                for anahtar, x in bek.items():
                    g = out.get("%s:%s" % (a["id"], anahtar), {}).get("b")
                    if g is None and anahtar.endswith((":toplam", ":odenen")) and (c["bakiye"] < 0 or iadeli_mi(sen, i_, cari)):
                        say54["susan56"] += 1  # bakım 56 (§68 Y56-20 … Y56-22): iadeli ya da alacaklı müşteride Tutar / Alınan / Ödenen yazılmaz; sayısı yazılır
                        continue
                    say54["denetim"] += 1
                    denetle("k54 tohum %d %s:%s saf" % (t, a["id"], anahtar), g == x, "saf %s · model %s" % (x, g))
    print("  k54 (bakım 54): %d saf denetim; cari × kontrol %d (ayrıca faturasız iadeli %d)" % (say54["denetim"], say54["cari"], say54["stok"]))
    print("  k54: bakım 56'dan beri yazılmayan %d değer" % say54["susan56"])
    denetle("bakım 54 saf denetim boş değil", say54["denetim"] >= 2000 and say54["stok"] > 0, str(dict(say54)))
    # 18. bakım 55 (§67): iki / üç işli müşteri — SAF simülasyon ↔ model ve İKİZ, rastgele k55
    say55 = defaultdict(int)
    for t in (1, 2, 3, 4, 5):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "k55", "--tohum", str(t), "--islem", "60"], capture_output=True, check=True)
        sen = json.loads(r.stdout)
        _m, out = calistir(sen)
        denetle("k55 tohum %d: bütün adımlar kabul" % t, not [k for k, v in out.items() if v["b"] == "ret"], "")
        for i_, a in enumerate(sen["adimlar"]):
            if a["islem"] != "kontrol":
                continue
            for cari, c in saf_kart55(sen, i_).items():
                bek = {"cari:%s:bakiye" % cari: c["bakiye"], "cari:%s:gecikmis" % cari: c["gecikmis"]}
                for no, x in c["kalan"].items():
                    if (out.get("%s:kart:%s:var" % (a["id"], no)) or {}).get("b") is False:
                        say55["kart yok"] += 1
                        continue
                    bek["kart:%s:kalan" % no] = x
                    if c["tutar"][no] is not None:
                        bek["kart:%s:toplam" % no], bek["kart:%s:odenen" % no] = c["tutar"][no], c["tutar"][no] - x
                for anahtar, x in bek.items():
                    g = out.get("%s:%s" % (a["id"], anahtar), {}).get("b")
                    if g is None and (anahtar.endswith((":toplam", ":odenen")) and (c["bakiye"] < 0 or iadeli_mi(sen, i_, cari))
                                      or any(b_.startswith("%s: cari %s — üç karttan" % (a["id"], cari)) for b_ in _m.son_belirsiz)):
                        say55["susan56"] += 1  # bakım 56 (§68 Y56-20 … Y56-22)
                        continue
                    say55["denetim"] += 1
                    denetle("k55 tohum %d %s:%s saf" % (t, a["id"], anahtar), g == x, "saf %s · model %s" % (x, g))
        _m2, ikiz = calistir(ikiz55(sen))
        # bakım 56: üç karttan birine iadeden sonra alınan paranın sırası belirsizse model o müşteride susar (girdi §8b KURULMAZ) — ikizde karşılaştırılmaz, sayısı yazılır
        susan = {b_.split(": cari ")[1].split(" — ")[0][1:] for b_ in _m.son_belirsiz + _m2.son_belirsiz if " — üç karttan" in b_}
        say55["susan cari"] += len(susan)
        kimlik = {x["id"] for x in sen["adimlar"] if x.get("cari", "")[1:] in susan}
        for d_ in (out, ikiz):
            for k in [k for k in d_ if any(p_ in kimlik or p_ == "R" + n_ or p_.startswith(("RK%s_" % n_, "RF%s_" % n_)) for n_ in susan for p_ in k.split(":"))]:
                del d_[k]
        fark = [k for k in sorted(set(out) | set(ikiz)) if k.startswith("k4:") and (out.get(k) or {}).get("b") != (ikiz.get(k) or {}).get("b") and not (k.startswith("k4:hareket:") or k.startswith("k4:fatura:RI"))
                and not (k.endswith(":kalan") and (":taksit" in k or ":bolunmemis" in k) and (k in out) != (k in ikiz))]  # bakım 56: taksit kalanı yalnız yeniden yürütülen caride yazılır
        say55["ikiz"] += sum(1 for k in ikiz if k.startswith("k4:"))
        denetle("k55 tohum %d: İKİZ aynı" % t, not fark, " · ".join("%s %s ↔ %s" % (k, (out.get(k) or {}).get("b"), (ikiz.get(k) or {}).get("b")) for k in fark[:6]))
    print("  k55 (bakım 55): %d saf denetim, %d ikiz anahtarı; susan %d değer, %d müşteri" % (say55["denetim"], say55["ikiz"], say55["susan56"], say55["susan cari"]))
    denetle("bakım 55 saf denetim boş değil", say55["denetim"] >= 2000 and say55["ikiz"] >= 1000, str(dict(say55)))
    # 19. bakım 56 (§68): indirim / Mahsup Et / iki-üç iade ve geri alınmaları — SAF hesap (uretici.saf56) ↔ model, rastgele k56. Silinen kayıt saf hesapta hiç yoktur: İKİZ karşılaştırmasıdır.
    say56 = defaultdict(int)
    for t in (1, 2, 3, 4, 5):
        r = subprocess.run([sys.executable, "-I", os.path.join(BURASI, "uretici.py"), "--tur", "k56", "--tohum", str(t), "--islem", "60"], capture_output=True, check=True)
        sen = json.loads(r.stdout)
        _m, out = calistir(sen)
        denetle("k56 tohum %d: bütün adımlar kabul" % t, not [k for k, v in out.items() if v["b"] == "ret"], "")
        ilginc = set()
        for i_, a in enumerate(sen["adimlar"]):
            if a["islem"] != "kontrol":
                continue
            for cari, adimlar in U.ayir56(sen, i_).items():
                c = U.saf56(adimlar)
                if sum(1 for x in adimlar if x["islem"] in ("kart_indirim", "mahsup", "iade", "stok_iade")) >= 2:
                    ilginc.add(cari)
                bek = {"cari:%s:bakiye" % cari: c["bakiye"], "cari:%s:gecikmis" % cari: sum(x for k in c["taksit"].values() for v, x, _i in k if v < sen["bugun"])}
                for no, k in c["taksit"].items():
                    bek["kart:%s:kalan" % no] = sum(x[1] for x in k)
                    bek.update({"kart:%s:taksit%d:kalan" % (no, j + 1): x[1] for j, x in enumerate(k)})
                    if any(x[2] for x in k):
                        bek["kart:%s:indirim" % no] = sum(x[2] for x in k)
                for anahtar, x in bek.items():
                    g = out.get("%s:%s" % (a["id"], anahtar), {}).get("b")
                    if g is None:
                        say56["susan"] += 1  # kararların değiştirmediği caride taksit satırı yazılmaz; sayısı yazılır (ders 62)
                        continue
                    say56["denetim"] += 1
                    denetle("k56 tohum %d %s:%s saf" % (t, a["id"], anahtar), g == x, "saf %s · model %s" % (x, g))
        denetle("k56 tohum %d: en az 20 müşteride iki ya da çok indirim / mahsup / iade" % t, len(ilginc) >= 20, "%d" % len(ilginc))
    print("  k56 (bakım 56): %d saf denetim, susan %d" % (say56["denetim"], say56["susan"]))
    denetle("bakım 56 saf denetim boş değil", say56["denetim"] >= 2000 and say56["susan"] * 8 < say56["denetim"], str(dict(say56)))
    toplam = gecen + kalan
    if satirlar:
        print("BAŞARISIZ:")
        print("\n".join(satirlar[:300]))
    print("# tests %d" % toplam)
    print("# pass %d" % gecen)
    print("# fail %d" % kalan)
    print("%d/%d denetim geçti" % (gecen, toplam))
    return 0 if kalan == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
