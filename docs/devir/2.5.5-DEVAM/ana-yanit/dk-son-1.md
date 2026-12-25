<!-- dk-son-1 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T14:14:00 UTC) -->

**YÜKSEK / ORTA bulgu VAR: 1 YÜKSEK (Y1), 1 ORTA (O1).** İncelenen fark: t255-birlesim-2..t255-birlesim-3 (7e184a2b3).

**Y1 — YÜKSEK (F1'e ve S-255-29 = A'ya aykırı): 2.5.4'te kabul edilmiş bağlı tahsilat bu kodla açılınca şüpheli alacağı düşürüyor.**
- Adımlar (v2.5.4'ün gerçek koduyla): 01.10 fatura 600, 02.10 fatura 500, 06.10 1.100 Şüpheliye Al, 20.10 normal borç 400. 20.10'da, 10.10 tarihiyle ilk faturaya bağlı 800 tahsilat.
- v2.5.4 ve birlesim-2: bakiye 700, şüpheli 500, 120 = 200. Yeni: bakiye 700, şüpheli **300**, 120 = 400.
- Aynı düzende 500 Değersiz yazılmışsa Mutabakat Testi yeni kodda kırmızı ("kaydın kalanını 200,00 TL aşıyor"), öncekilerde temiz.
- Tahsilat günü gününe yazılsa da olur: sonradan geriye tarihli Şüpheliye Al yetiyor (500 → 366,67; f1b tohum 5).
- Aynı kök yeni kayıtta ret de üretiyor: 2.5.4'ün kabul ettiği geriye tarihli bağlı 600, 409 "sapma oluşturacaktı … yöneticinize bildirin" alıyor (`f3b.log`).
- Kök: `server/lib/bank/doubtful.mjs` cutOf (`normal = held.owed − açık`) normal borcu tahsilatın GÜNÜNDEN ölçüyor. Kabul kapısı `assertNormalRoom` (`server/routes/accounts.mjs`) BUGÜNDEN ölçüyor.
- Öneri: eksik tutar, kural gerektirdiği anda satıra yazılsın; yazılı olmayan satır 2.5.4'teki gibi okunsun.

**O1 — ORTA (P3'e aykırı): Devri Yenile'nin "taksitlerini yeni yılda değiştirdiğiniz için … karta dokunmadı" cümlesi yanlış nedenle çıkıyor.**
- 600'lük taksitli fatura, 03.01 iade 200, 05.01 devir, 08.01 iade iptali; 09.01'de kartta yalnız Sıra No değişiyor ya da kart kapatılıyor. İkisinde de taksit değişmedi ama cümle ikisini de sayıyor; kart 400'de kalıyor (ikiz 600). Kapalı karta da "taksit ekleyin" deniyor.
- Yer: `server/lib/devir/renew.mjs` CARD_TEXT / grownCards, `server/lib/devir/iletiler.mjs` 'kart-yeni-yilda-kaldi'. Öneri: ref_no CARD_TEXT'e girsin, kapatılmış kart kendi nedeniyle söylensin.

**İddialar**
- G1, G2: çürütülemedi (gerçek tarayıcı; iki resme baktım). Bankasız muhasebe karşılığı yazıyor; tutar / tarih / yol 403.
- P1: çürütülemedi; üç Yenile'de (üçüncüsü kayıt defteri kaybından sonra) kararla dönen kartlar dışında fark yok.
- P2: çürütülemedi; 2.5.4 ile devredilmiş 24 hücrede 19 iade kaydı düzeldi, ikizden uzaklaşan yok. İlk iadesi iptal edilen kartta gecikmiş tutar ikizle aynı, taksit dağılımı değil.
- P3: çürüdü (O1). 'İki yerde' durması yalnız koddan okundu.
- F1: çürüdü (Y1). Üreteç: 9 tohum, yan yana 2.605 istek.
- F2: reddedilip artık kabul edilen 14 istekte 120 eksiye düşmedi; önerilen tutar 5 / 5 kabul edildi. İstisna Y1'in ret yolu.
- T1: `bagli-fazla-tahsilat-255` Y1'i, `devir-goz-255` O1'i geçiriyor; telefonu / grubu CARD_TEXT'ten çıkaran kod da geçer. Gider testlerinde okuyarak boşluk bulmadım; mutasyon koşulmadı.

**Karar çelişkisi:** Y1 ↔ S155 = A (`docs/2.5.0-IS-LISTESI.md:510`), AYNEN: "TOPLAM ölçü kalsın — tek kural, bütün kayıt türlerinde (tahsilat, çek, alacak, iade, silme, geri yükleme) aynı". Tarih ölçüsü orada reddedilen B seçeneğiydi. Arama S numaralarıyla yapıldı, belgeler baştan sona okunmadı.
**KULLANICIYA SORULMALI:** yok; mevcut kararlar Y1'i yanıtlıyor.
**SONRAKİ SÜRÜME:** O1'deki uyarı ikinci Yenile'de çıkmıyor (kart hâlâ eksik) · toplu pencerede yenileme de düşerse seçim kaybolur (koddan okundu).
**DOĞRULANMADI:** yok.
**DENENMEYEN:** 001'in devri; oturumda düzeltmeli Yenile; bağlı fazlalı müşterinin devri / Yenile'si; 390 piksel; Windows; süre ölçümü.

Süre: 60 dakikayı birkaç dakika aştı (koşu sırası beklendi). Arka planda işim kalmadı.
Rapor: `/home/user/ofis---y-netimi/.claude/worktrees/agent-a8d4c4cc05c11c899/docs/devir/2.5.5-DEVAM/dk-son-1-rapor.md`; betikler ve kütükler `/root/destek-ortam/dk-son-1` (Y1: `b/f1hedef.mjs`, `b/f3.mjs`; O1: `KART=1 b/p.mjs`).
Yedek dalı: `claude/ajan-255-dk-son-1` = 4fa707139.
