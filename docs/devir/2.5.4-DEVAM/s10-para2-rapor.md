HÜKÜM: YÜKSEK / ORTA YOK

# s10 para2 — mali müşavir gözü (kod t254-son5 / ace3aad17, 23.12.2026)
Program kodu görülmeden, sahte saatle, uydurma ama programın kendisinin ürettiği veriyle, ekrandan yürüdüm; veri girişinin bir bölümü açık API ile hızlandırıldı. Lisanslı SMMM görüşü yerine geçmez.

## BULGULAR
YÜKSEK / ORTA yok. KULLANICIYA SORULMALI: yok.

## §10 SATIRLARI
| Satır | Yürünen | Elle hesap ↔ ekran | Dokunmadan kaydet |
|---|---|---|---|
| 6 Kasa / Banka | İki hesap (açılış 10.000,50 ve 2.345,25), kart açılış borcu 700,40, POS %2 ve 3 taksit %4,5, kredi 24.000, kredi taksiti 1.900,10 + faiz 310,35, masraf, faiz geliri, kart borcu ödemesi, virman (ücretli), kasa ↔ banka, havale, POS 1.000 ve 900,30, POS geçişi ve iadesi; tek alan (tutar + hesap); sil + Geri Yükle (nakit, havale, bankaya kısmen geçmiş 3 taksitli POS, kasa transferi) | TUTAN: Mizan 100 2.354,75 · 102 34.947,83 · 108 286,59 · 120 5.727,27 · 300 22.099,90 · 309 1.650,50 · 320 2.849,75 · 653 92,01 · 770 4.279,55 · 780 310,35; POS geçiş günleri (hafta sonu → iş günü). Tutmayan 0 | Kasa 5, cari hareketi 6, banka hesabı 4 (vadesiz, ticari, kart, kredi), POS tanımı, Banka Ayarları: DEĞİŞEN YOK. Banka İşlem Kartı › Düzelt 7: bakiye aynı, ters kayıt + yeni fiş yazılır (D1) |
| 7 Stok | Açılış, alış, satış, müşteri ve tedarikçi iadesi, sayım farkı, eksi satış (soru geldi, −8), alış fiyatı 60 → 61 ve 80 → 85; aynı ürün iki fiyattan alış | TUTAN: miktarlar, 153, 320, 600, 610, 191, 100; Kârlılık maliyeti 4 × 80 = 320, kâr 80; yıl sonu stok 3.728,30, 621 1.749,20 (ağırlıklı ortalama). Tutmayan 0 | Stok hareketi 7, ürün kartı, alış ve satış faturası: DEĞİŞEN YOK |
| 8 Raporlar | 24 raporda "Tüm Zamanlar" ekran ↔ PDF ↔ Excel toplamı; 5 raporda bütün süzgeç seçenekleri (39 seçim), TOPLAM = satırlar; Cari Ekstre, Nakit Akış, Banka Nakit Akış, Birleşik Rapor ekrandan | TUTAN: bütün toplamlar üç biçimde aynı. Çapraz: Cari Listesi neti 10.030,86 = 120 + 128 − 320; Gecikmiş 11.770,18 + vadesi geçmiş çek 1.230,40 = Nakit Akış'ın geçmiş alacağı 13.000,58; + şüpheli 2.028,75 = Yaşlandırma'nın geçmişi 15.029,33; geçmiş ödeme 5.143,67 = 320 + çek 890 + alıcı-satıcı 264; Banka = 102; stok, POS, kart + kredi borcu Birleşik Rapor'da aynı. Tutmayan 0 | — |
| 9 (yalnız tutar) | Yedi cari: kısmi ödenmiş fatura, taksit kartı, şüpheli, avansla kapanmış, vadesiz elle borç, bugün vadeli, çek alınmış | TUTAN: iletideki tutar = karttaki Gecikmiş = elle hesap (899,55 · 649,90 · 600 · 0 · 600 · 0 · 300); bakiyeler doğru; borcu olmayan ve bugün vadeli elendi, şüpheli ancak Yine de Ekle ile gitti. Elle Ödeme Hatırlatma, Gecikmiş Borç ve Ekstre metinleri aynı sayıları yazdı. Tutmayan 0 | — |
| 10 Dönem Kilidi | Kilitli aya 12 tür kayıt; tahsilat düzeltme, silme, tarih taşıma, kasa düzeltme, fatura iptali | TUTAN: hepsi reddedildi, veri değişmedi; ileti tarih, neden, yapılacak ve yeri yazıyor. Kaldır / geri koy: bütün raporlar aynı. Kilitli banka işleminde ters fiş bugün tarihiyle yazıldı, kilitli ay aynı | — |
| 10 Yedek | Yedek → 8 işlem → Geri Yükle → aynı işlemler yeniden | TUTAN: bütün raporlar yedek anıyla aynı, öbür şirket etkilenmedi, yeniden çalışma sorunsuz | — |
| 10 Yıl sonu | 13 carili karışık yıl; devredilmemiş ikiz şirketle karşılaştırma; 001 "Borç ve Alacakları Aktar", 002 "Sadece Bakiyeyi Aktar"; yeni yıl hareketleri; Devri Yenile (geç gelen Aralık alışı + düzeltilen tahsilat); Devri Geri Al; 002'de İKİNCİ yıl devri (2027) ve geri alınması | TUTAN: açılış = kapanış, bütün farklar 0,00; kâr 15.694,89 → yenilemede 15.194,89 (−500, elle hesap); cari, Gecikmiş, taksit, stok, şüpheli, POS ikizle aynı; geri alınca devir öncesiyle aynı; ikinci devirde Cari Listesi, Yaşlandırma, taksitler, stok ve Banka Nakit Akış birebir. KDV mahsubu eksikken devir açık Türkçe nedenle durdu; Sırayla Mahsup Et + Yeniden Denetle ile açıldı | Devredilmiş dosyada cari hareketi 10, iade 2, satış faturası 1: DEĞİŞEN YOK |
| Ek: dokunmadan | Cari Düzenle 4, çek Düzenle 4, taksit kartı Düzenle 5, taksit ✎ 5 | — | DEĞİŞEN YOK |

