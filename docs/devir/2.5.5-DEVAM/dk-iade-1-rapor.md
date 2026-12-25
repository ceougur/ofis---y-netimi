YÜKSEK / ORTA bulgu VAR (YÜKSEK 1; taslak, sürüyor)

## Y-1 (YÜKSEK, gerileme; H2 ve H3'e aykırı) — iadenin parası kısmen geri verildikten sonra (kutulu ya da kutusuz bir ödemeyle) ölçü aynı alınan parayı YENİDEN borç sayar
Şart (3): (1) kısmen tahsil edilmiş satışın iadesi (ya da birden çok satış / iade), (2) iadeden sonra aynı cariye bir ödeme, (3) ondan sonra kutulu ödeme.
- G1: 02.11 satış 10.000; 03.11 Tahsilat 6.000; 05.11 tam iade; 10.11 KUTUSUZ Ödeme 4.000 (borcumuz 2.000); 20.01 kutulu Ödeme 12.000.
  Önceki kod: açık borç 2.000, gider 10.000, bakiye 0. Yeni kod: açık borç 6.000, gider 6.000, bakiye +4.000 (cari bize borçlu görünür).
- Aynı ailenin kutulu hâli (S2, D1): Tahsilat 8.000 / 6.000 → satış 10.000 → tam iade; iki kutulu Ödeme 12.000: ikinci ödeme önceki kodda gider 12.000 / bakiye 0; yeni kodda 10.000 / +2.000 ve 8.000 / +4.000.
Yer: server/lib/obligation-queue.mjs:620 (own yalnız ölçüm satırında dolu; öbür ödemelerin aldığı pay idle'dan düşülmüyor; önceki kod düşüyordu).

SÜREN KOŞU: rastgele ikiz dosyalar.
