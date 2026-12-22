# DAR KONTROL dk-msux — KARAR METİNLERİ (2.5.3 MS / UX düzeltme turu; ana oturum yazdı, 21.12.2026)

Bu dosya dar kontrolün TEK karar kaynağıdır (CLAUDE.md ders 5, 40, 43). Kullanıcının sözleri AYNEN tırnak içinde.

## A. DEVİR NEDEN DURDU (ürün kuralı — kullanıcı 27.11.2026 11:39 UTC)
Kullanıcı AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek olarak bunuda uygula."
Kural: devri durduran HER neden (ön denetim, hesap tutarsızlığı, uygulama hatası, geri alma / yenileme reddi) kullanıcıya açık Türkçe cümleyle yazılır — ne oldu (kayıt / cari / tutar /
tarih), devir neden duruyor, ne yapmalı, nereye gidilecek; iç kod / İngilizce ileti yok; birden çok neden birlikte; Devir Raporu'nda da.

## B. DEVRİ YENİLE (docs/devir/DEVIR-PLANI.md G7 — planın metni AYNEN)
"Devri Yenile akışı: yetki system.manage + gerekçe (denetim izi) → arşiv BAKIM KİPİNDE yazılabilir tam şirket örneği (arka plan yazıcıları ve GET'te yazan yollar kapalı: runRepeats,
ensureTestStart) → düzeltme (geç gelen Aralık faturası, Aralık KDV mahsubu) → arşiv yeniden kilitlenir ve donar → yeni yılın devir satırları G1 mekanizmasıyla yeniden üretilir →
değişmezler → Devir Raporu (önceki ↔ yeni farkı). K sonrası girilmiş kayıtlar korunur; kapama okumada yeniden hesaplanır; Kasa / banka eksiye düşerse uyarı raporu."
Kılavuzun kullanıcı kararıyla konmuş cümlesi (BM-SORU-3 (2) — kullanıcı "A" önerisini uyguladı): "Ocak'ta fiyat değiştirmeden önce geçen yıla Dönem Kilidi koyun" (devirden önce).

## C. DÖNEM KİLİDİ GİDİP GELİNCE KART (S-P1C-1 = B — kullanıcı 18.12.2026 04:45 UTC, AYNEN: "Önerilerini uygula")
"kilit kalkınca kayıtla küçülen kapsayan kart, kilit yeniden aynı / ileri bir güne alınınca ilk kilitteki hâline döner; sonuç kilidin geçmişine bağlı olmaz."

## D. DEVİRLİ = DEVİRSİZ (S-KD3-3 = a — kullanıcının 27.11.2026 20:26 yetkisi: "bir süre ekran başında olmayacağım. sorularına baş mimar önerilerini uygula")
"devir açık faturayı fatura görünümündeki kalanıyla taşır — Açık Faturalar devirli = devirsiz."

## E. BU TURUN KAPSAMI (kullanıcı 21.12.2026)
Kullanıcı AYNEN: "çıkan bulgu ve düzeltmeleri ana oturumda kendin yap gerçekten bir hataysa" ve "Düzeltme turu çıkarsa ana oturumda sen yap". Son aday mali müşavir + UI/UX incelemesinin
üç bulgusu düzeltildi:
- (E1) Devirden önce geçen yılın sonuna kadar Dönem Kilidi konmuş dosyada Devri Yenile oturumu geçen yılın hiçbir kaydını kabul etmiyordu; ret iletisinin iki adımı oturumda uygulanamıyordu;
  tek çıkış Devri Geri Al'dı. BAŞ MİMAR KARARI (kullanıcıya gösterilir, değiştirebilir): oturumun üstündeki şeride 'Dönem Kilidi' düğmesi eklendi; kilit YALNIZ oturumun kopyasında değişir;
  çalışma yılının kilidi ve Yönetim'deki kurallar aynı. Beklenen: aynı adımlar (kilidi geriye al → düzelt → kilidi geri koy) devirden ÖNCE yapılmış olsaydı devrin üreteceği yeni yılla
  BİREBİR aynı sonuç (açılışlar, bakiyeler, kart, raporlar).
- (E2) Devri Başlat ön izlemeden sonra araya giren kayıtla durunca neden ekranda bir an görünüp siliniyordu → neden Ön Denetim'in üstünde kalır (Yeniden Denetle / İleri / Geri / Vazgeç'e kadar).
- (E3) Devirli dosyada + Tahsilat / − Ödeme formunun 'Kapatılacak Fatura' seçeneğindeki 'Kalan', faturaya bağlanmadan girilmiş yeni yıl tahsilatını / ödemesini düşmüyordu (6.000 ↔ devirsiz
  5.000) → devirsiz faturanın açığıyla aynı sayı (D kararı). Kaydın kapanma sırası / kuralı DEĞİŞMEDİ; yalnız seçeneğin gösterdiği sayı.
KULLANICI KARARIYLA SONRAKİ SÜRÜME ÖNERİLEN (bulgu olarak YAZMA): devirden önce şüpheliye alınmış faturaların devirli dosyada Açık Faturalar'da ve 'Kapatılacak Fatura'da görünmemesi.
