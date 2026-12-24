YÜKSEK / ORTA bulgu VAR (ara taslak; koşular sürüyor)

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
- En küçük düzeltme önerisi: yazılacak satırın kalemleri, kalemin şüpheli payından değil "o faturaya şüphelide düşen tutar − o faturaya bugüne kadar yazılmış Değersiz (vat_detail; kutusuz satırda da döküm saklanarak)" kalanından seçilsin; kutusuz satır da dökümünü (pay 0) saklasın.

## Y2 (YÜKSEK; D1, "Borç Yaz / açılıştan doğan alacakta pay 0", kural "yalnız faturalı alacakta") — iki şüpheli kayıtta pay yanlış kayda gider
- Örnek: 03.08 Borç Yaz 3.000 (vade 31.12), 01.09 şüpheli kayıt 1: 3.000. 15.09 fatura 8.400 + 1.680 (vade 20.09), 01.10 şüpheli kayıt 2: 10.080. Yalnız kayıt 1 değersiz, kutulu:
  program 200 ve pay 500,00 (döküm: kayıttan 14 gün SONRA kesilen fatura); beklenen 400 "faturadan doğmadığı". Not satırı da yok.
- Aynı veride yalnız kayıt 2 (faturanın tamamı) değersiz: program 1.180,00; beklenen 1.680,00.
- Kök neden: writeOffPieces kayıtları yalnız vade sırasıyla atlar; borç sırasının kendi kuralı (lib/obligation-queue.mjs holdDoubtful: kayıt önce KENDİ gününe kadar doğmuş kalemleri tutar; kalem → kayıt dökümü `byRecord`) kullanılmaz.
- Betik: /root/destek-ortam/dk-son-4/b2.mjs.
- En küçük düzeltme önerisi: parçalar holdDoubtful'un `byRecord` dökümünden (o kaydın kalemleri) alınsın.

## O1 (ORTA; D3) — satırdan sonra iade: indirilen pay faturanın kalan KDV'sini aşar, uyarı yok
- Fatura 5.000 + 1.000 (%20) ve 5.000 + 500 (%10); 11.500 şüpheli; 5.000 değersiz kutulu → pay 652,17. Sonra %20'lik kalem iade edilir (200, kabul). Beyanda kalan KDV 500,00, indirilmiş pay 652,17 → 152,17 fazla; uyarı yok.
  Kalan 500'ün formu "Bu tutarın KDV payı bir kuruşun altında." der (neden bu değil: faturanın payı dolmuş).
- Betik: b1.mjs "satırdan sonra iade". Tam yazılmış alacakta iade / iptal / düzenleme 409 ile durur (doğru).
