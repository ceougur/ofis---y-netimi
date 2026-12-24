# CARİ KÂHİNİ BAKIMI 49 — RAPOR (kb-1)

ANA YANIT HAZIR: 58ec2a9ba (06:38 UTC)

- Taban: t255-taban = b1d28b5cc. Yedek dalı: `claude/ajan-255-kb-1`.

## Sonuç
- Girdinin 1.1, 1.2, 1.4 ve 1.5'i modele işlendi; 1.3, 1.8 ve 1.9'da kural zaten doğruydu, yalnız kurgular eklendi. 1.6 ve 1.7 dilde kurulamıyor, sayıları KARARLAR §61'in elle tablosunda.
- 22 yeni senaryo (k49-01 … k49-18, gp04 – gp07), 7 eski senaryonun elle tablosu değişti, 8 yeni mutant (507 – 514).
- Öz test iki saat diliminde GEÇTİ: 23442/23442 (UTC ve Europe/Istanbul, 58ec2a9ba).
- Yeni ve değişen senaryolar eski kâhinde (t255-taban) 311 denetimde kırmızı; tabana göre BEKLENMEYEN fark 0.

## Kanıt
- Kural yorumu ve elle sayılar koddan ÖNCE: 24684f4cc. Kod: 5d6348688, 287f621ee, 98153fd39, 58ec2a9ba.
- Taban öz testi (eski kâhin, UTC): 22447/22447 denetim, çıkış 0.
- Öz test 58ec2a9ba: UTC 23442/23442, çıkış 0; Europe/Istanbul 23442/23442, çıkış 0 (kb-1-oz-utc.txt, kb-1-oz-istanbul.txt; ham günlük depoda değil).
- Elle tablo ↔ model (bütün /3 senaryolar): 9874 denetim, 0 fark, iki saat diliminde.
- Eski kâhin kırmızısı: 1037 denetimin 311'i kırmızı (docs/kanit/2026-12-24/kb-1-eski-kirmizi.txt).
- Fark: 209 eski senaryo; kural 2.5.0'da 8 senaryo (d30'da yalnız belirsiz satırının sözü), 2.4.9 / 2.4.6 / 2.4.5 / 2.4.4'te 0 (kb-1-fark.txt).
- Rastgele: 5 üretici × tohum 6–25 = 100 senaryo; fark yalnız c5c türünde ve üç beklenen sınıfta: kart Kalan'ı / gecikmiş SUS → değer (Y49-1), Diğer'in ödemesi hatırlatmadan çıktı (Y49-4), şüpheli caride işaretli ödeme SUS → değer (Y49-6)
  (kb-1-rastgele-fark-tohum-6-25.txt). Üç örnek (tohum 1 C13, 4 C18, 6 C10) elle hesaplandı, tuttu.

## Eski kâhinde durum (neden)
| Senaryo | Kırmızı | Neden |
|---|---|---|
| d19, d27, d34, d43, k48-06 | 2, 4, 2, 2, 3 | kart Kalan'ı / gecikmiş S143 = C ile yazılmıyordu |
| d47 | 4 | 600'lük bağlı tahsilat reddediliyordu (S181 = B) |
| gp03, gp04, gp05 | 5, 7, 4 | §47 Y35-9 (a) (b) (c) SUS'u |
| gp06 | adım | sonradan işaretleme eski kâhinde senaryo hatası (kural yoktu) — değer kırmızısı değil |
| k49-01 – k49-03 | 32'şer | kart Kalan'ı ve gecikmiş yazılmıyordu; KE, KH fatura açığı brüttü |
| k49-04, -05 / -06, -07 | 53'er / 33'er | SA, SB, SD, SE, SG tahsilatı RET, bakiye 1.100, şüpheli düşmüyor |
| k49-11 | 9 | HA ve HC hatırlatmaya giriyor, HB 9.500 |

Zaten doğruydu (eski kâhinde yeşil): gp07 (SUS AYNEN); k49-08 – k49-10, k49-12 – k49-18; k49-01 – -03'te KG ve KI; k49-04 – -07'de SC ve SH.