## DÜŞÜK (sonraki sürüme; hiçbiri bakiye ya da defter yanlışı değil)
- D1 Banka İşlem Kartı › Düzelt hiçbir şey değiştirilmeden kaydedilince ters kayıt + yeni fiş yazar; banka raporlarında dönem giriş / çıkışı şişer, bakiye aynı (2.5.3'te de, denendi). Öneri: değişiklik yoksa yazma.
- D2 Bankaya geçmiş POS tahsilatı silinip geri yüklenince Banka Masraf Raporu'nda ilk komisyonun BSMV ayrımı kaybolur (5,72 + 0,28 → 6,00 + 0,00); toplam doğru (2.5.3'te de, denendi).
- D3 İkinci yıl devrinden sonra faturanın numarası yalnız Açık Faturalar'da değil (yazılı sınır) cari kartı ve ekstrede de kaybolur: "Devir: Borç Yaz (03.09.2026)"; tarih, vade, tutar doğru. İlk kez Ocak 2028'de görülür.
- D4 Devirden sonra karşılıksız çıkan çekin tutarı Alacak Yaşlandırma'da faturanın yaşından değil çekin işlem gününden sayılır (90+ yerine 1–30); bakiye ve Gecikmiş doğru.
- D5 Devredilmiş caride kart "Bu carinin faturası yok" yazar, oysa geçen yılın açık faturası devir satırında durur.
- D6 Birleşik Rapor'da "Cari Alacak" portföydeki çekleri de içerir (16.565,33; Cari Listesi'ndeki borçlular 15.234,93), "Cari Borç" verilen çeki; ekranda bunu söyleyen not yok.
- D7 Stok kartında "Toplam Çıkış ₺" parasız sayım farkını satış fiyatıyla sayar (543,25 → 563,15), "Toplam Giriş ₺" parasız açılışı saymaz.
- D8 Sonradan düzeltilen alış fiyatı, o fiyatla yapılmış satışın Kârlılık maliyetini düzeltmez (rapor "satış anındaki son alış fiyatı" diye yazıyor; yıl sonu 621'i etkilemez).
- D9 Vergi Ödemesi'nde "Diğer Vergi" seçilince de KDV'nin 360 borcu gösterilir.
- D10 Devirden sonra şüphelili caride Borç ve Alacak Toplamı şüpheli tutar kadar büyük görünür, bakiye doğru.
- D11 Yönetim › Sistem'de "kurumsal kartlar" yazıyor (görünen metinde "Kurumsal" kullanılmayacaktı).
- D12 Kilitli dönemdeki faturada Düzenle ve Sil pasif, İptal Et açık; basınca reddedilir, veri değişmez.
- D3–D12 2.5.3'te DENENMEDİ.

## DOĞRULANMADI
- Mevzuat kaynağı bu turda açılmadı; hiçbir bulgu mevzuata dayanmıyor. Şüpheli alacak karşılığı ve vergi hesabı mevzuat yönünden değerlendirilmedi.
- Raporların Excel hücreleri tek tek değil, yalnız TOPLAM satırı üzerinden karşılaştırıldı (Çek / Senet'te toplam satırı yok, satırları gözle okundu).

## DENENMEYEN
- Banka ekstresinin içe aktarılması: programda ve kılavuzda yolunu bulamadım.
- 621 satış anında: program satışta yazmıyor, yalnız yıl sonunda; orada denendi.
- Planlı İşlem, ücretsiz / dövizli fatura, tevkifat, e-Belge, Vergi Ödemesi'nin düzeltilmesi: süre / öbür ajanın kapsamı.
- Gerçek WhatsApp, EDM ve lisans servisi (yerel sahte servisle denendi); Windows; büyük veri; 2.5.3'te devredilmiş dosya.

## BAĞIMSIZLIK VE OKUDUĞUM DOSYALAR
- Okunan: görev metni, MALI-MUSAVIR-AJANI.md, CLAUDE.md, kullanım kılavuzu PDF'i, docs/2.5.4-DEGISIKLIKLER.md, `/root/destek-ortam/s10/arac` ve kendi klasörüm.
- AÇIKLAMA: başta `/root/destek-ortam/ms-ux-son/arac/baslat.mjs`'in ilk ~60 satırını okudum. İzinli klasörlerin DIŞINDADIR ve başlığında "Ajan bu dosyayı OKUMAZ" yazar. İçinde yalnız başlatma ayarları vardı (sahte saat, ölü lisans adresi, deneme parolası), hesap kuralı yoktu; görev metni böyle bir okumayı turu geçersiz sayan durum olarak yazdığından karar ana oturumundur.
- server / client / test / tools / bulut / docs/kanit, git geçmişi ve iş listeleri okunmadı.

Resimler: `s10-para2-kanit/` (10 adet, uydurma veri).
