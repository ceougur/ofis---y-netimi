<!-- kb-1 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T06:38:48 UTC) -->

# CARİ KÂHİNİ BAKIMI 49 (kb-1) — SONUÇ

Bakım bitti, öz test iki saat diliminde geçti. Girdinin 1.1, 1.2, 1.4 ve 1.5'i modele işlendi. 1.3, 1.8 ve 1.9'da kural zaten doğruydu; yalnız dilde kurulabilen kurgular eklendi. 1.6 ve 1.7 dilde kurulamıyor, sayıları KARARLAR §61'in elle tablosunda. 22 yeni senaryo (k49-01 … k49-18, gp04 – gp07) var; 7 eski senaryonun elle tablosu değişti, 8 yeni mutant (507 – 514) eklendi. Sizden bir kullanıcı sorusu ve üç baş mimar konusu bekliyor.

- **Ana yanıt commit'i:** 58ec2a9ba (06:38 UTC)
- **Yedek dalının ucu:** `claude/ajan-255-kb-1` = 2b390193d (uzakta aynı)
- **Rapor:** `/home/user/ofis---y-netimi/.claude/worktrees/agent-a7810f05be1cedcd8/docs/devir/2.5.5-DEVAM/kb-1-rapor.md`. Değişen anahtarların tam listesi, sürücü tablosu, ders 59 ve mutant tabloları orada.

## Kanıt
- **Kural yorumu ve elle sayılar** koddan önce ayrı commit'te: 24684f4cc.
- **Öz test (58ec2a9ba):** UTC 23442/23442, çıkış 0. Europe/Istanbul 23442/23442, çıkış 0.
- **Taban öz testi (eski kâhin, UTC):** 22447/22447.
- **Eski kâhin kırmızısı:** 1037 denetimin 311'i, nedenleri raporda.
  - gp06'nın kırmızısı değer değil, "senaryo hatası": eski kâhinde o kural yoktu.
  - Zaten doğruydu: k49-08 – k49-10, k49-12 – k49-18, gp07; k49-01 – -03'te KG ve KI; k49-04 – -07'de SC ve SH.
- **Fark (209 eski senaryo):** beklenmeyen 0. Kural 2.5.0'da değişenler d19, d27, d34, d43, d47, gp03 ve k48-06; d30'da yalnız belirsiz satırının sözü değişti. 2.4.9, 2.4.6, 2.4.5 ve 2.4.4'te fark 0.
- **Rastgele fark:** 100 senaryoda (5 üretici × tohum 6–25) yalnız beklenen üç sınıf çıktı.
- **Mutantlar:** 507 – 514'ün hepsi değerle yakalandı.
- **İlk tam öz test (98153fd39) 4 denetimde kırmızıydı**, 58ec2a9ba'da giderildi:
  - SUS mutantı 446 dişsiz kalmıştı; gp07 eklendi.
  - Mutant 388 ödeme satırında çöküyordu.
  - "Hatırlatma tutarı = Gecikmiş Borç" değişmezi 2 denetimde düştü. 1.4 A gereği Diğer türünde gevşetildi: fark en çok carinin etkin ödemeleri kadar olabilir. Müşteri'de tam eşitlik sürüyor. Dar kontrolde bakılmalı.

## KULLANICIYA SORULMALI
Müşteri karttan 1 taksit ödedi, sonra para geri verildi. Hangi taksit yeniden açılır? (1.6 (c); bakiye hepsinde 500, kodlanmadı)
- **A)** O paranın kapattığı taksit: 100 / 300 / 100, gecikmiş 20.01'de 100, 20.02'de 400. **Önerim bu.**
- **B)** En son taksit: 0 / 300 / 200, gecikmiş 0 ve 300.
- **C)** Uç durum böyle kalsın (BİLİNEN SINIR).

## BAŞ MİMAR KARARI GEREKİYOR
1. **1.5 (3 b), eski kararla çelişki riski.** Girdi "yeniden avans doğarsa karşılık büyür" diyor; S-PG-8 = A ise "A kayıtta sabit" diyor. Kendiliğinden büyüme ikincisiyle çelişir. Kâhin yalnız kullanıcının yeniden Karşılığını Yaz demesini yazdı (önerim); aradaki an denetlenmiyor.
2. **1.8 (k) ve 1.9 (c)** ana oturumun yorumu. Seçilen şıkla çelişmiyor, kullanıcıya gösterilmeli.
3. **1.3 (g)'de** "05.12 bağsız 350", (e)'deki 250'nin yerine okundu; doğrulanmalı.

## DOĞRULANMADI
`npm run test:kahin-cari`, tam mutasyon koşusu ve geniş tohum taraması ana oturumun; koşulmadı.

## DENENMEYEN
- **Yalnız elle tabloda:** 1.3 (a)–(g), 1.6, 1.7, 1.8 (a) (c) (e) (f) (g) (i) (j) (k), 1.9 (a) (b) (c) (e) (f) (g) (h), WhatsApp ekstresi, çek / senet / ciro ödemesinin karşılığı.
- **1.8'in dildeki kurguları:** fatura vadesi dilde olmadığından vade = belge günü (02.11).
- **Müşteri türünde Karşılığını Yaz:** girdide durum / neden kodu yok, `adim:<id>:durum` yazılmıyor.
- **Kart Kalan'ı şu hâllerde yazılmıyor:** dönem kilidi, fatura iadesi, tabloya bağlı cari, Ödeme + stok iadesi, karta girmiş faturaya bağlı ödeme, karttan önce borcu kartın altına indiren karşı kalem (d30).
- **SONRAKİ SÜRÜME:** şüpheli caride sonradan Karşılığını Yaz SUS sürüyor.

## SÜRÜCÜ İÇİN
- **Yeni işlem türü yok.** Yeni kullanımlar:
  - `odeme_duzenle {gider:true}` işaretsiz ödemede (gp06)
  - `karsiligini_yaz` işaretli ödemede (gp06)
  - şüpheli caride `odeme {gider:true}` (gp05)
- **Karşı yönlü kalemli kartlı caride artık yazılan anahtarlar:** `kart:<no>:kalan`, `kart:fatura:<F>:{kapali,toplam,kalan}`, `cari:<ad>:gecikmis`.
- **Yapım aşaması listesi** bu bakımla yeniden üretilmeli; ben açmadım.

| Devir eşi (31.12.2026) | Hangi adımdan sonra | Devirden sonrası |
|---|---|---|
| k49-01 – -03 | 10.12 adımları | t-KC, a-KF, i-KG, x-KI |
| k49-04 – -07 | şüpheliye alma; SH'de fb-SH | t-* (05.01); -04 / -05'te t-SB dosyada kilitten önce durur |
| k49-08 – -10 | k-AH | yok |

## Beyan
- Ana depodan yalnız görev metni ve kb-1-girdi.md okundu. Kendi ağacımdan KARARLAR.md, model.py, oz-test.py, uretici.py ve senaryolar okundu.
- Program kodu ve testleri, öbür kâhinler, YAPIM-ASAMASI.json, BILINEN.json, kos.mjs ve iş listeleri okunmadı. Kendiliğinden yüklenen CLAUDE.md dışında kural kayması yok.
- Arka plan işim yok; `/root/destek-ortam/kb-1` silindi. Öz testin tam günlüğü de onunla gitti, depoda yalnız özet satırları var (`docs/kanit/2026-12-24/kb-1-oz-*.txt`).
