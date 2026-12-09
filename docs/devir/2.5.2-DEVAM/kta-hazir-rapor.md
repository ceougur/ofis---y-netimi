# KTA-HAZIR — DEVİR KOD TURU A: İş 9 (Mahsup Et devir kalemi) + KS36-2 (bakiyesi 0 carinin türü) — RAPOR TASLAĞI (adım adım; son hâli ajanın son iletisi)

Taban: t252-d2b = fdc1f9dd8 (doğrulandı: `git log --oneline -1` → fdc1f9dd8 "2.5.2: DALGA 2 birleşimi adayı …"). Yedek dalı: claude/ajan-252-kta-hazir.
Ortam (başlangıç 09.12 ~14:22 UTC): yük 2,01 / 4 çekirdek, bellek boş 15 GB, disk boş 53 GB.

SÜREN KOŞU: yok

## 0. NASIL BOZULUR (testten ÖNCE yazıldı; testler bu listeden çıkar)
İş 9 (devirli dosyada Mahsup Et'in karşı belgesi devir kalemi — `devir-<yıl>-kalem-inv:<fatura>` Borç Yaz / Alacak Yaz satırı):
- B9-1 sıra: alış faturası önce / Mahsup sonra (tek yol — Mahsup yalnız var olan faturadan girilir); ikinci alış faturası sonradan.
- B9-2 kısmi + ikinci Mahsup: kalem 1.200'ün 600'ü ilk alışa, 400'ü ikinci alışa, kalan 200 ile üçüncü Mahsup; kalem tükenince aday kaybolur, fazlası 409.
- B9-3 iki ayrı devir kalemi aynı cari (iki ≤K satış) — hangi kalemle mahsup edildiyse o kalem düşer, öbürü değişmez.
- B9-4 aynı adlı iki cari — öbür carinin kuyruğu / faturası değişmez.
- B9-5 Mahsup satırını sil → alış faturası yeniden açık (geri alma).
- B9-6 kilitli dönem: devirli dosyada kilit K (devir tabanı) ve K+1'de kilit (Mahsup'tan sonra) — KİLİT 4b-3 devir dalı (devirB) çalışmalı; devirsiz eşinde Dönem Kilidi K ve K+1.
- B9-7 Devri Geri Al → eski yıl dosyası AYNEN (Mahsup yeni yılda kaldı; eski yılda satış faturası 1.200 açık).
- B9-8 Devri Yenile → kalem kimliği (anahtar) değişir mi; Mahsup'un bağı yenilenen kaleme yönelir mi; alış yine kapalı.
- B9-9 ters yön: ≤K açık ALIŞ faturası (Alacak Yaz kalemi) ↔ yeni yılın SATIŞ faturası, Mahsup satış sayfasından.
- B9-10 karşı belgenin sayfası: devirsiz dosyada Mahsup ≤K satış sayfasından da girilebilir; devirli dosyada ≤K fatura arşivde (sayfa 404) — yalnız yeni faturanın sayfasından.
- B9-11 yarıda kesilen kayıt (Mahsup yazımı tek işlemde; yama yalnız kuyruğun okumasını değiştirir — yazım yolu değişmez).
- B9-12 düzenli ifadenin gevşemesi: devir olmayan satır kimliği 'inv:' anahtarıyla eşleşmemeli (olağan Borç Yaz / Alacak Yaz mahsubu değişmez).
- B9-13 bakiye / 120 / bütünlük denetimi (`invoice:offset`) / Açık Faturalar / Ödeme Durumu / Alacak Yaşlandırma tutarlı.
KS36-2 (devirli dosyada ≤K hareketi olup K bakiyesi 0 olduğu için devir satırı almamış cari):
- BS-1 hareket → sıfır bakiye → devir → tür değiştir (409 devir-account-type, mevcut cümle).
- BS-2 hiç hareketsiz cari → 200 (devirsiz ve devirli).
- BS-3 ilk hareketi K'den SONRA (devirden sonra yeni yılda) → 200.
- BS-4 bakiyeli cari (satır yazılmış) → 409 (assertTypeFree — değişmez; işaret yazılmaz / çift yazılmaz).
- BS-5 Devri Geri Al → eski yıl dosyasında işaret YOK; davranış devirden önceki gibi.
- BS-6 Devri Yenile → işaret yeniden doğru (tek satır, çift değil).
- BS-7 v2.5.1'in GERÇEK koduyla üretilmiş veride devir → aynı ret.
- BS-8 aynı adlı iki cari (biri hareketli sıfır bakiyeli, biri hareketsiz) → 409 / 200.
- BS-9 iki şirket (yalnız okuma — O2 sınaması Tur B'de; bu turda DENENMEYEN).
- BS-10 işaret ortak katmanda (archive_refs): her okuyucu yeni satırla bozulmaz (§ ARCHIVE_REFS OKUYUCU TABLOSU).
- BS-11 devirsiz dosyada Dönem Kilidi 31.12 → 409 period-locked DEĞİŞMEZ.
- BS-12 tür değişikliği dışındaki yollar (silme, geri yükleme) bu turda değişmez (dosya sınırı — yalnız tür reddi).
