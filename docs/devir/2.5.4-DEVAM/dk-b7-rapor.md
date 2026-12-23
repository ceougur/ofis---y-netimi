GERİLEME / KARARA AYKIRI bulgu YOK (YÜKSEK / ORTA / DÜŞÜK: 0).

Ağaç t254-d1t2 (71c647f21), eski kod t254-birlesik6 (7b76f552b) ayrı kopyada. Betikler ve ham çıktı `/root/destek-ortam/dk-b7/` (betik/a, b, c, d, ekran .mjs; `<ad>-yeni.txt` / `<ad>-eski.txt`), son koşuların çıkış kodu 0.

## Kanıt (eski → yeni)
- (A) okuma: 002'ye yetkili 3 kişi (muhasebe, personel, avukat), 9 uç × ~120 yazılış, arşiv yılı ve düzeltme oturumu eki dahil 8.667 istek: 001'in verisi 1.376 → 0 yanıtta. Bütün parametresiz GET uçları (165) × 6 yazılış: 60 → 0; yazılışa göre durum kodu farkı 12 → 0.
- (A) yazma: bütün yazma uçları + cari açma, 1.415 istek: 001'de değişen tablo 11 → 0; 500 yanıtı 10 → 0. Yetkisi sonradan alınan kullanıcı: 43 → 0 yanıtta 001.
- (A) belge indirme 6 / 8 → 0 / 8 yazılışta sızıyordu; başkasının düzeltme oturumu 6 / 8 → 0 / 8; yöneticinin oturuma yazdığı 8 cariden oturuma giren 2 → 8 (kalanı eskiden canlı 001'e yazılıyordu; yeni kodda canlı 001 ve 002 değişmedi).
- (A) meşru istek (29 adres × yönetici / muhasebe / oturumsuz: boşluklu, Türkçe, 6.000 karakter sorgu, açılış, istemci dosyaları, mobil): yanıt kodları aynı; tek fark okunamayan adres 500 → 400 "Geçersiz adres.". Mobilde yetkisiz şirket 403, iki kodda da.
- (B) 12 kişi (4 rol, 3 özel rol, ekle / kaldır) × ekran, PDF, Excel: Finans Raporları yetkisi olan 6 kişi 200 ve yalnız yetkili şirketinin satırı; olmayan 6 kişi 200 → 403. Lisanssız yönetici 200. `/api/companies` tutar taşımıyor.
- (C) hatırlatma, 21 kişilik ikinci iş: sayı 14 → 6; kalanların nedeni yalnız "Daha Önce Gönderildi" ya da "Telefon yok". Başarısız, belirsiz, kuyrukta olan iki kodda da sayılmıyor. "Yine de Ekle" ile eklenen sayıya giriyor (1). Gönderilecek kişi sayısı değişmedi (2; Yine de Gönder'de 5). Ekran görüntüsü: kutu 6 → 2 kişi, satırdaki "Daha önce" işareti de 2.
- (C) dönem (TZ=Europe/Istanbul): 08.10 23:59 → 2, 09.10 00:00 → 0; 31.12 23:59 → 1, 01.01 00:01 → 0; Ekstre 01.01 "Geçen Ay" → 1. İkinci şirkette aynı numara: 0.

## BAŞ MİMAR YORUMLARI
- (A) Karara uyuyor.
- (B) Sunucuda karara uyuyor. "Muhasebe görür" yalnız sunucuda geçerli: raporun tek düğmesi Yönetim panelinde, Muhasebe orada "Bu sayfa yöneticiler içindir" görüyor (eskiden de aynı). Düğmeyi görüp 403 alan kişi yok.
- (C) Karara uyuyor. İki sonucu bilinmeli: (1) değişiklik Ekstre'yi de kapsıyor, sayı 13 → 9 (mesaj istemeyen 2, pasif 1, geçersiz numaralı 1 kişi düştü); (2) hem Telefonsuz hem Tedarikçi / borcu bitmiş kişi, ekrandaki tek nedeni "Telefon yok" olduğu için sayılıyor.

## KULLANICIYA SORULMALI
- Yok (para / kapama kuralı değişmedi).

## SONRAKİ SÜRÜME (fark öncesinde de aynı)
- Muhasebe için Birleşik Rapor'a ekrandan yol (client/assets/admin.js `users.manage` kapısı; raporun kutusu client/admin.html).
- Yalnız 002'ye yetkili kullanıcının 002'si silinirse 001'e düşmesi (server/lib/companies.mjs:431) — koddan okundu, koşulmadı.

## DOĞRULANMADI
- Yok.

## DENENMEYEN
- Windows; kurulu programın ön kapısı (server/supervisor.mjs adresi olduğu gibi geçiriyor, yalnız okundu); uzaktan erişim dinleyicisi ve eşli telefon; Birleşik Rapor'un arayüzden PDF / Excel düğmesi (uçları koşuldu); 3+ şirketli eski kurulum; Ekstre'nin "Son 3 Ay" / "Tüm Hareketler" / özel aralık seçimleri.
