# gider-sirasi — taslak
- Rastgele kıyas: rastgele.mjs + kiyas.mjs (uc.sh), a1 tohum 101 (60 kişi).
- ADAY 1: unutulan İKİ eski ödeme kutusuz yazılıp ikisine de kutu konunca yenisinin gideri sıraya uymuyor (shiftsOf before yalnız 2 ölçü). Betik yazılacak.
- ADAY 2 (üç ağaçta da): 7.000 alındı; 8 Eyl 9.000 kutusuz ödeme; 12 Eyl 2.000 mal; kutu sonradan kondu (gider 7.000); 26 Eyl 11.000 BAŞTAN işaretli → gider 9.000 (doğru 11.000), borç 5.000 (doğru 7.000). Alınan para borç kalmalı (S-255-37). Kaynak: b1 no 32.
- k1 (akis kutu, tohum 1, 150): Y 0, O 9, E 17 yanlış. h1 (hepsi, tohum 3, 90): Y 2, O 13, E 34. Söz farkı 0. Gerileme (O+ / Y−) yok.
- ADAY 3 (YENİ ve ÖNCEKİ yanlış, ESKİ toplamı doğru): kutu KALDIRILINCA sonradan işaretli ödemenin payı artıyor ama ondan sonraki baştan işaretlinin payı azalmıyor (sign süzgeci) → aynı mal iki kez kapanıyor. h1 no 51 (kaldir P1).
- KANITLI (elle.mjs, üç ağaç): 
  A2: 136 tablosunun 4.-5. satırı (borç 10.000) + 20 Ekim'de 5.000 BAŞTAN işaretli ödeme → YENİ −5.000 / 0 gider (doğru −10.000 / 5.000). Sonradan kutulanınca doğru. Üç ağaçta da yanlış.
  A3: al 10.000, 5 Eyl 8.000 işaretli, 10 Eyl 6.000 sonradan işaretli, 15 Eyl mal 4.000, 20 Eyl 4.000 işaretli → ilkinin kutusu kalkınca YENİ ve ÖNCEKİ +2.000, ESKİ −2.000 (doğru). 2.5.7'ye göre GERİLEME.
- KANITLI B1 (elle2.mjs): mal 6.000 1 Ekim, para 10.000 5 Ekim, 20 Ekim 4.000 işaretli; unutulan 8 Ekim 5.000 + 10 Ekim 3.000 kutusuz yazılıp eskiden yeniye kutulandı → YENİ −6.000 (doğru −10.000); yeniden eskiye kutulanınca YENİ doğru. Üç ağaçta da yanlış (139'un 3. satırı eksik).
- Devir (devir.mjs): YENİ 24/24 doğru, mutabakat tamam. 2.5.7 verisi (gecis-kur + gecis-kos): YENİ 13/13 doğru.
- genel.mjs (210 kişi, 2.308 adım; parasız / tek işaretli / tarih sırasıyla): YENİ = ESKİ her adımda; ÖNCEKİ'den yalnız 2 kişide (düzelen aynı gün) ayrı.
- deneme/ : üç küçük düzeltmenin denendiği kopya (ürün ağacı değil).
- deneme kopyasında üç küçük düzeltme: A2, A3, B1 düzeldi; r2+r3+h2+g2 rastgele akışlarında YENİ'de yanlış 7 durum düzeldi, bozulan 0. gider-sirasi-258 testinden 1 beklenti değişir (137'nin 42.000'i 50.000 olur, yani doğruya gider).