## KULLANICIYA SORULMALI
- 1.6 (c): karttan alınan para geri ödenince hangi taksit yeniden açılır? A) o paranın kapattığı taksit: 100 / 300 / 100, gecikmiş 20.01'de 100, 20.02'de 400 (ÖNERİ); B) en son taksit: 0 / 300 / 200, gecikmiş 0 ve 300;
  C) uç durum böyle kalsın (BİLİNEN SINIR). Bakiye hepsinde 500. Kodlanmadı.

## BAŞ MİMAR KARARI GEREKİYOR
- 1.5 (3 b): iki metin — girdi: "yeniden avans doğarsa karşılık büyür"; S-PG-8 = A: "A kayıtta sabit". Kendiliğinden büyüme ikincisiyle çelişir. Kâhin yalnız kullanıcının yeniden Karşılığını Yaz demesini yazdı (öneri); aradaki an denetlenmez.
- 1.8 (k) ve 1.9 (c) ana oturumun yorumu; seçilen şıkla çelişmiyor, kullanıcıya gösterilmeli.
- 1.3 (g): "05.12 bağsız 350", (e)'nin 250'sinin YERİNE okundu; doğrulanmalı.

## DOĞRULANMADI
- Programla karşılaştırma (`npm run test:kahin-cari`), tam mutasyon koşusu ve geniş tohum taraması ana oturumun; koşulmadı.

## DENENMEYEN
- Senaryosuz, yalnız elle tablo: 1.3 (a)–(g), 1.6, 1.7, 1.8 (a) (c) (e) (f) (g) (i) (j) (k), 1.9 (a) (b) (c) (e) (f) (g) (h), WhatsApp ekstresi, çek / senet / ciro ödemesinin karşılığı.
- 1.8'in dildeki üç kurgusunda vade = belge günü 02.11 (gerçekte 02.12): sıra kuralı aynı, 20.11 gecikmişi farklı.
- İlk tam öz test (98153fd39) dört denetimde KIRMIZIYDI, nedeni okundu ve giderildi (58ec2a9ba): SUS mutantı 446 dişsiz kalmıştı (gp07 eklendi); mutant 388 ödeme satırında çöküyordu; "hatırlatma tutarı = Gecikmiş Borç" değişmezi (2 denetim)
  1.4 A'ya göre Diğer türünde gevşetildi: fark en çok carinin etkin ödemeleri kadar, Müşteri'de tam eşitlik.
- Müşteri türünde Karşılığını Yaz'ın durumu / neden kodu girdide yok; `adim:<id>:durum` yazılmıyor. SONRAKİ SÜRÜME: şüpheli caride sonradan Karşılığını Yaz SUS sürüyor.
- Kart Kalan'ı şu hâllerde SUS kalır: dönem kilidi ya da fatura iadesi olan, tabloya bağlı cari; Ödeme + stok iadesi; karta girmiş faturaya bağlı ödeme; karşı kalemin karttan ÖNCE borcu kartın altına indirdiği cari (d30).

## DEĞİŞEN ANAHTARLARIN TAM LİSTESİ (eski → yeni; — = yazılmıyordu; yeni senaryolar hariç)

**d19-c5-s92-okuma-ayrisan.json**
- k1:cari:N4:gecikmis : — -> 10000
- k1:kart:KN4:kalan : — -> 70000

**d27-c5-s99-taksitli-avans.json**
- k1:cari:P5:gecikmis : — -> 50000
- k1:kart:fatura:P5F:kalan : — -> 50000
- k1:kart:fatura:P5F:kapali : — -> False
- k1:kart:fatura:P5F:toplam : — -> 90000

**d30-c5-s101-bitti-kart.json** — yalnız belirsiz satırının sözü (Kalan SUS AYNEN)

**d34-c5-s110-kendi-borcu.json**
- k1:cari:E10:gecikmis : — -> 60000
- k1:kart:KE10:kalan : — -> 90000

