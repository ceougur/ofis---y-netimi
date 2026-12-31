# 2.5.8 / RAPOR — raporlarda eksik satır, sütun ve uyarı (ET-10, ET-44, a3, a4, a13, ET-35, ET-26)

Ad: `rapor` · Dal: `ajan-258-rapor` · Taban: ana oturumun verdiği commit (DEVİR-SAYI ve KART A birleşmiş; ET-44 kartın sayısını oradan okur). Önce `ORTAK-KOD.md` okunur. Para çekirdeği DEĞİL: hiçbir hesap değişmez, yalnız raporun gösterdiği. GÖÇ YOK.
Dosyalar yalnız: `server/lib/report-center.mjs`, `server/routes/reports-defter.mjs`, `server/lib/account-ledger.mjs`, `server/lib/companies.mjs` (ya da routes'taki eşi), `server/routes/overview.mjs`'nin Birleşik Rapor başlıkları, `server/lib/financial-vat-facts.mjs`, KDV mahsup ön izlemesi. `invoices.mjs`, `accounts.mjs`, `plans.mjs` ve ekran dosyaları EKRAN ajanınındır. Gerçek yol taban commit'te aranır.
Planlar: `plan-arastirma/isler/rapor-ek/plan.md` (ET-10, ET-44) · `…/ekran-ek/plan.md` (a3, a4, a13) · `…/son-devir/plan.md` V3 (ET-35, `deneme-V3.patch`) · `…/son-uclar/plan.md` U3 (ET-26).

## Sıra (her adım ayrı commit)
1. **ET-44** (S-258-14, son satır): Taksit Kartları raporunda Alacak Yaz, iade ve mahsupla kapanan tutar kendi sütununda; her satırda Toplam = Ödenen + Diğer Kapanış + Kalan; ekran, PDF ve Excel aynı, alt TOPLAM = satırlar. Üç yolla kapanan üç kart, tutarları farklı.
2. **ET-10** (S-258-14, sekizinci satır): Gider Raporu faturasız gideri (Kasa çıkışı, banka, POS komisyonu, kart, demirbaş ayrı) da gösterir; "Toplam Gider = Gelir Tablosu giderleri + demirbaş" eşitliği testte. Her süzgeç seçeneği (ders 11).
3. **a3, a4, a13** (S-258-16, 1. bölümün 3, 4, 13. satırları): Büyük Defter'in Kasa satırında cari · KDV Özeti belge sayısında iptal bir kez · Birleşik Rapor'da "(Çek / Senet Dahil)". Yeni yazılar planda AYNEN.
4. **ET-35** (S-258-15, ikinci satır): Bilanço'nun "Kesin Değil" nedenlerine eskiyen mahsup: hangi ay, eski ve yeni devreden. Sonraki yıl devrinin ön denetimi aynı işlevi okuyor: o durumda ne yazdığı koşulur ve yazılır (DEVİR NEDEN DURDU kuralı).
5. **ET-26** (aynı satır): önceki ayın mahsubu "güncel değil" iken sonraki ayın mahsup ön izlemesi uyarır; durdurmaz. S-M1-3 = C'nin notuyla aynı cümle; hesap değişmez.

## YANITLAR (ana oturum doldurdu)
- S-258-14 = A (öneri) · Günlük işte yanlış görünenler: Dokuzu da düzelsin. İZİNLİ: ET-59, ET-60, ET-57, 1-İ, ET-14, ET-28, ET-64, ET-10, ET-44.
- S-258-15 = A (öneri) · Program bu dört durumda uyarsın mı?: Dördü de olsun.
- S-258-16 = A (öneri) · Yanıltan 26 küçük yazı ve davranış: 26'sı da düzelsin.

## Bitti ölçüsü
- Yeni testler: `test/gider-raporu-258.test.mjs`, `test/raporlar-224.test.mjs`'e ET-44 hücreleri, `test/kdv-mahsup-eskiyen-258.test.mjs` (ET-35, ET-26: arttı / azaldı / mahsup yenilendi → uyarı yok), a3 / a4 / a13 için satır denetimi.
- Boş dönem, tek kayıt, ileri tarihli hareket, devredilmiş dosya, arşiv yılı, yetkisiz kullanıcı. ET-10 büyük veride: 100 binlik ölçüm ana oturumundur; siz 2.000 carili dosyada süreyi yazın.
- Komşular: planların listeleri + rapor-cikti-esdegerlik-255, buyuk-defter-255, yevmiye-hesap-suzgeci-255, kdv-ozeti-* , mali-tablo-rapor-255, mali-tablo-devir-255, raporlar-210-banka, gl-adlari-255, yazim-duzeni.
- Kılavuzda değişecek cümleler raporda yazılır; HTML'e dokunulmaz.
