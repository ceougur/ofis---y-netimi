# 2.5.8 / EKRAN — yanlış kişi, uyarı ve yanıltan küçükler (ET-62, ET-61, T1-23, K2, K3, ET-11, K4, 23 küçük)

Ad: `ekran` · Dal: `ajan-258-ekran` · Taban: DEVİR-BELGE, KART A, STOK-BANKA ve MOBİL birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Para çekirdeği DEĞİL; tutar hesaplanmaz. GÖÇ YOK.
Planlar: `plan-arastirma/isler/son-ad-stok/plan.md` (S4 = ET-62, S1a / S1b = ET-61, S2 = T1-23) · `…/ekran-ek/plan.md` (K2, K3, K4, K1-a, K1-b; yeni yazılar AYNEN oradan; `deneme.patch`) · `…/rapor-ek/plan.md` "ET-11". a3, a4, a13 RAPOR ajanınındır.
Aynı anda çalışan komşu olabilir: DEVİR-FATURA (`invoices.mjs` list, undoReturnCuts, archivedCardHeld) ve KART B (`plans.mjs`): o işlevlere dokunulmaz.

## Sıra (her madde ayrı commit; ilk ikisi yanlış kişiyle ilgili, önce onlar)
1. **ET-62** (S-258-48, ilk satır): Kayda Git, kartta saklı kayıt adıyla doğru sayfayı açar; o kişi tabloda yoksa "bu numara şimdi Can Ak'ta, açılsın mı?" diye sorar. Aynı numara iki sayfada, aynı ad iki kişide, kaydı taşınmış ve silinmiş kişi; cari kartı, taksit kartı ve görev üç yol.
2. **ET-61** (S-258-48, ikinci satır): vergi no'su olmayan (ya da 11111111111) müşterinin düzeltilen adı, Düzenle ile kaydedilen belgeye geçer; belgeye AYRICA yazılmış alıcı korunur; iade satışın alıcısını taşır. e-Arşiv, PDF, müşteri fişi.
3. **T1-23** (S-258-42): ülkesi boş cari dokunulmadan kaydedilince boş kalır; yeni caride Türkiye. senaryo-dokunmadan-para'daki "bilinen" satırı kalkar.
4. **K2** (S-258-15, dördüncü satır): hesabının adı değişmiş aynı no'lu verilen çek "zaten kayıtlı" der; Silinenler'den geri yüklemede de aynı koşul. Senette değişmez.
5. **K3** (S-258-15, ikinci satır): mahsubu yapılmış ayın faturası yazılırken, düzenlenirken ve İPTAL ederken uyarı; durdurmaz. Yalnız KDV'si ya da ayı değişen belgede.
6. **ET-11** (S-258-15, ilk satır): Gider Ödemesi yazılmış giderin faturası girilirken uyarı; durdurmaz.
7. **K4** (S-258-15, üçüncü satır): DİKKAT, onaylanan şık plandaki soru penceresi DEĞİL, ödeme formunda UYARI YAZISIDIR; kayıt durmaz, düğme eklenmez. Cümle planınkidir ("Karttan yapılan harcamalar girilmemiş olabilir." dahil).
8. **Yazılar** (S-258-16, 1. bölüm): a1, a2, a5–a12. 9. **Küçük davranışlar** (2. bölüm): b1–b13.

## YANITLAR (ana oturum doldurdu)
- S-258-48 = A (öneri) · Yanlış kişiyi gösteren iki durum: İkisi de düzelsin. O kişi tabloda bulunamazsa program "bu numara şimdi Can Ak'ta, açılsın mı?" diye sorsun.
- S-258-42 = A (öneri) · Notlardan çıkan yedi küçük düzeltme: Yedisi de düzelsin. İZİNLİ: 2-p3.184, 1-k1.92, 6-p5.5, 3-p2.8, 4-p1.7, 4-p1.11, T1-23.
- S-258-15 = A (öneri) · Program bu dört durumda uyarsın mı?: Dördü de olsun.
- S-258-16 = A (öneri) · Yanıltan 26 küçük yazı ve davranış: 26'sı da düzelsin.

## Bitti ölçüsü
- Yeni testler: `test/kucuk-yazilar-258.test.mjs`, `test/cek-no-hesap-adi-258.test.mjs`, `test/kdv-mahsup-uyari-258.test.mjs`, `test/gider-fatura-uyari-258.test.mjs`, `test/duzeltilen-ad-258.test.mjs`; ekran senaryosu `test/e2e/senaryo-kucuk-258.mjs` (ET-62, a6–a9, b1, b4–b12, K3, K4) ci.yml'ye satırıyla.
- Beklentisi değişen testler planda yazılı (senaryo-dokunmadan-fatura:452, senaryo-dokunmadan-para:627 ve :386, inceleme-226-2:258); her biri karar numarasıyla. Başka beklenti değişmez.
- DOKUNMADAN KAYDET senaryolarının ikisi de koşulur (b1, b5, T1-23 onların konusu). senaryo-211 (yazım) ve yazim-duzeni.
- Her değişen pencerenin 1366 ve 390 genişlikte görüntüsü alınır, bakılır.