**d43-c5-bilinen-sinir-sus15.json**
- k1:cari:U3:gecikmis : — -> 10000
- k1:kart:KU3:kalan : — -> 70000

**d47-c5-s168-s181-bagli-tahsilat.json**
- adim:z6t1:durum : ret -> ok
- adim:z6t2:durum : ok -> —
- k1:cari:Z6:bakiye : 100000 -> —
- k1:cari:Z6:gecikmis : 0 -> —
- k1:fatura:FZ6a:acik : 100000 -> —
- k1:fatura:FZ6a:gosterilen : 100000 -> —
- k1:fatura:FZ6a:liste:gosterilen : 100000 -> —
- k1:projeksiyon:cariToplam:Z6 : 0 -> —
- k1:projeksiyon:fatura:FZ6a : yok -> —
- k1:projeksiyon:fatura:FZ6b : yok -> —
- k1:takvim:cariToplam:Z6 : 0 -> —
- k1:takvim:fatura:FZ6a : yok -> —
- k1:takvim:fatura:FZ6b : yok -> —
- k1:vadeTakip:cariToplam:Z6 : 0 -> —
- k1:vadeTakip:fatura:FZ6a : yok -> —
- k1:vadeTakip:fatura:FZ6b : yok -> —

**gp03-c5c-gider-odemesi-karsiligini-yaz.json**
- adim:kym:yazilan : — -> []
- adim:xd:durum : — -> ok
- k2:cari:M1:bakiye : — -> 50000
- k2:cari:M1:gecikmis : — -> 50000
- k2:cari:X1:bakiye : — -> -300000
- k2:cari:X2:bakiye : — -> 0
- k2:cari:X2:gecikmis : — -> 0
- k2:hareket:xa:kalan : — -> 300000
- k2:projeksiyon:cari : — -> 2
- k2:projeksiyon:cariToplam:X1 : — -> -300000
- k2:projeksiyon:cariToplam:X2 : — -> 0
- k2:projeksiyon:hareket:m1o : — -> {'amount': 50000, 'date': '2026-11-10', 'direction': 'in'}
- k2:projeksiyon:hareket:xa : — -> {'amount': 300000, 'date': '2026-10-01', 'direction': 'out'}
- k2:projeksiyon:hareket:xo : — -> yok
- k2:takvim:cariKalemSayisi : — -> 2
- k2:takvim:hareket:m1o : — -> {'amount': 50000, 'dueDate': '2026-11-10', 'direction': 'in', 'label': 'Tahsil Edilecek Bo
- k2:takvim:hareket:xa : — -> {'amount': 300000, 'dueDate': '2026-10-01', 'direction': 'out', 'label': 'Ödenecek Borç',
- k2:takvim:hareket:xo : — -> yok
- k2:vadeTakip:hareket:m1o : — -> {'amount': 50000, 'date': '2026-11-10', 'direction': 'in'}
- k2:vadeTakip:hareket:xa : — -> {'amount': 300000, 'date': '2026-10-01', 'direction': 'out'}
- k2:vadeTakip:hareket:xo : — -> yok

**k48-06-c5c-avans-payi-kilitsiz-ve-mf-20-01.json**
- k1:cari:VC:gecikmis : — -> 5000
- k1:kart:fatura:FVC:kalan : — -> 65000
- k1:kart:fatura:FVC:kapali : — -> False
- k1:kart:fatura:FVC:toplam : — -> 90000

## SÜRÜCÜ İÇİN
- Yeni işlem türü YOK. Var olan işleme yeni kullanım: `odeme_duzenle {gider:true}` işaretsiz ödemede (gp06), `karsiligini_yaz` işaretli ödemede (gp06) ve şüpheli caride `odeme {gider:true}` (gp05).
- Yazılmaya başlayan anahtarlar: karşı yönlü kalemli caride `kart:<no>:kalan`, `kart:fatura:<F>:{kapali,toplam,kalan}`, `cari:<ad>:gecikmis`.

| Devir eşi (31.12.2026) | Şu adımlardan sonra devredilir | Devirden sonraki adımlar |
|---|---|---|
| k49-01, -02, -03 | 10.12 adımları (a-*, y-*, s-KJ) | t-KC (05.01), a-KF (10.01), i-KG ve x-KI (12.01) |
| k49-04, -05 (kilitli), -06, -07 | şüpheliye alma; SH'de fb-SH | t-* (05.01). -04 / -05'te t-SB ve kilit dosyada önde durur, tarihi 05.01 |
| k49-08, -09, -10 | k-AH | yok |

Öbür yeni senaryolarda devir eşi yok: k49-12 – k49-14, k49-16, k49-17 ve gp04 – gp07 2026 içinde okunuyor, k49-11'in adımları 2027'de. k49-15 ve k49-18 istenirse f-* / z-* sonrası devredilebilir.
Kurulamayan kurguların tablosu: KARARLAR.md §61, "1.3", "1.6", "1.7", "1.8", "1.9".

## DERS 59 — hangi yanlış kod bu testi geçerdi?
| Kurgu | Yanlış yol ve verdiği sayı |
|---|---|
| k49-01 – -03 | karşı kalemi saymayan 900; son taksitten düşen 20.02'de 300; tahsilat sayan EKH Ödenen 100; kart başına ayrı mahsup KE'de 400 / 600. 20.01 tek başına gecikmişi AYIRT ETMEZ |
| k49-04 – -07 | fazlayı 120'ye yazan SD / SE'yi reddeder; şüpheliden düşmeyen sınırı 500 bırakır; hepsini şüpheliden düşen SC'de 200, SH'de 500 |
| k49-08 – -10 | avansı unutan Kalan 600; son taksitten düşen taksit Ödenen'inde ayrılır |
| k49-11 | ödemeyi sayan HA'yı gönderir; Diğer'i tümden eleyen HB'yi göndermez; her ödemeyi çıkaran HF'yi göndermez |
| k49-12 – -14, -16 | sona atan 1.300 / 1.500, 0 / 2.000 / 300. Bakiye ve gecikmiş k49-12, -13'te AYIRT ETMEZ, yalnız fatura açığı ayırır |
| k49-15, -17, -18 | farkı son taksite yazan 20.01'de 600 / 600 (doğrusu 640 / 400) |
| gp04 | eski ölçüyü taşıyan −3.000, bugünkü görüntüyle ölçen 0 (doğrusu −1.000) |
| gp05, gp06 | Müşteri'de yazan 0; şüpheli payı borç sayan 1.400; ödeme günündeki ölçüyle −4.000; büyütmeyen 3.000 |

## Mutantlar (hepsi DEĞERLE; kb-1-mutant.txt)
| Mutant | Yanlış kural | Bozulan elle denetim | İlk |
|---|---|---|---|
| 507 | karşı kalem kartı kapatmaz | 102 | d19 KN4 Kalan 900 (700) |
| 508 | son taksitten kapatır | 14 | k49-02 KA gecikmiş 300 (200) |
| 509 | fazla şüpheliden düşmez | 139 | d47 z6t1 ret (ok) |
| 510 | Diğer'in ödemesi hatırlatmaya girer | 9 | k49-11 HA gider |
| 511 | Müşteri'ninki de çıkar | 8 | k49-11 HF gitmez |
| 512 | cari değişince eski ölçü taşınır | 4 | gp04 G2 −3.000 (−1.000) |
| 513 | karşılık büyümez | 2 | gp06 GB 3.000 (0) |
| 514 | Düzenle sona atar | 10 | k49-12 1.300 (400) |

## Okunan dosyalar
Ana depodan yalnız kod-kb-1-istem.txt ve kb-1-girdi.md; kendi ağacımdan `test/bagimsiz/cari/` içinde KARARLAR.md, model.py, oz-test.py, uretici.py, senaryolar/. Program kodu, program testleri, öbür kâhinler, YAPIM-ASAMASI.json, BILINEN.json, kos.mjs ve iş listeleri OKUNMADI.
Bağlama kendiliğinden yüklenen CLAUDE.md dışında kural kayması yok.
