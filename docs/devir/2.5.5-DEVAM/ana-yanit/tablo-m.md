<!-- tablo-m ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T04:52:04 UTC) -->

SONUÇ: `tablo-m` bitti, `t255-zemin` ile birleşik. Yedek dalı `claude/ajan-255-tablo-m`, uç **ca6c0326c** (son kod commit'i 831b1c6d2). Tutar hesabı değişmedi.
Ana yanıt 60 dakikayı aştı: başlangıç 02:04, ilk hazır hâl b28cdeb7d yaklaşık 03:21, zeminli hâl 04:23, son koşular 04:50 UTC. Yük sırasında uzun bekleme oldu; zemin etiketini 03:50'de gördüm.
Ayrıntılı rapor: docs/devir/2.5.5-DEVAM/tablo-m-rapor.md · kanıt: docs/kanit/2026-12-24/tablo-m-*

DEĞİŞEN DAVRANIŞ
- Raporlar › Tüm Raporlar › "Mali Tablolar": Gelir Tablosu ve Bilanço, Önceki Dönem ve Cari Dönem sütunlarıyla; ekran, PDF ve Excel aynı.
- Devredilmiş yılın sütunu o yılın arşivinden okunur. Önceki Dönem'in arşivi açılamazsa sütun boş kalır ve nedeni yazılır; Cari Dönem'inki açılamazsa 503 `mali-tablo-arsiv`.
- Yeni Kesin Değil nedenleri, bilgi satırı ve dipnot 3 (iş emri 3.6). Mali tablo iş parçacığı Rapor Merkezi yöneticisinden; kapanışta gerçekten biter.
- Portföy, Çek / Senet Hareketleri ve Stok Hareketleri'nde yön / tür başına TOPLAM. Yevmiye'de Hesap süzgeci. Defter Türü sorusu bir kez.

KANIT (hepsi çıkış 0)
- Zeminli ağaç: dar liste 425/425 · yeni ekran senaryosu 33/0 (masaüstü 1440 + telefon 390).
- c6on testleri + eşdeğerlik zeminle ilk koşuda kırmızıydı (geniş koşu 77/95, 18 kırmızı). Nedenler: S-C6ON-1 = A, 3.6'nın yeni nedenleri ve metni, Z3'ün hesap adları. Beklentiler güncellendi: 20/20.
- Zeminden önce: yeni testler Europe/Istanbul 39/39 ve UTC 39/39 · senaryo-bkt2-rapor-merkezi-252 50/0.
- Mutant 8/8 yakalandı (zemin öncesi kodda).
- Eski kodda (t255-taban) kırmızının nedenleri okundu: rapor ucu 404; fiş varken neden boş; karışık listede TOPLAM yok; iş parçacığı yöneticisi yok. mali-tablo-is-parcacigi-255'in 6 sınamasından 2'si eskide de yeşil (koruyucu sınama). gl-adlari-255'in nedeni yalnız "modül yok".
- M20'yi zeminin kendi testi karşılıyor (c6on-bulgu1, Z4 bölümü); ayrı test yazmadım.
- Ekran görüntülerine baktım, iki kusuru düzelttim: Bilanço'da Aktif Toplamı, Pasif Toplamı'nın altında kalıyordu; telefonda Hesap kolonu ekranın yarısını kaplıyordu.

DAR KONTROLÜN ÖZELLİKLE BAKACAĞI YERLER
1. server/lib/financial-statements.mjs `incomeStatementOf`: zeminin Z4'ü ile kilitsiz fiş kuralını (3.6/6) birleşim çakışmasında elle birleştirdim; ortak `remainderOf`.
2. test/c6on-bulgu1 "KOMŞU" sınaması eskiden "neden yok" bekliyordu, şimdi "fişin tersi" bekliyor (S-C6ON-1 = A).
3. test/fixtures/mali-tablo-255.mjs `withoutAdded` ve `eskiSurumle`: c6h / c6on karşılaştırmaları yeni nedenleri, dipnot 3 cümlesini ve 600 / 602 adını ayırıyor. Fazla gizleyip gizlemediğine bakılsın.
4. rapor-cikti-taban-255.json zeminin koduyla yeniden üretildi; okunan fark yalnız Mizan'daki 600 adı ve o raporun iki dosya özeti.

KULLANICIYA SORULMALI: yok. İŞ EMRİ EKSİK: yok. BAŞ MİMAR KARARI GEREKİYOR: yok.
Kendi seçimlerim (değerlendirilsin):
- Yeni nedenler `balanceSheet`'e isteğe bağlı `review` ile girer; devrin planı vermez, devir yolu etkilenmez.
- Banka Raporları yetkisi olmayana alt hesap yalnız koduyla yazılır (2.4.3 C14).
- M21 iki veriyle denendi: v2.4.9 fikstürü ve v2.5.1'in gerçek koduyla üretilmiş veri.

ALAN DIŞI: client/assets/hof-reports.js "sayfa birleşik" yazısı (3.3/9b istiyor, §10 listesinde yok) · beklentisi değişen banka-210-raporlar · iş emrinde adı geçmeyen yeni dosyalar: gl-adlari-255, mali-tablo-cikti-255, mali-tablo-kural-farki-255, fixtures/mali-tablo-255.

SONRAKİ SÜRÜME
- Öbür çok toplamlı raporlarda (3.10'un üçü dahil) yapışkan TOPLAM satırları kaydırmadan üst üste biniyor, yalnız sonuncusu görünüyor. Bunu CSS'ten çıkardım, o ekranlarda denemedim.
- Öbür raporlarda tarih değişmeden Ön İzle'ye basınca dönem düğmesi sönüyor.

DENENMEYEN / DOĞRULANMADI
- Tam `npm test`, e2e yığını, mutabakat ve güvenilirlik, kâhin, hız (§11, 100 bin satır).
- Windows: M11 (arşiv dosyasının taşınması) ve M23 (kapanışta dosyanın taşınması) CI'de görülmeli.
- Zeminden sonra Europe/Istanbul koşusu ve mutantlar yinelenmedi.
- c6on testlerinin yalnız zeminde, benim kodum olmadan yeşil olup olmadığı koşulmadı (Z3 adları nedeniyle kırmızı olabilir).
- Büyük Defter'in içeriği `tablo-b`de; burada yalnız doğru hesap ve dönemle açıldığı denendi.

ANA OTURUMA KALAN: ci.yml'ye `test/e2e/senaryo-mali-tablo-255.mjs` · kılavuz (iş emri §8) · muhasebe sürücüsünün yeni Bilanço nedenleri eşlemesi · raporun KOMŞU LİSTESİ bölümü.

ORTAM: Yük 5,04 / 4 çekirdek, bellek boş 0 GB (kullanılabilir 12 GB), disk boş 9,3 GB. Çalışma klasörüm ve eski kod kopyam silindi, süren koşum yok.
