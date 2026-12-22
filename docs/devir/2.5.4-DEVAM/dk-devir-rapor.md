SÜRÜYOR — hüküm bölümler bitince yazılır (dar kontrol, 2.5.4 `devir` paketi; ağaç t254-dalga1 = 112c03d62, fark t254-taban..990372f3f)

Betikler: /root/destek-ortam/dk-devir/b (api, gecis, u-kilit, u-nereye, u-geri, pdfb). Eski kod: /root/destek-ortam/dk-devir/eski (server + client, t254-taban ile `diff -rq` farksız).

## Biten bölümler
- (a) İleti kataloğu: programın kendi testlerinin ürettiği 51 ileti / 39 değişik neden kodu, eski ↔ yeni: yalnız 3.1'in adım cümleleri değişti; kod, seviye, başlık, tutar, tarih, nereye aynı (iki kayıtta aynı kalemlerin sırası rastgele kimlikten; WhatsApp cümlesi öbür paketin).
- (a) `yenileAdimi`: bütün katalog iletilerinin adımları eski ↔ yeni çevrildi; oturumda "Yeniden Denetle" kalan üç adım (bekleyen-geri-yukleme, degismez) eskide de "Ön İzleme'yi…" olarak çevrilmiyordu; Devri Yenile bu iletileri kendi metniyle yazar (iletiler.mjs:1086–1100).
- (c) Geri Al sonucu, ekranda: sayfa iş sürerken yenilenince 'tamam'; sayfa kapalıyken bitince Durum satırı; ikinci yöneticide aynı satır, 001'de yok; yarıda kesilince neden + kart, sonra yeniden geri alınca 'tamam'; 001'de sonuç ucu 3 kez 502 verince bekleyip 'tamam'.
- (g) Beklentisi değişen testler 3.1 / 3.3 / 3.6 kararlarıyla açıklanıyor.

SÜREN KOŞU: api (eski / yeni), gecis, u-kilit, u-nereye, u-geri6, pdfb — sırada.
