# 2.5.8 / HAZIR RAPOR — üç rapor ikinci açılışta bekletmesin (ET-53)

Ad: `hazir-rapor` · Dal: `ajan-258-hazir-rapor` · Taban: RAPOR ve KART C birleştikten sonraki commit (ana oturum verir). Önce `ORTAK-KOD.md` okunur. Para çekirdeği DEĞİL, ama ESKİ RAKAM GÖSTERMEK YASAK. GÖÇ YOK.
Kullanıcı: "Ön bellekten çağırmayıda ekleyelim" (25.12.2026). Ölçüm: `plan-arastirma/ana/rapor-olc.txt` (100 bin satır): Defter Mutabakatı 14,9 / 11,6 sn, Hesap Planı Mizanı 3,3 / 2,9, Alacak Yaşlandırma 2,7 / 2,9; Bilanço ve Gelir Tablosu'nun ikinci açılışı 0,0.

## İş
Yalnız bu üç rapor, Bilanço'nun bugünkü yoluyla (`server/routes/financial-statements.mjs`: bağlantının değişiklik sayaçları + bugün + kilit + parametreler; anahtar hesaptan ÖNCE alınır) saklanır. Yeni saklama düzeni yazılmaz.
- Arada tek bir kayıt yazıldıysa, gün döndüyse, kilit, şirket, yetki, süzgeç ya da arşiv değiştiyse yeniden hesaplanır. Yetkisi az olanın sonucu yetkisi çok olana (ve tersi) verilmez.
- Ekran, PDF ve Excel aynı sonuçtan çıkar. Bellek sınırlı kalır (en çok kaç sonuç, en büyük sonuç kaç MB: raporda yazılır).

## YANITLAR (ana oturum doldurdu)
- S-258-39 = A (öneri) · Raporun ikinci açılışı hazır gelsin: İkinci adımda yalnız bu üçü ikinci açılışta hazır gelsin. Arada bir kayıt değiştiyse yeniden hesaplansın, eski rakam hiç görünmesin.

## Bitti ölçüsü
- `test/hazir-rapor-258.test.mjs`: her rapor için ikinci yanıt = baştan hesap (bayt bayt); her yazma türünden sonra (cari, fatura, banka, çek, stok, fiş, KDV mahsubu, geri alma, geri yükleme, başka bilgisayar, yedekten geri yükleme, devir) yeni yanıt; gün dönümü sahte saatle; iki yetki; iki şirket; iki süzgeç.
- Hangi yanlış kod bu testi geçerdi? Yalnız cari hareketine bakan sayaç → banka ve stok hücresi yakalar.
- 100 bin satırlık ölçüm ana oturumundur.
