YÜKSEK / ORTA bulgu YOK. DÜŞÜK 1.

# Dar kontrol (günlük iş) — Gider Ödemesi'nin ölçüsü, geçen yılın kâr payı, taksit makbuzu, + Tahsilat ipucu
Fark 97186b3a4..fa3c50780. Betikler: docs/devir/2.5.5-DEVAM/dk-olcu-2-betik/ (KOK = kod kopyası; çıktılar /root/destek-ortam/dk-olcu-2/*.log).

## Bulgu
**DÜŞÜK-1 — Kart kısmen başka kayıtla kapanmışsa taksit makbuzunda uzun müşteri adı bir sözcük daha erken kesiliyor (gerileme; D5).**
Şartlar (3): (1) taksit kartının makbuzu; (2) kartın bir kısmı Alacak Yaz / alış / iade ile kapanmış; (3) ad iki satırı doldurup taşıracak kadar uzun (örnekte ~80 harf).
Adım: uzun adlı kart 1.234.567, Alacak Yaz 123.456, kart tahsilatı 102.880, makbuz PDF'i. Önceki kod: "… Taşımacılık ve Lojistik Hizmetleri"; yeni kod: "… Taşımacılık ve Lojistik". İki kodda da ad ikinci satırda
"…" olmadan kesiliyor; yenide değer kolonu 126'dan 135'e kaydığı için daha erken. Para, defter, öbür makbuzlar etkilenmez. Yer: server/lib/plan-report.mjs receiptPdf (V kolonu). Öneri: geniş kolon yalnız kapanan
tutar satırlarında kullanılsın ya da ad üç satıra izin alsın. Betik i.mjs.

## İddialar
- D1 DOĞRU: denetlenen 700 rastgele cari (3 tohum) + elle hücreler; bakiyesi >= 0 olan carilerde gider = ödemenin tamamı, bakiye aynı, kapanmış fatura yeniden açılmadı (fatura kalanı önce / sonra okundu).
- D2 DOĞRU: açık borç + alınan para = alacaklı bakiye; cümle = kaydedilen (sunucu yanıtı, üç iş ekrandan).
- D3 DOĞRU (tek ödeme; kutu kaldırılınca eski hâl, sil + geri yükle aynı). İki ve daha çok unutulmuş ödeme YENİDEN ESKİYE işaretlenirse toplam gider değişebilir: önceki kodda da aynı (SONRAKİ SÜRÜM 1).
- D4 DOĞRU: aynı 160 cari devirsiz + kilitli ↔ devredilmiş dosyada: açık, alınan, gider (iki ay), bakiye 160/160 aynı. Devri Yenile'de 60 caride Aralık ödemesi işaretlendi: gider ve yeni yıl bakiyesi beklenen.
- D5 DOĞRU (DÜŞÜK-1 dışında): kâr payı K1 570.2026 100.000 / 590 75.000 (önceki 95.000 / 80.000); kapananı olmayan ve Mevcut Borç makbuzu ile bütün Taksit Ekstreleri önceki kodla yazı yazı aynı; ipucu tarayıcıda okundu.
- D6 DOĞRU: bütün koşuların sonunda yeşil (her tek adımda değil, koşu başına bir ya da iki kez okundu).
Önceki kod aynı betiklerde kırmızı: 120 caride 72 uyumsuzluk; elle hücreler 2, 3, 4, 5, 6.

## Karar çelişkisi
Yok. Not: birbirini kapatmış Borç Yaz 3.000 ↔ Alacak Yaz 3.000 (ya da satış ↔ alış / iadesi) üstüne SONRAKİ gün 5.000 alınırsa program 3.000'i açık borç sayar, 3.000'lik kutulu ödemede gider 0 yazar. Bu S95 = A + S97
gereğidir (bağsız TAHSİLAT önceki günlerin netleşmesini geri açar; docs/2.5.0-IS-LISTESI.md:871, :878) ve önceki kodda aynıdır; ama baş mimar yorumu (a) bu durumu "yeniden açılmaz" diye okutuyor. Yalnız iadeli
çeşitlerde 84b0e6e35 farklıydı (açık 0, gider 3.000), değişiklik bu farktan önce gelmiştir. Betik e.mjs.

## KULLANICIYA SORULMALI
Ortağa yanlışlıkla 3.000 Borç Yaz girdiniz, Alacak Yaz ile düzelttiniz. Sonra ortak 5.000 verdi. Ona 3.000 maaş ödeyip Gider Ödemesi'ni işaretlediniz. A) 3.000 gider yazılsın, ortağa borcunuz 5.000 kalsın.
B) Bugünkü gibi: gider yazılmaz, borcunuz 2.000'e iner (form bunu kaydetmeden söyler; tahsilatın eski kapanmış kaydı açması kuralınızın sonucu). C) Uç durum böyle kalsın (BİLİNEN SINIR). Öneri: C; şart 3: kapanmış
çift, sonra alınan para, kutulu ödeme.

## SONRAKİ SÜRÜME
1. Unutulan ödemeleri yeniden eskiye işaretlemek (4 şart: alınan para + açık alış + en az iki kutusuz ödeme + ters sıra): 10.000 alındı, alış 6.000, ödemeler 8.000 ve 4.000 → tarih sırasıyla gider 2.000 + 4.000, bakiye
−10.000; ters sırayla 2.000 + 0, bakiye −6.000. Önceki kodda aynı. Çıkış: kutuları kaldırıp tarih sırasıyla işaretlemek (bu örnekte denendi, düzeldi). BİLİNEN SINIR önerisi.
   Aynı ailenin iki yönlü örneği (alış 5.000, 2.000 alındı, alış 8.000, satış 9.000, iade 5.000; 7.000 + 2.000 + 12.000 ters sırayla; betik j.mjs): baştan işaretlense gider 12.000, bakiye −2.000; tersten gider 10.000, bakiye 0,
   ama yeni ödeme formunun ölçüsü "alınan 2.000" der. Önceki kodda baştan da tersten de gider 3.000, bakiye +7.000 idi (bu fark onu düzeltmiş).
2. İlk ay kirası kutusuz + depozito + depozito geri geldikten sonra kira işaretlenirse gider 0 ("açık borcu kapatmış"); önceki kodda aynı. Kalan 10.000 depozito satırında "Verilen Avans" görünür; oradan işaretlenirse ön izleme gider
10.000 der (kaydı denenmedi; ay farklı olur).

## DOĞRULANMADI
- 591'e Açılış Eşleştirme'yle alacak yazılınca ikinci devirde 591'de 5.000 alacak bakiye kalıyor (K5; 580.2026 30.000 doğru). Bilanço'daki görünümü okunmadı.

## DENENMEYEN
Telefondan Ödeme (yalnız kod okundu); Gider Raporu'nun satırları (770 ve karşılık satırı okundu); 2.5.4 ile devredilmiş dosya; iki devir sonrası Gider Ödemesi; havale / kredi kartı ile ödeme; "İade / değersiz ile kapanan" satırlı
makbuzun resmi; uzun adla ekrandan makbuz; TZ=UTC ayrı koşusu; hız ölçümü; tam npm test (ana oturumda).
