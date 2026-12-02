# D4b TUR 1 — rapor (2.5.2, devir yeri; kopyada üret → doğrula, TAKAS YOK)

Görev metni `docs/devir/2.5.2-DEVAM/d4b1-istem.txt`; tasarım notu `d4b1-tasarim.md`. Taban `t252-d4b1-taban` (cff5ded6). TASLAK — adım adım dolar.

## 0. Değişen gözlenebilir davranışlar
- YENİ yönetici ucu `POST /api/admin/devir/uygula-dene` + `GET …/:id` (yalnız system.manage; ekran yok — D5). Önce: devri uygulayan uç yoktu. Sonra: onaylı ön izlemeyle başlatılan KURU KOŞU
  şirketi bakım kipine alır, kalıcı devir yedeği (`devir-oncesi-<yıl>`) alır, boş alanı denetler, iş parçacığında `<şirket klasörü>/devir-calisma/<çalışma kimliği>/arsiv.sqlite` ve
  `yeni-yil.sqlite` dosyalarını üretip iki dosyada değişmezleri ölçer; CANLI DOSYA DEĞİŞMEZ (sha256 aynı — testte ve uçta). Başarıda iki çalışma dosyası takas için kalır (TUR 2).
- Program açılırken `devir-calisma/` altında kalan yarım çalışma klasörleri silinir (yalnız çalışma kimliği biçimindeki klasörler).
- Ön izlemesiz / bayat ön izlemeyle / ön denetimi durduran veride devir BAŞLAMAZ (409, DEVİR NEDEN DURDU iletisi; yedek alınmaz, kip açılmaz).
- Örnek (test senaryosu): K = 31.12.2026; yeni yıl dosyasında Kasa açılışı 54.200,00 TL (01.01.2027), uzmanın carisinde açılış 6.000,00 TL (açık kalemin vadesi 05.12.2026),
  stok 7 Adet (değer 840,00 TL — DOĞRULANMADI-1), taksit kartı 400,00 TL tek açılış + 800,00 TL kalan, altı açık evrak tek "Devir" olayıyla; arşivde 31.12.2026'dan sonra satır yok,
  kilit ve donmuş defter kapsamı 31.12.2026.

(devamı iş bitince)
