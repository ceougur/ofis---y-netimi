GERİLEME / KARARA AYKIRI bulgu VAR (1 ORTA). Kod: t254-d2t2 = 5820ee129; eski t254-d1t2 = 71c647f21; 2.5.3 = ana-yk/son3; ikiz = yeni kod, devredilmemiş dosya.

## B1 — ORTA — Aynı vadeli iki kartta ödeme yanlış karta gidiyor
Aykırı olduğu karar: "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR"; "borç sırasıyla (vade ↑, belge tarihi ↑, kayıt sırası ↑)".
Örnek (E13): 01.12 kart A 300 (vade 01.03) · 05.12 kart B 100 (vade 15.01) · 10.12 şüpheliye 100 (B'nin taksiti) · devir · 10.01'de B'nin vadesi 01.03 yapılır · 12.01'de cariden tahsilat 100.

| 05.03'te | A kalan | B kalan | Gecikmiş |
|---|---|---|---|
| ikiz | 200 | 100 | 300, 2 adet |
| 2.5.3 | 200 | 100 | 300, 2 adet |
| eski | 300 | 0 | 300, 1 adet |
| yeni | 300 | 0 | 300, 1 adet |

- Borcu süren B kartı "Ödendi", eski tarihli A kartı ödenmemiş görünür. Vade Takip, Nakit Akışı, Geciken Taksitler, takvim ve Ekstre'nin 'Sıradaki taksit'i de böyle. Bakiye, Gecikmiş tutarı, 128 ve defter doğru.
- Otomatik Dağıt ile (E1), faturalı kartla (E1f), A'nın vadesi B'ninkine çekilince (E8), Şüpheliden Çıkar'dan sonra (E10) ve iki kartın da payı varken (E3) aynı. Ödeme olmadan yalnız adet yanlış: ikiz 2, yeni 1 (E12; 2.5.3 adedi 2, A'nın kalanını 200 gösterir).
- E11 (devirden önce bağsız 50 ödeme var) eski kodda DOĞRU, yalnız yeni kodda yanlış. Öbür örnekler eski kodda da yanlış; 2.5.3 E3t ve E12 dışındaki bütün örneklerde ikizle aynı.
- Devri Yenile düzeltmiyor (s96: 9 müşteri), ikinci devirde sürüyor (s95: 9 müşteri). 2.5.3 ile devredilip yeni sürümde açılan dosyada E3t dışındaki E1–E11 doğru.
- Sıklık: yönlendirilmiş 15 örneğin 11'i; rastgele 900 müşterinin 1'i (101-69: A'ya 01.05 vadeli 50'lik taksit eklenince B'nin 01.05 taksitiyle eşit vade; Gecikmiş adedi ikiz, 2.5.3 ve eskide 1, yenide 2; öneriyle 1).
- Kök: server/lib/obligation-queue.mjs:833-835 payı olan taksite `lead: 1` verir, :409 eşit vadede onu belge tarihine bakmadan öne alır. Taksit yeni vadeye taşınınca bu öncelik de taşınır. Yorum (3) bu yüzden karar metnine uymuyor.
- En küçük öneri: iki kalem de kart taksitiyse (`a.planId && b.planId`) :409 ve :410 atlansın; kartların kendi tarihi ve kayıt anı devirde korunuyor. Not defterindeki kopyada denendi: 15 örneğin 15'i ikizle aynı; s90'da D1c düzeldi, başka müşteri bozulmadı; 101-69'un adedi düzeldi, tohum 101'de yeni ayrışan müşteri çıkmadı. K1–K17 bu öneriyle KOŞULMADI.

## Yorumlar (1)–(7)
1. Tutar, 128 / 120 ve güncel vade: karşı örnek yok; eşit vadede sıra B1 yüzünden tutmuyor.
2. Karşı örnek yok.
3. ÇÜRÜDÜ (B1).
4. Kod yazıldığı gibi davranıyor; sonucu için aşağıdaki D5 sorusu.
5. 2.5.3'ün dosyası: yeni sürüme özgü 5 rastgele ayrışmanın ve D21'in hepsinde 2.5.3 de başka alanlarda ikizden farklıydı (bilinen sınıf). Mahsup Et bağının korunması ayrıca denenmedi.
6. Karşı örnek yok: payın satırı aday çıkmadı; seçilen fatura kalemi kabul edildi.
7. B1 (101-69) dışında yeni koda özgü 6 rastgele müşteri kaldı: 72-15, 102-65, 103-24 bilinen sınıflar; 73-67, 75-37, 103-8 kart iadesi (SONRAKİ SÜRÜME).

## Sınıf tablosu — ikizden ayrışan müşteri (tohum 71–76, 78, 101–103; 900 müşteri, 5 gün)
Alanlar: bakiye, taksit kalanları, kart Kalan'ı, Gecikmiş (tutar, adet, gün), şüpheli. Yeni sütunundaki kalanların 45'i satış iadelidir.

| Sınıf | Müşteri | 2.5.3 | eski | yeni |
|---|---|---|---|---|
| TOPLAM | 900 | 327 | 142 | 106 |
| 1 kart, şüpheli | 208 | 80 | 42 | 26 |
| 2 kart, şüpheli | 304 | 162 | 62 | 44 |
| 3 kart, şüpheli | 67 | 46 | 13 | 11 |
| 1 kart, şüphelisiz | 141 | 14 | 13 | 13 |
| 2 kart, şüphelisiz | 160 | 16 | 6 | 6 |
| 3 kart, şüphelisiz | 20 | 9 | 6 | 6 |
| yeniden dağıtma | 143 | 64 | 32 | 30 |
| taksit vade / tutar / silme | 339 | 132 | 55 | 34 |
| satış iadesi | 88 | 54 | 47 | 45 |

## Defter ve zincir
- 100 koşu dosyasında 388 Mutabakat Testi okuması, bozuk 0; devir ve yenileme hatası 0.
- İkinci devir (s81, 60 müşteri), Devri Yenile ×2 (s82, 60), kilit (s83, 60): yeni koda özgü ayrışma 0. Geri Al → yeniden devir (s85, 70): yalnız ikizle karşılaştırıldı; eski ve 2.5.3 koşulmadığı için gerileme hükmü yok.
- Mizan ikizden bazı tohumlarda ayrışıyor; eski ve 2.5.3'ün de koşulduğu tohumlarda aynı fark onlarda da var. s76 (100,00) ve s85'teki (13,00) 128 farkı betikten: 'ilk açık şüpheli kayıt' ikizde tahsil edilmiş eski kaydı, devirlide sonraki kaydı seçiyor.

## KULLANICIYA SORULMALI
Yok; B1 mevcut kararın uygulanmasıdır.

## ANA OTURUMUN BİLMESİ GEREKEN (bilinen sınıf, ama 'bilinenler' satırı eksik)
D5: iki kartın da şüpheli payı varken İKİSİ de yeniden dağıtılırsa (A 3×200, B 3×150, şüpheli 500, hiç ödeme yok) 20.02'de Gecikmiş ikizde 0, 2.5.3'te 0, eski ve yenide 75. Kart kalanları ikizde 600 / 450, yenide 250 / 300, 2.5.3'te 550 / 0. Yani "2.5.3'te daha yanlış" Gecikmiş için doğru değil. Bu fark getirmedi (eski = yeni) ama 2.5.4 getirdi. Karar: 2.5.4'te mi, BİLİNEN SINIR mı.

## SONRAKİ SÜRÜME
- Taksitlere bölünmemiş kalanı olan karttan devir sonrası satış iadesi: Gecikmiş ikizde 300, yenide 0 (R1; şüphelisiz kartta dört kodun devirlisi aynı). Şüphelili kartta 2.5.3 90, yeni 0, doğrusu 300 (R2).
- Bölünmüş kartta aynı iade bu farkla DÜZELDİ: R4 Gecikmiş 2.5.3 ve eskide 300, yeni ve ikizde 0.

## DOĞRULANMADI
Yok.

## DENENMEYEN
Excel / PDF çıktıları, mobil özet, tarayıcı ekranı; Mahsup Et'in satış faturası yönü; Mahsup Et bağlı payın korunması; Değersiz Yaz ve kilit + ikinci devir birlikte; TZ=Europe/Istanbul; tohum 77'nin eski kodu, tohum 84. Geciken Taksitler raporu 200 satırda kesildiği günlerde karşılaştırılmadı. Tohum 71 ve 72'de Mahsup Et'li müşteriler ayrışma listesinden çıkarıldı (betik seçimi arada değişti). Farktaki testler ve tam npm test koşulmadı (görev gereği).

## Betikler (/root/destek-ortam/dk-ik3/b)
kos1.mjs (koşucu), uret.mjs (tohumlu üretici), yon.mjs / yon2.mjs / yon3.mjs (D, E, R örnekleri), kiyas.mjs, tablo.mjs, sinif.mjs; çıktılar c<tohum>-<kod>.json. B1'i göstermek için: `node tablo.mjs 97 siz v253 eski yeni oneri`.
