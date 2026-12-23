GERİLEME / KARARA AYKIRI bulgu VAR (taslak; inceleme sürüyor)

# 2.5.4 dar kontrol — PENCERELER payı (t254-son1..t254-son3)

## B1 — Çek / Senet Ödeme Yap: hesabı pasife alınmış evrakta pasif hesap SEÇİLİ geliyor, ödeme 400 (KABUL → RET)
- Önem: görev tanımına göre YÜKSEK (kabul / ret farkı); etkisi sınırlı: ileti açık, kullanıcı başka hesap seçebiliyor. Para yazımı yanlış değil.
- Aykırı: iddia (2) "YENİ kayıtta pasif hesap / POS hiçbir listede görünmez" — ödeme yeni kayıttır.
- Örnek: (1) Denizbank'ı aç (Çek Kullan). (2) O hesaptan 187,35 TL verilen çek yaz. (3) Denizbank'ı pasife al (program izin veriyor). (4) Çek kartı → Ödeme Yap → dokunmadan Ödemeyi Kaydet.
- 2.5.3 ve t254-son1: liste Ziraat / Garanti / Akbank, "» Ziraat" seçili, bakiye satırı var; 200, çek "paid", fiş 18735 kuruş Ziraat'ten.
- t254-son3: listede "» Denizbank · Eski Çek Hesabı (DNZ-CEK) · Pasif" seçili, bakiye satırı yok; 400 "Denizbank · Eski Çek Hesabı pasif; bu hesaba hareket girmek için önce Banka → Hesaplar'dan Etkinleştir."; kayıt yok. Önerilen hesabı pasif olan verilen SENETTE (318,15) ve tek etkin hesap kaldığında (287,35) da aynı.
- Yer: client/assets/hof-cheques.js:429-431 (`value: own` = çekin hesabı, yeni ödeme) + client/assets/hof-bank.js:2948 (`recordedAccount` her `value`yu kaydın hesabı sayıyor).
- En küçük düzeltme: ödeme penceresi pasif hesabı istemesin — pasif seçenek yalnız düzeltmede (ör. attachPicker'a yeni kayıt işareti; ya da actionForm'da `value` yalnız etkin listedeyse).
- Betik: /root/destek-ortam/dk2-ekran/a1.js; çıktı cikti/a1-{yeni,eski,v253}.txt (P1, P2, P3).
