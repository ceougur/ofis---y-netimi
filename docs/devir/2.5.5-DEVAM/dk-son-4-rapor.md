YÜKSEK / ORTA bulgu VAR (2 YÜKSEK, 2 ORTA, 2 DÜŞÜK)

# dk-son-4 — dar kontrol (t255-birlesim-5..t255-birlesim-6)

## Y1 (YÜKSEK; D1, D3) — iki faturalı şüpheli alacakta Değersiz satırı silinip yeniden yazılınca ya da ikinci şüpheli kayıt önce yazılınca KDV payı kaybolur
- Örnek S1: aynı cariye iki fatura (03.08 ve 04.08; her biri 8.400 + 1.680), tek şüpheli kayıt 20.160. Değersiz 10.080 (kutulu, pay 1.680), Değersiz 10.080 (kutulu, pay 1.680); ilk satır silinir, aynı tutar yeniden yazılır.
  Form: kutu kapalı, "Bu tutarın KDV payı bir kuruşun altında."; kutulu istek 400. Kutusuz yazılınca 191 = 1.680 (doğrusu 3.360), 659 = 18.480 (doğrusu 16.800).
- Örnek S2: aynı iki fatura, iki şüpheli kayıt (10.080 + 10.080); önce İKİNCİ kayıt kutulu yazılır → birinci kayıtta aynı 400 / aynı cümle; toplam 1.680 / 3.360.
- Örnek S3 (hücre 8–9'un faturaları, %20 ve %10): önce ikinci kayıt 500, sonra birinci 83,33; toplam 583,33 / 1.500,00.
- Örnek S4: ilk satır KUTUSUZ, ikinci kutulu; kullanıcı ilk satırı silip bu kez kutulu yazmak ister → 400, aynı cümle.
- Kök neden: server/lib/bank/doubtful-vat.mjs writeOffPieces parçayı borç sırasının O ANKİ şüpheli payından okur; yazılmış Değersiz satırı ise defterde her zaman en eski borcu kapatmış sayılır. Satırın saklı dökümü (vat_detail) B faturasını
  söylerken borç sırası A'yı kapanmış gösterir; yeni satır yine B'ye düşer ve B'nin payı dolu olduğu için 0 çıkar.
- Betik: /root/destek-ortam/dk-son-4/b8.mjs (S1–S4), çıkış 0, FARK 4.
- Günlük iş: programın kendi iade reddi (409) "önce Değersiz Alacak satırını silin … gerekirse yeniden yazın" der; birden çok faturası olan müşteride bu yol payı kaybettirir. Devirli dosyada da aynı (b3.mjs, bu kod ve v2.5.4 ile devredilmiş).
- Silinenler'den geri yükleme etkilenmez (saklı pay döner). Tek faturalı müşteride hata yok.
- En küçük düzeltme önerisi: yazılacak satırın kalemleri, kalemin şüpheli payından değil "o faturaya şüphelide düşen tutar − o faturaya bugüne kadar yazılmış Değersiz (vat_detail; kutusuz satırda da döküm saklanarak)" kalanından seçilsin; kutusuz satır da dökümünü (pay 0) saklasın.

## Y2 (YÜKSEK; D1, "Borç Yaz / açılıştan doğan alacakta pay 0", kural "yalnız faturalı alacakta") — iki şüpheli kayıtta pay yanlış kayda gider
- Örnek: 03.08 Borç Yaz 3.000 (vade 31.12), 01.09 şüpheli kayıt 1: 3.000. 15.09 fatura 8.400 + 1.680 (vade 20.09), 01.10 şüpheli kayıt 2: 10.080. Yalnız kayıt 1 değersiz, kutulu:
  program 200 ve pay 500,00 (döküm: kayıttan 14 gün SONRA kesilen fatura); beklenen 400 "faturadan doğmadığı". Not satırı da yok.
- Aynı veride yalnız kayıt 2 (faturanın tamamı) değersiz: program 1.180,00; beklenen 1.680,00.
- Kök neden: writeOffPieces kayıtları yalnız vade sırasıyla atlar; borç sırasının kendi kuralı (lib/obligation-queue.mjs holdDoubtful: kayıt önce KENDİ gününe kadar doğmuş kalemleri tutar; kalem → kayıt dökümü `byRecord`) kullanılmaz.
- Betik: /root/destek-ortam/dk-son-4/b2.mjs.
- En küçük düzeltme önerisi: parçalar holdDoubtful'un `byRecord` dökümünden (o kaydın kalemleri) alınsın.
- Karşı görüş: iki kayıt da kutulu yazılırsa toplam 1.680 doğrudur (500 + 1.180); yıl sonu devri de kayıt 1'in 3.000'ini faturaya bağlar (b3.mjs "ters vade": devir satırı `…:1i.<fatura>`). Yani programda iki ayrı kural var.

## O1 (ORTA; D3) — satırdan sonra iade: indirilen pay faturanın kalan KDV'sini aşar, uyarı yok
- Fatura 5.000 + 1.000 (%20) ve 5.000 + 500 (%10); 11.500 şüpheli; 5.000 değersiz kutulu → pay 652,17. Sonra %20'lik kalem iade edilir (200, kabul). Beyanda kalan KDV 500,00, indirilmiş pay 652,17 → 152,17 fazla; uyarı yok.
  Kalan 500'ün formu "Bu tutarın KDV payı bir kuruşun altında." der (neden bu değil: faturanın payı dolmuş).
- Betik: b1.mjs "satırdan sonra iade". Tam yazılmış alacakta iade / iptal / düzenleme 409 ile durur (doğru).

## O2 (ORTA; D5) — borcu taksitlendirilmiş müşteride neden cümlesi yanlış
- Fatura 5.000 + 1.000, "Carinin Mevcut Borcu" ile 3 taksit, 6.000 şüpheli; form: kutu kapalı, "Bu alacak faturadan doğmadığı için KDV payı yok." Alacak faturadan doğdu; payın 0 olması karar (bulgu değil), cümle yanıltıcı.
- Ekran: /root/destek-ortam/dk-son-4/ekran/dk4-d5d-taksitli-borc.png (b7.mjs). Öneri: "Bu borç sonradan taksitlendirildiği için KDV payı faturaya bağlanamadı."

## Düşük
- D1 (D3): devirle bölünen satırlarda önceki yılın payı okunmaz: fatura 100 + 20; 2026'da 30,03 → 5,01; devir; 2027'de 89,97 → 15,00; toplam 20,01 > beyan edilen 20,00 (b3.mjs).
- D2 (D5): karışık alacakta kutu işaretliyken tutar tuş arası 320 ms ile yeniden yazılırsa ("5000") ara değer "5" faturasız kısma düşer, işaret sessizce kalkar; son hâl 5.000 ve İŞARETSİZ (180 ms'de işaretli kalır). b7.mjs D5a.

## İddialar
- D1: ÇÜRÜDÜ (Y1, Y2). Sırayla yazılan satırlarda tutuyor: kendi modelim ↔ program, tohum 1 / 21 / 22 / 23, 135 cari, 321 yazım (karma oran, tevkifat, taksit, döviz, iade, tahsilat, karşılık), pay farkı 0; 659 / 644 / 654, KDV Özeti ve mizan
  aynı; eksi borç yok; Mutabakat yeşil (b4.mjs). Tohum 3, 7, 11'deki "rapor" farkı benim okumamdandı (Yevmiye ekran ön izlemesi 200 satırda kesilir; rapor toplamı dengeli, b9.mjs).
- D2: TUTAR. 4 cari, 8 kutusuz satır, silme + geri yükleme, tahsilat: v2.5.4 ↔ bu kod Yevmiye, Mizan, KDV Özeti, Şüpheli Alacaklar, cari kartı ve form aynı; fark yalnız rastgele olay kimlikleri ve yeni alanlar (b5.mjs). Form giriş cümlesine kararlı ek geldi.
- D3: ÇÜRÜDÜ (O1; kuruş için DÜŞÜK D1). Tam yazılmış alacakta iade / iptal / düzenleme 409 ile durur.
- D4: Devir, iki sürümün devri, Devri Yenile (paylar aynı) ve kilit TUTAR (kilitli satır silinmez 409; elle +1 kuruş kilit izinde kırmızı); Y1 ve Y2 devirli dosyada da var.
- D5: Yavaş ağda (1,5 sn) onaydaki pay = yazılan pay (100,00); 360 px'te taşma yok; görünüm komşusuyla uyumlu. Neden cümlesi O2'de yanlış; DÜŞÜK D2.
- P1: TUTAR (b6.mjs; 12 sıra + v2.5.4'te düzenlenmiş fatura). İşlem No korunur, Mutabakat yeşil.
- G1: TUTAR (seçim durur, tür aynı, hızlı kayıt doğru, borcu aşmayan ödemede kutu yok). Kendi kutusundan kapatma ve telefon ekranı koşulmadı.
- İ1: TUTAR (çift tıkta tek pencere; iptal edilmişse kart yenilenir; silinmişte "Fatura bulunamadı."; kopukta "Sunucuya ulaşılamadı…", düğme açık). Yalnız programda iptal denenmedi.
- K1: TUTAR (düğme ve seçenek bu adlarla var; 3.000'lik ikinci kart açıldı). Form 9.000 önerir, sunucu "taksitlendirilebilecek borç 3.000,00 TL" der.
- T1: Yeni testler Y1'i yakalamaz: hücre 9 yalnız ikinci kayda yazar (sonra birinciye yazmaz), hücre 12 tek faturalıdır, satır silip YENİDEN YAZAN hücre yok. Y2: iki kaydın günü ve borçların doğum günü hiçbir testte ayrışmaz.

## Karar çelişkisi
- Y2, S-MMI-5'in "Borç Yaz / açılıştan doğan alacakta pay 0" cümlesine aykırı; koddaki S-254-IKI-SUPHELI notu (lib/obligation-queue.mjs holdDoubtful) kaydın kendi gününe kadar doğmuş borcu tuttuğunu söyler. Başka çelişki bulunmadı
  (GECMIS-KARARLAR, BANKA-MODULU-PLAN, C7B, 2.*-IS-LISTESI içinde "Değersiz + KDV", "29/4", "kullanıcı sütunu" arandı).

## KULLANICIYA SORULMALI
1. Müşterinin 11.500 TL'lik faturasının 5.000'ini değersiz yazıp 652,17 KDV indirdiniz; sonra 6.000'lik mal geri geldi. A (ÖNERİ): program iadeyi durdurup "önce Değersiz satırını silin, iadeyi girin, yeniden yazın" desin (tam yazılmış alacaktaki gibi).
   B: böyle kalsın, BİLİNEN SINIR.
2. Müşterinin eski elle borcu (3.000) 1 Eylül'de, sonradan kesilen faturası 1 Ekim'de şüpheliye alındı; yalnız eski borç değersiz oldu. A (ÖNERİ): KDV payı yok, çünkü o kayıt faturadan önce açıldı. B: bugünkü gibi vadesi önce gelen borçtan (fatura) say.

## SONRAKİ SÜRÜME
- + Taksit Planı formu taksitlendirilebilecek tutarı değil bütün bakiyeyi önerir. Bu kapsamdan önce de öyleydi (kod farkta yok; eski sürümde koşulmadı).

## DOĞRULANMADI
- test/e2e/senaryo-fatura-iptal-255.mjs D3 adımı isteği sorgusuz adresle yakalar; benim kurulumumda adres `?hofCompany=…` ekiyle gidiyor ve sorgusuz desen eşleşmiyordu. O senaryoyu koşmadım.

## DENENMEYEN
- Hücre 1–20'nin tamamı ayrı ayrı yeniden koşulmadı (4, 10, 13, 15, 17–19 yalnız paket testlerinden okundu); Bilanço ve Gelir Tablosu sayıları kendi hesabımla karşılaştırılmadı; cari ekstresi v2.5.4 karşılaştırmasında boş döndü (sorgum yanlıştı); arşiv
  okunamaz hâli; POS / havale satırında P1; mobil ödeme ekranı; TZ=UTC / İstanbul ayrımı; hız.
- Aranırken yasak klasördeki iki dosyanın adı ve satır başı (docs/devir/2.5.4-DEVAM/dk4-supheli-rapor.md, dk5-supheli-istem.txt) arama çıktısında göründü; dosyalar açılmadı.
- Betikler ve ham günlükler: /root/destek-ortam/dk-son-4/ (b1–b9.mjs, *.log, ekran/).
